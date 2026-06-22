package repository

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"encoding/hex"
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"gorm.io/gorm"
)

type WalletRepository struct {
	db *gorm.DB
}

func NewWalletRepository() *WalletRepository {
	return &WalletRepository{
		db: config.DB,
	}
}

func generateWalletAddress() string {
	key, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	pubKey := elliptic.Marshal(elliptic.P256(), key.PublicKey.X, key.PublicKey.Y)
	return "0x" + hex.EncodeToString(pubKey[1:33])
}

func (r *WalletRepository) CreateWallet(userID uint) (*model.UserWallet, error) {
	wallet := &model.UserWallet{
		UserID:        userID,
		Balance:       0,
		TotalIncome:   0,
		TotalExpense:  0,
		WalletAddress: generateWalletAddress(),
		Status:        1,
	}
	err := r.db.Create(wallet).Error
	return wallet, err
}

func (r *WalletRepository) GetWallet(userID uint) (*model.UserWallet, error) {
	var wallet model.UserWallet
	err := r.db.First(&wallet, "user_id = ?", userID).Error
	if err != nil {
		return r.CreateWallet(userID)
	}
	return &wallet, nil
}

func (r *WalletRepository) GetWalletByAddress(address string) (*model.UserWallet, error) {
	var wallet model.UserWallet
	err := r.db.Preload("User").First(&wallet, "wallet_address = ?", address).Error
	if err != nil {
		return nil, err
	}
	return &wallet, nil
}

func (r *WalletRepository) UpdateWallet(wallet *model.UserWallet) error {
	return r.db.Save(wallet).Error
}

func (r *WalletRepository) AddBalance(userID uint, amount float64, txType int, relatedID uint, description string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		wallet, err := r.GetWallet(userID)
		if err != nil {
			return err
		}

		balanceBefore := wallet.Balance
		wallet.Balance += amount
		wallet.TotalIncome += amount
		if err := tx.Save(wallet).Error; err != nil {
			return err
		}

		transaction := &model.WalletTransaction{
			UserID:        userID,
			Type:          txType,
			Amount:        amount,
			BalanceBefore: balanceBefore,
			BalanceAfter:  wallet.Balance,
			RelatedID:     relatedID,
			RelatedType:   "income",
			Description:   description,
			Status:        1,
		}
		return tx.Create(transaction).Error
	})
}

func (r *WalletRepository) SubtractBalance(userID uint, amount float64, txType int, relatedID uint, description string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		wallet, err := r.GetWallet(userID)
		if err != nil {
			return err
		}

		if wallet.Balance < amount {
			return gorm.ErrInvalidTransaction
		}

		balanceBefore := wallet.Balance
		wallet.Balance -= amount
		wallet.TotalExpense += amount
		if err := tx.Save(wallet).Error; err != nil {
			return err
		}

		transaction := &model.WalletTransaction{
			UserID:        userID,
			Type:          txType,
			Amount:        amount,
			BalanceBefore: balanceBefore,
			BalanceAfter:  wallet.Balance,
			RelatedID:     relatedID,
			RelatedType:   "expense",
			Description:   description,
			Status:        1,
		}
		return tx.Create(transaction).Error
	})
}

func (r *WalletRepository) GetTransactions(userID uint, txType int, page, pageSize int) ([]model.WalletTransaction, int64, error) {
	var transactions []model.WalletTransaction
	var total int64

	query := r.db.Model(&model.WalletTransaction{}).Where("user_id = ?", userID)
	if txType > 0 {
		query = query.Where("type = ?", txType)
	}
	query.Count(&total)

	err := query.Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&transactions).Error

	return transactions, total, err
}

func (r *WalletRepository) TransferBalance(fromUserID uint, toUserID uint, amount float64, description string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		fromWallet, err := r.GetWallet(fromUserID)
		if err != nil {
			return err
		}

		if fromWallet.Balance < amount {
			return gorm.ErrInvalidTransaction
		}

		toWallet, err := r.GetWallet(toUserID)
		if err != nil {
			return err
		}

		fromBalanceBefore := fromWallet.Balance
		fromWallet.Balance -= amount
		fromWallet.TotalExpense += amount
		if err := tx.Save(fromWallet).Error; err != nil {
			return err
		}

		toBalanceBefore := toWallet.Balance
		toWallet.Balance += amount
		toWallet.TotalIncome += amount
		if err := tx.Save(toWallet).Error; err != nil {
			return err
		}

		fromTx := &model.WalletTransaction{
			UserID:        fromUserID,
			Type:          4,
			Amount:        amount,
			BalanceBefore: fromBalanceBefore,
			BalanceAfter:  fromWallet.Balance,
			RelatedID:     toUserID,
			RelatedType:   "transfer_out",
			Description:   description,
			Status:        1,
		}
		if err := tx.Create(fromTx).Error; err != nil {
			return err
		}

		toTx := &model.WalletTransaction{
			UserID:        toUserID,
			Type:          5,
			Amount:        amount,
			BalanceBefore: toBalanceBefore,
			BalanceAfter:  toWallet.Balance,
			RelatedID:     fromUserID,
			RelatedType:   "transfer_in",
			Description:   description,
			Status:        1,
		}
		return tx.Create(toTx).Error
	})
}
