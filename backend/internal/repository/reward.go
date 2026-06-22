package repository

import (
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"gorm.io/gorm"
)

type RewardRepository struct {
	db *gorm.DB
}

func NewRewardRepository() *RewardRepository {
	return &RewardRepository{
		db: config.DB,
	}
}

func (r *RewardRepository) CreateOrder(order *model.RewardOrder) error {
	return r.db.Create(order).Error
}

func (r *RewardRepository) GetOrderByNo(orderNo string) (*model.RewardOrder, error) {
	var order model.RewardOrder
	err := r.db.Preload("User").Preload("Author").First(&order, "order_no = ?", orderNo).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

func (r *RewardRepository) GetOrderByID(id uint) (*model.RewardOrder, error) {
	var order model.RewardOrder
	err := r.db.Preload("User").Preload("Author").First(&order, id).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

func (r *RewardRepository) UpdateOrder(order *model.RewardOrder) error {
	return r.db.Save(order).Error
}

func (r *RewardRepository) GetUserRewardOrders(userID uint, page, pageSize int) ([]model.RewardOrder, int64, error) {
	var orders []model.RewardOrder
	var total int64

	query := r.db.Model(&model.RewardOrder{}).Where("user_id = ?", userID)
	query.Count(&total)

	err := query.Preload("Author").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&orders).Error

	return orders, total, err
}

func (r *RewardRepository) GetReceivedRewards(authorID uint, page, pageSize int) ([]model.RewardOrder, int64, error) {
	var orders []model.RewardOrder
	var total int64

	query := r.db.Model(&model.RewardOrder{}).Where("author_id = ? AND status = ?", authorID, 1)
	query.Count(&total)

	err := query.Preload("User").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&orders).Error

	return orders, total, err
}

func (r *RewardRepository) GetRewardStats(targetType int, targetID uint) (int64, float64, error) {
	var count int64
	var totalAmount float64

	err := r.db.Model(&model.RewardOrder{}).
		Where("target_type = ? AND target_id = ? AND status = ?", targetType, targetID, 1).
		Select("COUNT(*), COALESCE(SUM(amount), 0)").
		Row().
		Scan(&count, &totalAmount)

	return count, totalAmount, err
}

func (r *RewardRepository) IncrementPostReward(postID uint, amount float64) error {
	return r.db.Model(&model.Post{}).
		Where("id = ?", postID).
		Updates(map[string]interface{}{
			"reward_count":  gorm.Expr("reward_count + ?", 1),
			"reward_amount": gorm.Expr("reward_amount + ?", amount),
		}).Error
}

func (r *RewardRepository) IncrementWorkReward(workID uint, amount float64) error {
	return r.db.Model(&model.UserWork{}).
		Where("id = ?", workID).
		Updates(map[string]interface{}{
			"reward_count":  gorm.Expr("reward_count + ?", 1),
			"reward_amount": gorm.Expr("reward_amount + ?", amount),
		}).Error
}

func (r *RewardRepository) CreateCommunityFund() (*model.CommunityFund, error) {
	fund := &model.CommunityFund{
		TotalAmount: 0,
		UsedAmount:  0,
		Balance:     0,
	}
	err := r.db.FirstOrCreate(fund).Error
	return fund, err
}

func (r *RewardRepository) GetCommunityFund() (*model.CommunityFund, error) {
	var fund model.CommunityFund
	err := r.db.First(&fund).Error
	if err != nil {
		return r.CreateCommunityFund()
	}
	return &fund, nil
}

func (r *RewardRepository) AddToCommunityFund(amount float64, orderID uint, description string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		fund, err := r.GetCommunityFund()
		if err != nil {
			return err
		}

		fund.TotalAmount += amount
		fund.Balance += amount
		if err := tx.Save(fund).Error; err != nil {
			return err
		}

		record := &model.FundRecord{
			Amount:      amount,
			Type:        1,
			RelatedID:   orderID,
			Description: description,
		}
		return tx.Create(record).Error
	})
}

func (r *RewardRepository) CreateExchangeItem(item *model.ExchangeItem) error {
	return r.db.Create(item).Error
}

func (r *RewardRepository) GetExchangeItems(operaType string, page, pageSize int) ([]model.ExchangeItem, int64, error) {
	var items []model.ExchangeItem
	var total int64

	query := r.db.Model(&model.ExchangeItem{}).Where("status = ?", 1)
	if operaType != "" {
		query = query.Where("opera_type = ?", operaType)
	}
	query.Count(&total)

	err := query.Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&items).Error

	return items, total, err
}

func (r *RewardRepository) GetExchangeItem(id uint) (*model.ExchangeItem, error) {
	var item model.ExchangeItem
	err := r.db.First(&item, id).Error
	if err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *RewardRepository) CreateExchangeOrder(order *model.ExchangeOrder) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(order).Error; err != nil {
			return err
		}

		return tx.Model(&model.ExchangeItem{}).
			Where("id = ?", order.ItemID).
			Update("stock", gorm.Expr("stock - ?", 1)).Error
	})
}

func (r *RewardRepository) GetExchangeOrders(userID uint, page, pageSize int) ([]model.ExchangeOrder, int64, error) {
	var orders []model.ExchangeOrder
	var total int64

	query := r.db.Model(&model.ExchangeOrder{}).Where("user_id = ?", userID)
	query.Count(&total)

	err := query.Preload("Item").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&orders).Error

	return orders, total, err
}
