package service

import (
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"time"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"
)

type RewardService struct {
	rewardRepo        *repository.RewardRepository
	nftRepo           *repository.NFTRepository
	walletRepo        *repository.WalletRepository
	blockchainService *BlockchainService
	postRepo          *repository.PostRepository
	userRepo          *repository.UserRepository
}

func NewRewardService() *RewardService {
	return &RewardService{
		rewardRepo:        repository.NewRewardRepository(),
		nftRepo:           repository.NewNFTRepository(),
		walletRepo:        repository.NewWalletRepository(),
		blockchainService: NewBlockchainService(),
		postRepo:          repository.NewPostRepository(),
		userRepo:          repository.NewUserRepository(),
	}
}

type CreateRewardRequest struct {
	TargetType int     `json:"target_type"`
	TargetID   uint    `json:"target_id"`
	Amount     float64 `json:"amount"`
	PayChannel string  `json:"pay_channel"`
}

type PaymentNotifyRequest struct {
	OrderNo       string `json:"order_no"`
	TransactionID string `json:"transaction_id"`
	Status        int    `json:"status"`
}

func generateOrderNo() string {
	timestamp := time.Now().Format("20060102150405")
	n, _ := rand.Int(rand.Reader, big.NewInt(1000000))
	random := fmt.Sprintf("%06d", n.Int64())
	return fmt.Sprintf("REW%s%s", timestamp, random)
}

func (s *RewardService) CreateRewardOrder(userID uint, req *CreateRewardRequest) (*model.RewardOrder, error) {
	if req.Amount < 1 {
		return nil, errors.New("打赏金额不能小于1元")
	}
	if req.TargetType != 1 && req.TargetType != 2 {
		return nil, errors.New("无效的打赏目标类型")
	}

	var authorID uint
	var targetTitle string
	var operaType string
	var imageURL string

	if req.TargetType == 1 {
		post, err := s.postRepo.GetPostByID(req.TargetID)
		if err != nil {
			return nil, errors.New("帖子不存在")
		}
		if post.Status != 1 {
			return nil, errors.New("帖子已删除")
		}
		authorID = post.UserID
		targetTitle = post.Title
		operaType = post.OperaType
		imageURL = post.Images
	} else {
		work, err := s.userRepo.GetUserWorkByID(req.TargetID)
		if err != nil {
			return nil, errors.New("作品不存在")
		}
		if work.Status != 1 {
			return nil, errors.New("作品已删除")
		}
		authorID = work.UserID
		targetTitle = work.Title
		operaType = work.OperaType
		imageURL = work.AudioURL
	}

	if authorID == userID {
		return nil, errors.New("不能打赏自己的内容")
	}

	authorShare := req.Amount * 0.7
	communityShare := req.Amount * 0.3

	order := &model.RewardOrder{
		OrderNo:        generateOrderNo(),
		UserID:         userID,
		AuthorID:       authorID,
		TargetType:     req.TargetType,
		TargetID:       req.TargetID,
		Amount:         req.Amount,
		AuthorShare:    authorShare,
		CommunityShare: communityShare,
		PayChannel:     req.PayChannel,
		Status:         0,
		NFTCreated:     false,
	}

	err := s.rewardRepo.CreateOrder(order)
	if err != nil {
		return nil, err
	}

	_, err = s.blockchainService.GetOrCreateCollection(
		req.TargetType,
		req.TargetID,
		operaType,
		targetTitle,
		fmt.Sprintf("打赏%s获得的专属NFT", targetTitle),
		imageURL,
	)
	if err != nil {
		return order, nil
	}

	return order, nil
}

func (s *RewardService) ProcessPaymentNotify(req *PaymentNotifyRequest) (*model.RewardOrder, *model.NFTItem, error) {
	order, err := s.rewardRepo.GetOrderByNo(req.OrderNo)
	if err != nil {
		return nil, nil, errors.New("订单不存在")
	}

	if order.Status != 0 {
		return nil, nil, errors.New("订单已处理")
	}

	if req.Status != 1 {
		order.Status = 2
		order.TransactionID = req.TransactionID
		err = s.rewardRepo.UpdateOrder(order)
		return order, nil, err
	}

	now := time.Now()
	order.Status = 1
	order.TransactionID = req.TransactionID
	order.PayTime = &now

	err = s.rewardRepo.UpdateOrder(order)
	if err != nil {
		return nil, nil, err
	}

	err = s.walletRepo.AddBalance(
		order.AuthorID,
		order.AuthorShare,
		1,
		order.ID,
		fmt.Sprintf("打赏收入，来自订单%s", order.OrderNo),
	)
	if err != nil {
		return order, nil, err
	}

	err = s.rewardRepo.AddToCommunityFund(
		order.CommunityShare,
		order.ID,
		fmt.Sprintf("打赏订单%s的社区分成", order.OrderNo),
	)
	if err != nil {
		return order, nil, err
	}

	if order.TargetType == 1 {
		err = s.rewardRepo.IncrementPostReward(order.TargetID, order.Amount)
	} else {
		err = s.rewardRepo.IncrementWorkReward(order.TargetID, order.Amount)
	}
	if err != nil {
		return order, nil, err
	}

	collection, err := s.nftRepo.GetCollectionByTarget(order.TargetType, order.TargetID)
	if err != nil {
		return order, nil, err
	}

	wallet, err := s.walletRepo.GetWallet(order.UserID)
	if err != nil {
		return order, nil, err
	}

	nftItem, err := s.blockchainService.MintNFT(
		order.UserID,
		collection.ID,
		order.ID,
		wallet.WalletAddress,
	)
	if err != nil {
		return order, nil, err
	}

	order.NFTCreated = true
	err = s.rewardRepo.UpdateOrder(order)
	if err != nil {
		return order, nftItem, err
	}

	return order, nftItem, nil
}

func (s *RewardService) GetUserRewardOrders(userID uint, page, pageSize int) ([]model.RewardOrder, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}
	return s.rewardRepo.GetUserRewardOrders(userID, page, pageSize)
}

func (s *RewardService) GetReceivedRewards(authorID uint, page, pageSize int) ([]model.RewardOrder, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}
	return s.rewardRepo.GetReceivedRewards(authorID, page, pageSize)
}

func (s *RewardService) GetRewardStats(targetType int, targetID uint) (int64, float64, error) {
	if targetType != 1 && targetType != 2 {
		return 0, 0, errors.New("无效的目标类型")
	}
	return s.rewardRepo.GetRewardStats(targetType, targetID)
}

func (s *RewardService) SimulatePayment(orderNo string) error {
	order, err := s.rewardRepo.GetOrderByNo(orderNo)
	if err != nil {
		return errors.New("订单不存在")
	}
	if order.Status != 0 {
		return errors.New("订单已处理")
	}

	notifyReq := &PaymentNotifyRequest{
		OrderNo:       orderNo,
		TransactionID: fmt.Sprintf("SIM%s", generateOrderNo()),
		Status:        1,
	}

	_, _, err = s.ProcessPaymentNotify(notifyReq)
	return err
}
