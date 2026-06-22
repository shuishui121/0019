package handler

import (
	"fmt"
	"strconv"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/internal/utils"

	"github.com/gin-gonic/gin"
)

type RewardHandler struct {
	rewardService *service.RewardService
}

func NewRewardHandler() *RewardHandler {
	return &RewardHandler{
		rewardService: service.NewRewardService(),
	}
}

func (h *RewardHandler) CreateReward(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req struct {
		TargetType int     `json:"target_type" binding:"required"`
		TargetID   uint    `json:"target_id" binding:"required"`
		Amount     float64 `json:"amount" binding:"required"`
		PayChannel string `json:"pay_channel" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	serviceReq := &service.CreateRewardRequest{
		TargetType: req.TargetType,
		TargetID:   req.TargetID,
		Amount:     req.Amount,
		PayChannel: req.PayChannel,
	}

	order, err := h.rewardService.CreateRewardOrder(userID, serviceReq)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, order)
}

func (h *RewardHandler) PaymentNotify(c *gin.Context) {
	var req struct {
		OrderNo       string `json:"order_no" binding:"required"`
		TransactionID string `json:"transaction_id" binding:"required"`
		Status        int    `json:"status" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	serviceReq := &service.PaymentNotifyRequest{
		OrderNo:       req.OrderNo,
		TransactionID: req.TransactionID,
		Status:        req.Status,
	}

	order, nftItem, err := h.rewardService.ProcessPaymentNotify(serviceReq)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"order": order,
		"nft":   nftItem,
	})
}

func (h *RewardHandler) SimulatePay(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的订单ID")
		return
	}

	orderNo := fmt.Sprintf("REW%d", id)
	if len(idStr) > 10 {
		orderNo = idStr
	}

	notifyReq := &service.PaymentNotifyRequest{
		OrderNo:       orderNo,
		TransactionID: fmt.Sprintf("SIM%d", id),
		Status:        1,
	}

	order, nftItem, err := h.rewardService.ProcessPaymentNotify(notifyReq)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"order": order,
		"nft":   nftItem,
	})
}

func (h *RewardHandler) GetMyRewards(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	orders, total, err := h.rewardService.GetUserRewardOrders(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取打赏记录失败")
		return
	}

	utils.PageSuccess(c, orders, total, page, pageSize)
}

func (h *RewardHandler) GetReceivedRewards(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	orders, total, err := h.rewardService.GetReceivedRewards(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取收到的打赏失败")
		return
	}

	utils.PageSuccess(c, orders, total, page, pageSize)
}

func (h *RewardHandler) GetRewardStats(c *gin.Context) {
	targetTypeStr := c.Query("target_type")
	targetType, err := strconv.Atoi(targetTypeStr)
	if err != nil {
		utils.BadRequest(c, "无效的目标类型")
		return
	}

	targetIDStr := c.Query("target_id")
	targetID, err := strconv.ParseUint(targetIDStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的目标ID")
		return
	}

	count, totalAmount, err := h.rewardService.GetRewardStats(targetType, uint(targetID))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"count":        count,
		"total_amount": totalAmount,
	})
}

func (h *RewardHandler) RegisterRoutes(r *gin.RouterGroup) {
	rewards := r.Group("/rewards")
	{
		rewards.POST("/notify", h.PaymentNotify)
		rewards.GET("/stats", h.GetRewardStats)

		auth := rewards.Group("")
		auth.Use(middleware.JWTAuth())
		{
			auth.POST("/create", h.CreateReward)
			auth.POST("/:id/simulate-pay", h.SimulatePay)
			auth.GET("/sent", h.GetMyRewards)
			auth.GET("/received", h.GetReceivedRewards)
		}
	}
}
