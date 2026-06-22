package service

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"time"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"
)

type BlockchainService struct {
	nftRepo    *repository.NFTRepository
	walletRepo *repository.WalletRepository
}

func NewBlockchainService() *BlockchainService {
	return &BlockchainService{
		nftRepo:    repository.NewNFTRepository(),
		walletRepo: repository.NewWalletRepository(),
	}
}

func generateTxHash() string {
	b := make([]byte, 32)
	rand.Read(b)
	return "0x" + hex.EncodeToString(b)
}

func generateTokenID(collectionID uint, serialNumber int) string {
	return fmt.Sprintf("1%010d%010d", collectionID, serialNumber)
}

func (s *BlockchainService) GenerateContractAddress(targetType int, targetID uint) string {
	b := make([]byte, 20)
	rand.Read(b)
	return "0x" + hex.EncodeToString(b)
}

func (s *BlockchainService) GetOrCreateCollection(targetType int, targetID uint, operaType, name, description, imageURL string) (*model.NFTCollection, error) {
	if name == "" {
		return nil, errors.New("藏品系列名称不能为空")
	}

	collection, err := s.nftRepo.GetCollectionByTarget(targetType, targetID)
	if err == nil && collection != nil {
		return collection, nil
	}

	contractAddress := s.GenerateContractAddress(targetType, targetID)
	tokenID := fmt.Sprintf("1%010d%010d", targetType, targetID)

	collection = &model.NFTCollection{
		ContractAddress: contractAddress,
		TargetType:      targetType,
		TargetID:        targetID,
		OperaType:       operaType,
		Name:            name,
		Description:     description,
		ImageURL:        imageURL,
		TokenID:         tokenID,
		TotalSupply:     0,
		MintedCount:     0,
		ChainID:         "1",
		Status:          1,
	}

	err = s.nftRepo.CreateCollection(collection)
	if err != nil {
		return nil, err
	}

	return collection, nil
}

func (s *BlockchainService) MintNFT(userID uint, collectionID uint, rewardOrderID uint, walletAddress string) (*model.NFTItem, error) {
	if userID == 0 {
		return nil, errors.New("用户ID不能为空")
	}
	if collectionID == 0 {
		return nil, errors.New("藏品系列ID不能为空")
	}

	collection, err := s.nftRepo.GetCollectionByID(collectionID)
	if err != nil {
		return nil, errors.New("藏品系列不存在")
	}

	if walletAddress == "" {
		wallet, err := s.walletRepo.GetWallet(userID)
		if err != nil {
			return nil, errors.New("获取用户钱包失败")
		}
		walletAddress = wallet.WalletAddress
	}

	serialNumber, err := s.nftRepo.GetNextSerialNumber(collectionID)
	if err != nil {
		return nil, err
	}

	tokenID := generateTokenID(collectionID, serialNumber)
	txHash := generateTxHash()
	tokenURI := s.GenerateTokenURI(collection, serialNumber)
	now := time.Now()

	nftItem := &model.NFTItem{
		CollectionID:   collectionID,
		TokenID:        tokenID,
		UserID:         userID,
		RewardOrderID:  rewardOrderID,
		TokenURI:       tokenURI,
		TxHash:         txHash,
		BlockNumber:    uint64(now.Unix()),
		MintTime:       &now,
		SerialNumber:   serialNumber,
		IsTransferable: true,
		Status:         1,
	}

	err = s.nftRepo.CreateNFTItem(nftItem)
	if err != nil {
		return nil, err
	}

	return nftItem, nil
}

func (s *BlockchainService) SafeTransferFrom(fromUserID uint, toUserID uint, nftItemID uint) (string, error) {
	if fromUserID == 0 {
		return "", errors.New("转出用户ID不能为空")
	}
	if toUserID == 0 {
		return "", errors.New("转入用户ID不能为空")
	}
	if nftItemID == 0 {
		return "", errors.New("NFT ID不能为空")
	}

	nftItem, err := s.nftRepo.GetNFTItemByID(nftItemID)
	if err != nil {
		return "", errors.New("NFT不存在")
	}

	if nftItem.UserID != fromUserID {
		return "", errors.New("无权转移此NFT")
	}

	if !nftItem.IsTransferable {
		return "", errors.New("此NFT不可转移")
	}

	txHash := generateTxHash()

	err = s.nftRepo.TransferNFT(nftItemID, fromUserID, toUserID, txHash)
	if err != nil {
		return "", err
	}

	return txHash, nil
}

func (s *BlockchainService) GenerateTokenURI(collection *model.NFTCollection, serialNumber int) string {
	if collection == nil {
		return ""
	}

	metadata := map[string]interface{}{
		"name":        fmt.Sprintf("%s #%d", collection.Name, serialNumber),
		"description": collection.Description,
		"image":       collection.ImageURL,
		"attributes": []map[string]interface{}{
			{"trait_type": "OperaType", "value": collection.OperaType},
			{"trait_type": "TargetType", "value": strconv.Itoa(collection.TargetType)},
			{"trait_type": "TargetID", "value": strconv.FormatUint(uint64(collection.TargetID), 10)},
			{"trait_type": "SerialNumber", "value": serialNumber},
			{"trait_type": "ContractAddress", "value": collection.ContractAddress},
		},
	}

	jsonData, err := json.Marshal(metadata)
	if err != nil {
		return fmt.Sprintf("ipfs://metadata/%s/%d", collection.TokenID, serialNumber)
	}

	return fmt.Sprintf("data:application/json;base64,%s", hex.EncodeToString(jsonData))
}
