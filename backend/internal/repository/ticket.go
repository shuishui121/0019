package repository

import (
	"context"
	"encoding/json"
	"fmt"
	"time"
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"github.com/redis/go-redis/v9"
	"gorm.io/gorm"
)

type TicketRepository struct {
	db  *gorm.DB
	rdb *redis.Client
}

func NewTicketRepository() *TicketRepository {
	return &TicketRepository{
		db:  config.DB,
		rdb: config.RedisClient,
	}
}

func (r *TicketRepository) GetTheaterList() ([]model.Theater, error) {
	var theaters []model.Theater
	err := r.db.Order("id ASC").Find(&theaters).Error
	return theaters, err
}

func (r *TicketRepository) GetTheaterByID(id uint) (*model.Theater, error) {
	var theater model.Theater
	err := r.db.First(&theater, id).Error
	if err != nil {
		return nil, err
	}
	return &theater, nil
}

func (r *TicketRepository) GetShowList(page, pageSize int, operaType string, startTime string) ([]model.Show, int64, error) {
	var shows []model.Show
	var total int64

	query := r.db.Model(&model.Show{}).Where("status = ?", 1)

	if operaType != "" {
		query = query.Where("opera_type = ?", operaType)
	}

	if startTime != "" {
		query = query.Where("start_time >= ?", startTime)
	}

	err := query.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * pageSize
	err = query.Preload("Theater").Order("created_at DESC").Offset(offset).Limit(pageSize).Find(&shows).Error
	if err != nil {
		return nil, 0, err
	}

	return shows, total, nil
}

func (r *TicketRepository) GetShowByID(id uint) (*model.Show, error) {
	var show model.Show
	err := r.db.Preload("Theater").First(&show, id).Error
	if err != nil {
		return nil, err
	}
	return &show, nil
}

func (r *TicketRepository) GetSeatsByShowID(showID uint) ([]model.Seat, error) {
	var seats []model.Seat
	err := r.db.Where("show_id = ?", showID).Order("row ASC, col ASC").Find(&seats).Error
	return seats, err
}

func (r *TicketRepository) GetSeatByID(seatID uint) (*model.Seat, error) {
	var seat model.Seat
	err := r.db.First(&seat, seatID).Error
	if err != nil {
		return nil, err
	}
	return &seat, nil
}

func (r *TicketRepository) GetSeatsByIDs(seatIDs []uint) ([]model.Seat, error) {
	var seats []model.Seat
	err := r.db.Where("id IN ?", seatIDs).Find(&seats).Error
	return seats, err
}

func (r *TicketRepository) UpdateSeatStatus(seatIDs []uint, status int) error {
	return r.db.Model(&model.Seat{}).Where("id IN ?", seatIDs).Update("status", status).Error
}

func (r *TicketRepository) GetSeatStatusFromCache(showID uint) (map[string]int, error) {
	ctx := context.Background()
	key := fmt.Sprintf("seat_status:%d", showID)

	data, err := r.rdb.Get(ctx, key).Result()
	if err != nil {
		return nil, err
	}

	var seatStatus map[string]int
	err = json.Unmarshal([]byte(data), &seatStatus)
	if err != nil {
		return nil, err
	}

	return seatStatus, nil
}

func (r *TicketRepository) SetSeatStatusToCache(showID uint, seatStatus map[string]int) error {
	ctx := context.Background()
	key := fmt.Sprintf("seat_status:%d", showID)
	ttl := time.Duration(config.AppConfigInstance.App.TicketCacheTTL) * time.Second

	data, err := json.Marshal(seatStatus)
	if err != nil {
		return err
	}

	return r.rdb.Set(ctx, key, data, ttl).Err()
}

func (r *TicketRepository) DeleteSeatStatusCache(showID uint) error {
	ctx := context.Background()
	key := fmt.Sprintf("seat_status:%d", showID)
	return r.rdb.Del(ctx, key).Err()
}

func (r *TicketRepository) GetShowListFromCache() (string, error) {
	ctx := context.Background()
	key := "show_list"
	return r.rdb.Get(ctx, key).Result()
}

func (r *TicketRepository) SetShowListToCache(data string) error {
	ctx := context.Background()
	key := "show_list"
	ttl := time.Duration(config.AppConfigInstance.App.TicketCacheTTL) * time.Second
	return r.rdb.Set(ctx, key, data, ttl).Err()
}

func (r *TicketRepository) CreateOrder(order *model.Order) error {
	return r.db.Create(order).Error
}

func (r *TicketRepository) GetOrderByNo(orderNo string) (*model.Order, error) {
	var order model.Order
	err := r.db.Where("order_no = ?", orderNo).First(&order).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

func (r *TicketRepository) GetOrderByID(id uint) (*model.Order, error) {
	var order model.Order
	err := r.db.Preload("Show").Preload("Show.Theater").First(&order, id).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

func (r *TicketRepository) GetOrderListByUserID(userID uint, page, pageSize int) ([]model.Order, int64, error) {
	var orders []model.Order
	var total int64

	query := r.db.Model(&model.Order{}).Where("user_id = ?", userID)

	err := query.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * pageSize
	err = query.Preload("Show").Preload("Show.Theater").Order("created_at DESC").Offset(offset).Limit(pageSize).Find(&orders).Error
	if err != nil {
		return nil, 0, err
	}

	return orders, total, nil
}

func (r *TicketRepository) UpdateOrderStatus(orderID uint, status int, qrCode string, paymentTime *time.Time) error {
	updates := map[string]interface{}{
		"status": status,
	}
	if qrCode != "" {
		updates["qr_code"] = qrCode
	}
	if paymentTime != nil {
		updates["payment_time"] = paymentTime
	}
	return r.db.Model(&model.Order{}).Where("id = ?", orderID).Updates(updates).Error
}

func (r *TicketRepository) UpdateShowAvailableSeats(showID uint, count int) error {
	return r.db.Model(&model.Show{}).Where("id = ?", showID).UpdateColumn("available_seats", gorm.Expr("available_seats + ?", count)).Error
}

func (r *TicketRepository) InitTheaterData() error {
	var count int64
	r.db.Model(&model.Theater{}).Count(&count)
	if count > 0 {
		return nil
	}

	theaters := []model.Theater{
		{
			Name:        "北京大戏院",
			Address:     "北京市东城区王府井大街88号",
			Description: "北京大戏院是一座历史悠久的专业戏曲演出场所，拥有现代化的舞台设备和舒适的观演环境。",
			SeatRows:    10,
			SeatCols:    15,
			Image:       "/images/theater1.jpg",
		},
		{
			Name:        "上海天蟾逸夫舞台",
			Address:     "上海市黄浦区福州路701号",
			Description: "天蟾逸夫舞台是上海著名的戏曲演出场所，以京剧演出为主，被誉为'远东第一大剧场'。",
			SeatRows:    12,
			SeatCols:    18,
			Image:       "/images/theater2.jpg",
		},
		{
			Name:        "广州粤剧艺术中心",
			Address:     "广州市荔湾区恩宁路125号",
			Description: "广州粤剧艺术中心是粤剧的重要演出基地，致力于传承和弘扬粤剧艺术。",
			SeatRows:    8,
			SeatCols:    12,
			Image:       "/images/theater3.jpg",
		},
	}

	for _, theater := range theaters {
		if err := r.db.Create(&theater).Error; err != nil {
			return err
		}
	}

	return nil
}

func (r *TicketRepository) InitShowData() error {
	var count int64
	r.db.Model(&model.Show{}).Count(&count)
	if count > 0 {
		return nil
	}

	now := time.Now()

	shows := []model.Show{
		{
			Title:         "京剧《霸王别姬》",
			OperaType:     "京剧",
			TheaterID:     1,
			StartTime:     now.AddDate(0, 0, 7),
			Duration:      150,
			Description:   "《霸王别姬》是京剧艺术大师梅兰芳表演的梅派经典名剧之一。主角是西楚霸王项羽的爱妃虞姬。",
			Poster:        "/images/show1.jpg",
			Price:         180.00,
			TotalSeats:    150,
			AvailableSeats: 150,
			Status:        1,
		},
		{
			Title:         "京剧《贵妃醉酒》",
			OperaType:     "京剧",
			TheaterID:     1,
			StartTime:     now.AddDate(0, 0, 14),
			Duration:      120,
			Description:   "《贵妃醉酒》又名《百花亭》，是一出单折戏，取材于中国唐朝历史人物杨贵妃的故事。",
			Poster:        "/images/show2.jpg",
			Price:         150.00,
			TotalSeats:    150,
			AvailableSeats: 150,
			Status:        1,
		},
		{
			Title:         "越剧《红楼梦》",
			OperaType:     "越剧",
			TheaterID:     2,
			StartTime:     now.AddDate(0, 0, 10),
			Duration:      180,
			Description:   "越剧《红楼梦》是越剧的代表作，根据曹雪芹同名小说改编，讲述了贾宝玉与林黛玉的爱情故事。",
			Poster:        "/images/show3.jpg",
			Price:         200.00,
			TotalSeats:    216,
			AvailableSeats: 216,
			Status:        1,
		},
		{
			Title:         "黄梅戏《天仙配》",
			OperaType:     "黄梅戏",
			TheaterID:     2,
			StartTime:     now.AddDate(0, 0, 21),
			Duration:      140,
			Description:   "《天仙配》是黄梅戏的经典剧目，讲述了七仙女和董永的爱情故事。",
			Poster:        "/images/show4.jpg",
			Price:         120.00,
			TotalSeats:    216,
			AvailableSeats: 216,
			Status:        1,
		},
		{
			Title:         "粤剧《帝女花》",
			OperaType:     "粤剧",
			TheaterID:     3,
			StartTime:     now.AddDate(0, 0, 5),
			Duration:      160,
			Description:   "《帝女花》是粤剧的经典剧目，讲述了明朝末年长平公主与驸马周世显的爱情悲剧。",
			Poster:        "/images/show5.jpg",
			Price:         160.00,
			TotalSeats:    96,
			AvailableSeats: 96,
			Status:        1,
		},
		{
			Title:         "粤剧《紫钗记》",
			OperaType:     "粤剧",
			TheaterID:     3,
			StartTime:     now.AddDate(0, 0, 18),
			Duration:      170,
			Description:   "《紫钗记》是粤剧的经典剧目，改编自明代汤显祖的《紫钗记》，讲述了李益和霍小玉的爱情故事。",
			Poster:        "/images/show6.jpg",
			Price:         140.00,
			TotalSeats:    96,
			AvailableSeats: 96,
			Status:        1,
		},
	}

	for _, show := range shows {
		theater, err := r.GetTheaterByID(show.TheaterID)
		if err != nil {
			return err
		}

		totalSeats := theater.SeatRows * theater.SeatCols
		show.TotalSeats = totalSeats
		show.AvailableSeats = totalSeats

		if err := r.db.Create(&show).Error; err != nil {
			return err
		}

		if err := r.generateSeatsForShow(show.ID, show.Price, theater.SeatRows, theater.SeatCols); err != nil {
			return err
		}
	}

	return nil
}

func (r *TicketRepository) generateSeatsForShow(showID uint, price float64, rows, cols int) error {
	var seats []model.Seat

	for row := 1; row <= rows; row++ {
		for col := 1; col <= cols; col++ {
			seatNo := fmt.Sprintf("%d排%d号", row, col)
			seatPrice := price
			if row <= 3 {
				seatPrice = price * 1.5
			}

			seats = append(seats, model.Seat{
				ShowID: showID,
				Row:    row,
				Col:    col,
				SeatNo: seatNo,
				Status: 0,
				Price:  seatPrice,
			})
		}
	}

	if len(seats) > 0 {
		return r.db.Create(&seats).Error
	}

	return nil
}

func (r *TicketRepository) InitAllData() error {
	if err := r.InitTheaterData(); err != nil {
		return err
	}

	if err := r.InitShowData(); err != nil {
		return err
	}

	return nil
}
