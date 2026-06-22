package service

import (
	"errors"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"

	"gorm.io/gorm"
)

const (
	TxTypeRewardIncome = 1
	TxTypeRewardPay    = 2
	TxTypeExchange     = 3
	TxTypeTransferOut  = 4
	TxTypeTransferIn   = 5
)

type WalletService struct {
	walletRepo *repository.WalletRepository
}

func NewWalletService() *WalletService {
	return &WalletService{
		walletRepo: repository.NewWalletRepository(),
	}
}

func (s *WalletService) GetWallet(userID uint) (*model.UserWallet, error) {
	if userID == 0 {
		return nil, errors.New("用户ID不能为空")
	}
	return s.walletRepo.GetWallet(userID)
}

func (s *WalletService) GetTransactions(userID uint, txType int, page, pageSize int) ([]model.WalletTransaction, int64, error) {
	if userID == 0 {
		return nil, 0, errors.New("用户ID不能为空")
	}
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.walletRepo.GetTransactions(userID, txType, page, pageSize)
}

func (s *WalletService) TransferVirtualCoin(fromUserID, toUserID uint, amount float64, description string) error {
	if fromUserID == 0 {
		return errors.New("转出用户ID不能为空")
	}
	if toUserID == 0 {
		return errors.New("转入用户ID不能为空")
	}
	if fromUserID == toUserID {
		return errors.New("不能给自己转账")
	}
	if amount <= 0 {
		return errors.New("转账金额必须大于0")
	}

	err := s.walletRepo.TransferBalance(fromUserID, toUserID, amount, description)
	if err != nil {
		if err == gorm.ErrInvalidTransaction {
			return errors.New("余额不足")
		}
		return errors.New("转账失败")
	}
	return nil
}

func (s *WalletService) AddRewardIncome(userID uint, amount float64, orderID uint, description string) error {
	if userID == 0 {
		return errors.New("用户ID不能为空")
	}
	if amount <= 0 {
		return errors.New("打赏金额必须大于0")
	}

	err := s.walletRepo.AddBalance(userID, amount, TxTypeRewardIncome, orderID, description)
	if err != nil {
		return errors.New("添加打赏收入失败")
	}
	return nil
}

func (s *WalletService) CheckBalance(userID uint, amount float64) bool {
	if userID == 0 || amount <= 0 {
		return false
	}
	wallet, err := s.walletRepo.GetWallet(userID)
	if err != nil {
		return false
	}
	return wallet.Balance >= amount
}
