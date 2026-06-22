package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
	"ximi-community/internal/config"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"

	"github.com/google/uuid"
)

type ShowListCache struct {
	List  []model.Show
	Total int64
}

type TicketService struct {
	repo *repository.TicketRepository
}

func NewTicketService() *TicketService {
	return &TicketService{
		repo: repository.NewTicketRepository(),
	}
}

func (s *TicketService) GetTheaterList() ([]model.Theater, error) {
	return s.repo.GetTheaterList()
}

func (s *TicketService) GetTheaterByID(id uint) (*model.Theater, error) {
	return s.repo.GetTheaterByID(id)
}

func (s *TicketService) GetShowList(page, pageSize int, operaType string, startTime string) ([]model.Show, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}

	cacheKey := fmt.Sprintf("show:list:%d:%d:%s:%s", page, pageSize, operaType, startTime)
	ctx := context.Background()

	cached, err := config.RedisClient.Get(ctx, cacheKey).Result()
	if err == nil {
		var cacheData ShowListCache
		if json.Unmarshal([]byte(cached), &cacheData) == nil {
			return cacheData.List, cacheData.Total, nil
		}
	}

	shows, total, err := s.repo.GetShowList(page, pageSize, operaType, startTime)
	if err != nil {
		return nil, 0, err
	}

	cacheData := ShowListCache{
		List:  shows,
		Total: total,
	}
	cacheJSON, _ := json.Marshal(cacheData)
	config.RedisClient.SetEX(ctx, cacheKey, cacheJSON, 30*time.Second)

	return shows, total, nil
}

func (s *TicketService) GetShowByID(id uint) (*model.Show, error) {
	return s.repo.GetShowByID(id)
}

func (s *TicketService) GetSeatsByShowID(showID uint) ([]model.Seat, error) {
	show, err := s.repo.GetShowByID(showID)
	if err != nil {
		return nil, errors.New("演出不存在")
	}
	if show.Status != 1 {
		return nil, errors.New("演出已下架")
	}

	cachedStatus, err := s.repo.GetSeatStatusFromCache(showID)
	if err == nil && cachedStatus != nil {
		seats, err := s.repo.GetSeatsByShowID(showID)
		if err != nil {
			return nil, err
		}
		for i := range seats {
			key := fmt.Sprintf("%d", seats[i].ID)
			if status, ok := cachedStatus[key]; ok {
				seats[i].Status = status
			}
		}
		return seats, nil
	}

	seats, err := s.repo.GetSeatsByShowID(showID)
	if err != nil {
		return nil, err
	}

	seatStatus := make(map[string]int)
	for _, seat := range seats {
		seatStatus[fmt.Sprintf("%d", seat.ID)] = seat.Status
	}

	s.repo.SetSeatStatusToCache(showID, seatStatus)

	return seats, nil
}

func (s *TicketService) CreateOrder(userID uint, showID uint, seatIDs []uint) (*model.Order, error) {
	if len(seatIDs) == 0 {
		return nil, errors.New("请选择座位")
	}

	show, err := s.repo.GetShowByID(showID)
	if err != nil {
		return nil, errors.New("演出不存在")
	}
	if show.Status != 1 {
		return nil, errors.New("演出已下架")
	}

	seats, err := s.repo.GetSeatsByIDs(seatIDs)
	if err != nil {
		return nil, err
	}
	if len(seats) != len(seatIDs) {
		return nil, errors.New("座位不存在")
	}

	for _, seat := range seats {
		if seat.ShowID != showID {
			return nil, errors.New("座位不属于该演出")
		}
		if seat.Status == 1 {
			return nil, fmt.Sprintf("座位%s已售出", seat.SeatNo)
		}
	}

	var totalPrice float64
	var seatInfos []string
	var seatIDStrs []string
	for _, seat := range seats {
		totalPrice += seat.Price
		seatInfos = append(seatInfos, seat.SeatNo)
		seatIDStrs = append(seatIDStrs, strconv.Itoa(int(seat.ID)))
	}

	orderNo := generateOrderNo()

	order := &model.Order{
		OrderNo:    orderNo,
		UserID:     userID,
		ShowID:     showID,
		SeatIDs:    strings.Join(seatIDStrs, ","),
		SeatInfo:   strings.Join(seatInfos, ","),
		TotalPrice: totalPrice,
		Status:     0,
	}

	err = s.repo.CreateOrder(order)
	if err != nil {
		return nil, errors.New("创建订单失败")
	}

	err = s.repo.UpdateSeatStatus(seatIDs, 1)
	if err != nil {
		return nil, errors.New("锁定座位失败")
	}

	err = s.repo.UpdateShowAvailableSeats(showID, -len(seatIDs))
	if err != nil {
		return nil, err
	}

	s.repo.DeleteSeatStatusCache(showID)

	return order, nil
}

func (s *TicketService) GetOrderByID(id uint, userID uint) (*model.Order, error) {
	order, err := s.repo.GetOrderByID(id)
	if err != nil {
		return nil, errors.New("订单不存在")
	}
	if order.UserID != userID {
		return nil, errors.New("无权查看该订单")
	}
	return order, nil
}

func (s *TicketService) GetOrderList(userID uint, page, pageSize int) ([]model.Order, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.repo.GetOrderListByUserID(userID, page, pageSize)
}

func (s *TicketService) PayOrder(orderID uint, userID uint) (*model.Order, error) {
	order, err := s.repo.GetOrderByID(orderID)
	if err != nil {
		return nil, errors.New("订单不存在")
	}
	if order.UserID != userID {
		return nil, errors.New("无权操作该订单")
	}
	if order.Status == 1 {
		return nil, errors.New("订单已支付")
	}
	if order.Status != 0 {
		return nil, errors.New("订单状态异常")
	}

	now := time.Now()
	qrCode := fmt.Sprintf("TICKET:%s", order.OrderNo)

	err = s.repo.UpdateOrderStatus(orderID, 1, qrCode, &now)
	if err != nil {
		return nil, errors.New("支付失败")
	}

	order, err = s.repo.GetOrderByID(orderID)
	if err != nil {
		return nil, errors.New("获取订单信息失败")
	}

	return order, nil
}

func (s *TicketService) InitData() error {
	return s.repo.InitAllData()
}

func generateOrderNo() string {
	uuidStr := strings.ReplaceAll(uuid.New().String(), "-", "")
	return fmt.Sprintf("TK%s%s", time.Now().Format("20060102150405"), uuidStr[:8])
}
