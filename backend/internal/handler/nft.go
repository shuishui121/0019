package handler

import (
	"strconv"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/internal/utils"

	"github.com/gin-gonic/gin"
)

type NFTHandler struct {
	nftService    *service.NFTService
	walletService *service.WalletService
}

func NewNFTHandler() *NFTHandler {
	return &NFTHandler{
		nftService:    service.NewNFTService(),
		walletService: service.NewWalletService(),
	}
}

func (h *NFTHandler) GetMyNFTs(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	operaType := c.Query("opera_type")

	nfts, total, err := h.nftService.GetUserNFTs(userID, operaType, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取藏品列表失败")
		return
	}

	utils.PageSuccess(c, nfts, total, page, pageSize)
}

func (h *NFTHandler) GetNFTDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的藏品ID")
		return
	}

	nft, err := h.nftService.GetNFTDetail(uint(id))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}

	utils.Success(c, nft)
}

func (h *NFTHandler) GetMyNFTStats(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	stats, err := h.nftService.GetUserNFTStats(userID)
	if err != nil {
		utils.InternalError(c, "获取藏品统计失败")
		return
	}

	utils.Success(c, stats)
}

func (h *NFTHandler) GetNFTLeaderboard(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	operaType := c.Query("opera_type")

	leaderboard, total, err := h.nftService.GetNFTLeaderboard(operaType, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取排行榜失败")
		return
	}

	utils.PageSuccess(c, leaderboard, total, page, pageSize)
}

func (h *NFTHandler) TransferNFT(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	nftItemID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的藏品ID")
		return
	}

	var req struct {
		ToUserID uint `json:"to_user_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	txHash, err := h.nftService.TransferNFT(userID, req.ToUserID, uint(nftItemID))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"tx_hash": txHash,
	})
}

func (h *NFTHandler) GetTransferHistory(c *gin.Context) {
	idStr := c.Param("id")
	nftItemID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的藏品ID")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	history, total, err := h.nftService.GetTransferHistory(uint(nftItemID), page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取流转历史失败")
		return
	}

	utils.PageSuccess(c, history, total, page, pageSize)
}

func (h *NFTHandler) GetExchangeItems(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	operaType := c.Query("opera_type")

	items, total, err := h.nftService.GetExchangeItems(operaType, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取可兑换周边失败")
		return
	}

	utils.PageSuccess(c, items, total, page, pageSize)
}

func (h *NFTHandler) ExchangeNFTs(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req struct {
		ItemID        uint   `json:"item_id" binding:"required"`
		OperaType     string `json:"opera_type" binding:"required"`
		ReceiverName  string `json:"receiver_name" binding:"required"`
		ReceiverPhone string `json:"receiver_phone" binding:"required"`
		Address       string `json:"address" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	order, err := h.nftService.ExchangeNFTs(
		userID,
		req.ItemID,
		req.OperaType,
		req.ReceiverName,
		req.ReceiverPhone,
		req.Address,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, order)
}

func (h *NFTHandler) GetExchangeOrders(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	orders, total, err := h.nftService.GetExchangeOrders(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取兑换记录失败")
		return
	}

	utils.PageSuccess(c, orders, total, page, pageSize)
}

func (h *NFTHandler) GetWallet(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	wallet, err := h.walletService.GetWallet(userID)
	if err != nil {
		utils.InternalError(c, "获取钱包信息失败")
		return
	}

	utils.Success(c, wallet)
}

func (h *NFTHandler) GetWalletTransactions(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	txTypeStr := c.Query("type")
	txType := -1
	if txTypeStr != "" {
		txType, _ = strconv.Atoi(txTypeStr)
	}

	transactions, total, err := h.walletService.GetTransactions(userID, txType, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取交易记录失败")
		return
	}

	utils.PageSuccess(c, transactions, total, page, pageSize)
}

func (h *NFTHandler) RegisterRoutes(r *gin.RouterGroup) {
	nfts := r.Group("/nfts")
	{
		nfts.GET("/my", middleware.JWTAuth(), h.GetMyNFTs)
		nfts.GET("/stats", middleware.JWTAuth(), h.GetMyNFTStats)
		nfts.GET("/leaderboard", h.GetNFTLeaderboard)
		nfts.GET("/:id", h.GetNFTDetail)
		nfts.POST("/:id/transfer", middleware.JWTAuth(), h.TransferNFT)
		nfts.GET("/:id/history", h.GetTransferHistory)

		nfts.GET("/exchange/items", h.GetExchangeItems)
		nfts.POST("/exchange", middleware.JWTAuth(), h.ExchangeNFTs)
		nfts.GET("/exchange/orders", middleware.JWTAuth(), h.GetExchangeOrders)
	}

	wallet := r.Group("/wallet")
	wallet.Use(middleware.JWTAuth())
	{
		wallet.GET("", h.GetWallet)
		wallet.GET("/transactions", h.GetWalletTransactions)
	}
}
