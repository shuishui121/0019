package repository

import (
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"gorm.io/gorm"
)

type NFTRepository struct {
	db *gorm.DB
}

func NewNFTRepository() *NFTRepository {
	return &NFTRepository{
		db: config.DB,
	}
}

func (r *NFTRepository) CreateCollection(collection *model.NFTCollection) error {
	return r.db.Create(collection).Error
}

func (r *NFTRepository) GetCollectionByID(id uint) (*model.NFTCollection, error) {
	var collection model.NFTCollection
	err := r.db.First(&collection, id).Error
	if err != nil {
		return nil, err
	}
	return &collection, nil
}

func (r *NFTRepository) GetCollectionByTarget(targetType int, targetID uint) (*model.NFTCollection, error) {
	var collection model.NFTCollection
	err := r.db.First(&collection, "target_type = ? AND target_id = ?", targetType, targetID).Error
	if err != nil {
		return nil, err
	}
	return &collection, nil
}

func (r *NFTRepository) GetCollectionByContract(contractAddress string) (*model.NFTCollection, error) {
	var collection model.NFTCollection
	err := r.db.First(&collection, "contract_address = ?", contractAddress).Error
	if err != nil {
		return nil, err
	}
	return &collection, nil
}

func (r *NFTRepository) UpdateCollection(collection *model.NFTCollection) error {
	return r.db.Save(collection).Error
}

func (r *NFTRepository) IncrementMintedCount(collectionID uint) error {
	return r.db.Model(&model.NFTCollection{}).
		Where("id = ?", collectionID).
		UpdateColumn("minted_count", gorm.Expr("minted_count + ?", 1)).Error
}

func (r *NFTRepository) CreateNFTItem(item *model.NFTItem) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(item).Error; err != nil {
			return err
		}

		return tx.Model(&model.NFTCollection{}).
			Where("id = ?", item.CollectionID).
			UpdateColumn("minted_count", gorm.Expr("minted_count + ?", 1)).Error
	})
}

func (r *NFTRepository) GetNFTItemByID(id uint) (*model.NFTItem, error) {
	var item model.NFTItem
	err := r.db.Preload("Collection").Preload("User").First(&item, id).Error
	if err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *NFTRepository) GetNFTItemByTxHash(txHash string) (*model.NFTItem, error) {
	var item model.NFTItem
	err := r.db.Preload("Collection").Preload("User").First(&item, "tx_hash = ?", txHash).Error
	if err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *NFTRepository) GetUserNFTs(userID uint, operaType string, page, pageSize int) ([]model.NFTItem, int64, error) {
	var items []model.NFTItem
	var total int64

	query := r.db.Model(&model.NFTItem{}).
		Joins("JOIN nft_collections ON nft_items.collection_id = nft_collections.id").
		Where("nft_items.user_id = ? AND nft_items.status = ?", userID, 1)

	if operaType != "" {
		query = query.Where("nft_collections.opera_type = ?", operaType)
	}

	query.Count(&total)

	err := query.Preload("Collection").
		Order("nft_items.created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&items).Error

	return items, total, err
}

func (r *NFTRepository) GetUserNFTCountByOpera(userID uint, operaType string) (int64, error) {
	var count int64
	err := r.db.Model(&model.NFTItem{}).
		Joins("JOIN nft_collections ON nft_items.collection_id = nft_collections.id").
		Where("nft_items.user_id = ? AND nft_collections.opera_type = ? AND nft_items.status = ?", userID, operaType, 1).
		Count(&count).Error
	return count, err
}

func (r *NFTRepository) GetUserNFTCountByOperaGroup(userID uint) (map[string]int64, error) {
	type Result struct {
		OperaType string
		Count     int64
	}
	var results []Result

	err := r.db.Model(&model.NFTItem{}).
		Select("nft_collections.opera_type, COUNT(*) as count").
		Joins("JOIN nft_collections ON nft_items.collection_id = nft_collections.id").
		Where("nft_items.user_id = ? AND nft_items.status = ?", userID, 1).
		Group("nft_collections.opera_type").
		Scan(&results).Error

	if err != nil {
		return nil, err
	}

	countMap := make(map[string]int64)
	for _, r := range results {
		countMap[r.OperaType] = r.Count
	}
	return countMap, nil
}

func (r *NFTRepository) GetNFTsByCollection(collectionID uint, page, pageSize int) ([]model.NFTItem, int64, error) {
	var items []model.NFTItem
	var total int64

	query := r.db.Model(&model.NFTItem{}).Where("collection_id = ? AND status = ?", collectionID, 1)
	query.Count(&total)

	err := query.Preload("User").
		Order("serial_number ASC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&items).Error

	return items, total, err
}

func (r *NFTRepository) UpdateNFTItem(item *model.NFTItem) error {
	return r.db.Save(item).Error
}

func (r *NFTRepository) TransferNFT(itemID uint, fromUserID uint, toUserID uint, txHash string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		item, err := r.GetNFTItemByID(itemID)
		if err != nil {
			return err
		}

		if item.UserID != fromUserID {
			return gorm.ErrRecordNotFound
		}

		oldUserID := item.UserID
		item.UserID = toUserID
		item.TxHash = txHash
		if err := tx.Save(item).Error; err != nil {
			return err
		}

		transfer := &model.NFTTransfer{
			NFTItemID:   itemID,
			FromUserID:  oldUserID,
			ToUserID:    toUserID,
			TxHash:      txHash,
			Status:      1,
		}
		return tx.Create(transfer).Error
	})
}

func (r *NFTRepository) GetNFTTransferHistory(itemID uint, page, pageSize int) ([]model.NFTTransfer, int64, error) {
	var transfers []model.NFTTransfer
	var total int64

	query := r.db.Model(&model.NFTTransfer{}).Where("nft_item_id = ?", itemID)
	query.Count(&total)

	err := query.Preload("FromUser").Preload("ToUser").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&transfers).Error

	return transfers, total, err
}

func (r *NFTRepository) GetNFTLeaderboard(operaType string, page, pageSize int) ([]struct {
	UserID   uint
	Nickname string
	Avatar   string
	Count    int64
}, int64, error) {
	type Result struct {
		UserID   uint
		Nickname string
		Avatar   string
		Count    int64
	}
	var results []Result
	var total int64

	query := r.db.Model(&model.NFTItem{}).
		Select("nft_items.user_id, users.nickname, users.avatar, COUNT(*) as count").
		Joins("JOIN users ON nft_items.user_id = users.id").
		Joins("JOIN nft_collections ON nft_items.collection_id = nft_collections.id").
		Where("nft_items.status = ?", 1)

	if operaType != "" {
		query = query.Where("nft_collections.opera_type = ?", operaType)
	}

	subQuery := query.Session(&gorm.Session{}).Group("nft_items.user_id")

	subQuery.Count(&total)

	err := subQuery.
		Order("count DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Scan(&results).Error

	return results, total, err
}

func (r *NFTRepository) GetNextSerialNumber(collectionID uint) (int, error) {
	var maxSerial int
	err := r.db.Model(&model.NFTItem{}).
		Where("collection_id = ?", collectionID).
		Select("COALESCE(MAX(serial_number), 0)").
		Scan(&maxSerial).Error
	return maxSerial + 1, err
}

func (r *NFTRepository) GetNFTByOrderID(orderID uint) (*model.NFTItem, error) {
	var item model.NFTItem
	err := r.db.Preload("Collection").Preload("User").First(&item, "reward_order_id = ?", orderID).Error
	if err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *NFTRepository) GetUserEarliestNFTs(userID uint, operaType string, limit int) ([]model.NFTItem, error) {
	var items []model.NFTItem
	err := r.db.Model(&model.NFTItem{}).
		Joins("JOIN nft_collections ON nft_items.collection_id = nft_collections.id").
		Where("nft_items.user_id = ? AND nft_collections.opera_type = ? AND nft_items.status = ?", userID, operaType, 1).
		Preload("Collection").
		Order("nft_items.created_at ASC").
		Limit(limit).
		Find(&items).Error
	return items, err
}

func (r *NFTRepository) BatchUpdateNFTStatus(ids []uint, status int) error {
	return r.db.Model(&model.NFTItem{}).
		Where("id IN ?", ids).
		Update("status", status).Error
}
