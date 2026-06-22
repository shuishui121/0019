package service

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"

	"gorm.io/gorm"
)

type BlockchainService struct{}

func NewBlockchainService() *BlockchainService {
	return &BlockchainService{}
}

func (s *BlockchainService) SafeTransferFrom(fromUserID, toUserID, nftItemID uint) (string, error) {
	b := make([]byte, 32)
	rand.Read(b)
	txHash := "0x" + hex.EncodeToString(b)
	return txHash, nil
}

type NFTService struct {
	nftRepo     *repository.NFTRepository
	rewardRepo  *repository.RewardRepository
	walletRepo  *repository.WalletRepository
	blockchainSvc *BlockchainService
}

func NewNFTService() *NFTService {
	return &NFTService{
		nftRepo:      repository.NewNFTRepository(),
		rewardRepo:   repository.NewRewardRepository(),
		walletRepo:   repository.NewWalletRepository(),
		blockchainSvc: NewBlockchainService(),
	}
}

func (s *NFTService) GetUserNFTs(userID uint, operaType string, page, pageSize int) ([]model.NFTItem, int64, error) {
	if userID == 0 {
		return nil, 0, errors.New("用户ID不能为空")
	}
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.nftRepo.GetUserNFTs(userID, operaType, page, pageSize)
}

func (s *NFTService) GetNFTDetail(nftItemID uint) (*model.NFTItem, error) {
	if nftItemID == 0 {
		return nil, errors.New("藏品ID不能为空")
	}
	item, err := s.nftRepo.GetNFTItemByID(nftItemID)
	if err != nil {
		return nil, errors.New("藏品不存在")
	}
	return item, nil
}

func (s *NFTService) GetUserNFTStats(userID uint) (map[string]int64, error) {
	if userID == 0 {
		return nil, errors.New("用户ID不能为空")
	}
	return s.nftRepo.GetUserNFTCountByOperaGroup(userID)
}

func (s *NFTService) GetNFTLeaderboard(operaType string, page, pageSize int) ([]struct {
	UserID   uint
	Nickname string
	Avatar   string
	Count    int64
}, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.nftRepo.GetNFTLeaderboard(operaType, page, pageSize)
}

func (s *NFTService) TransferNFT(fromUserID uint, toUserID uint, nftItemID uint) (string, error) {
	if fromUserID == 0 {
		return "", errors.New("转出用户ID不能为空")
	}
	if toUserID == 0 {
		return "", errors.New("转入用户ID不能为空")
	}
	if fromUserID == toUserID {
		return "", errors.New("不能转赠给自己")
	}
	if nftItemID == 0 {
		return "", errors.New("藏品ID不能为空")
	}

	nftItem, err := s.nftRepo.GetNFTItemByID(nftItemID)
	if err != nil {
		return "", errors.New("藏品不存在")
	}

	if nftItem.UserID != fromUserID {
		return "", errors.New("您不拥有该藏品")
	}

	if !nftItem.IsTransferable {
		return "", errors.New("该藏品不可转让")
	}

	if nftItem.Status != 1 {
		return "", errors.New("藏品状态异常")
	}

	txHash, err := s.blockchainSvc.SafeTransferFrom(fromUserID, toUserID, nftItemID)
	if err != nil {
		return "", errors.New("区块链转账失败")
	}

	err = s.nftRepo.TransferNFT(nftItemID, fromUserID, toUserID, txHash)
	if err != nil {
		return "", errors.New("转赠失败")
	}

	return txHash, nil
}

func (s *NFTService) GetTransferHistory(nftItemID uint, page, pageSize int) ([]model.NFTTransfer, int64, error) {
	if nftItemID == 0 {
		return nil, 0, errors.New("藏品ID不能为空")
	}
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.nftRepo.GetNFTTransferHistory(nftItemID, page, pageSize)
}

func (s *NFTService) GetExchangeItems(operaType string, page, pageSize int) ([]model.ExchangeItem, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.rewardRepo.GetExchangeItems(operaType, page, pageSize)
}

func (s *NFTService) ExchangeNFTs(userID uint, itemID uint, operaType string, receiverName, receiverPhone, address string) (*model.ExchangeOrder, error) {
	if userID == 0 {
		return nil, errors.New("用户ID不能为空")
	}
	if itemID == 0 {
		return nil, errors.New("兑换商品ID不能为空")
	}
	if operaType == "" {
		return nil, errors.New("剧种类型不能为空")
	}
	if receiverName == "" {
		return nil, errors.New("收货人姓名不能为空")
	}
	if receiverPhone == "" {
		return nil, errors.New("收货人电话不能为空")
	}
	if address == "" {
		return nil, errors.New("收货地址不能为空")
	}

	count, err := s.nftRepo.GetUserNFTCountByOpera(userID, operaType)
	if err != nil {
		return nil, errors.New("查询藏品数量失败")
	}
	if count < 10 {
		return nil, fmt.Errorf("%s藏品数量不足，当前%d个，需要10个", operaType, count)
	}

	exchangeItem, err := s.rewardRepo.GetExchangeItem(itemID)
	if err != nil {
		return nil, errors.New("兑换商品不存在")
	}
	if exchangeItem.Status != 1 {
		return nil, errors.New("该商品已下架")
	}
	if exchangeItem.Stock <= 0 {
		return nil, errors.New("该商品库存不足")
	}
	if exchangeItem.OperaType != operaType {
		return nil, errors.New("商品剧种与消耗藏品剧种不匹配")
	}

	nfts, err := s.nftRepo.GetUserEarliestNFTs(userID, operaType, 10)
	if err != nil {
		return nil, errors.New("获取藏品失败")
	}
	if len(nfts) < 10 {
		return nil, errors.New("可用藏品数量不足")
	}

	var nftIDs []uint
	var nftIDStrs []string
	for _, nft := range nfts {
		nftIDs = append(nftIDs, nft.ID)
		nftIDStrs = append(nftIDStrs, fmt.Sprintf("%d", nft.ID))
	}

	orderNo := fmt.Sprintf("EX%s%d", strings.ToUpper(operaType), userID)
	order := &model.ExchangeOrder{
		OrderNo:       orderNo,
		UserID:        userID,
		ItemID:        itemID,
		OperaType:     operaType,
		ConsumedNFTs:  strings.Join(nftIDStrs, ","),
		ReceiverName:  receiverName,
		ReceiverPhone: receiverPhone,
		Address:       address,
		Status:        0,
	}

	err = s.nftRepo.BatchUpdateNFTStatus(nftIDs, 2)
	if err != nil {
		return nil, errors.New("消耗藏品失败")
	}

	err = s.rewardRepo.CreateExchangeOrder(order)
	if err != nil {
		s.nftRepo.BatchUpdateNFTStatus(nftIDs, 1)
		return nil, errors.New("创建兑换订单失败")
	}

	return order, nil
}

func (s *NFTService) GetExchangeOrders(userID uint, page, pageSize int) ([]model.ExchangeOrder, int64, error) {
	if userID == 0 {
		return nil, 0, errors.New("用户ID不能为空")
	}
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.rewardRepo.GetExchangeOrders(userID, page, pageSize)
}

func (s *NFTService) InitExchangeItems() error {
	operaTypes := []struct {
		Type string
		Name string
	}{
		{"京剧", "京剧脸谱面具"},
		{"昆曲", "昆曲折扇"},
		{"越剧", "越剧手办"},
		{"黄梅戏", "黄梅戏唱片"},
		{"豫剧", "豫剧服饰摆件"},
	}

	for _, ot := range operaTypes {
		_, err := s.rewardRepo.GetExchangeItems(ot.Type, 1, 1)
		if err != nil && err != gorm.ErrRecordNotFound {
			continue
		}

		item := &model.ExchangeItem{
			Name:        ot.Name,
			Description: fmt.Sprintf("传统%s文化周边纪念品，精美工艺，收藏佳品", ot.Type),
			ImageURL:    fmt.Sprintf("/images/exchange/%s.jpg", ot.Type),
			OperaType:   ot.Type,
			RequiredNFT: 10,
			Stock:       100,
			Status:      1,
		}

		if err := s.rewardRepo.CreateExchangeItem(item); err != nil {
			return fmt.Errorf("初始化%s周边失败: %v", ot.Type, err)
		}
	}

	return nil
}
