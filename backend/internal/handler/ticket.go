package handler

import (
	"strconv"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/internal/utils"

	"github.com/gin-gonic/gin"
)

type TicketHandler struct {
	service *service.TicketService
}

func NewTicketHandler() *TicketHandler {
	return &TicketHandler{
		service: service.NewTicketService(),
	}
}

func (h *TicketHandler) GetTheaterList(c *gin.Context) {
	theaters, err := h.service.GetTheaterList()
	if err != nil {
		utils.InternalError(c, "获取剧场列表失败")
		return
	}
	utils.Success(c, theaters)
}

func (h *TicketHandler) GetTheaterDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的剧场ID")
		return
	}

	theater, err := h.service.GetTheaterByID(uint(id))
	if err != nil {
		utils.NotFound(c, "剧场不存在")
		return
	}
	utils.Success(c, theater)
}

func (h *TicketHandler) GetShowList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	operaType := c.Query("opera_type")
	startTime := c.Query("start_time")

	shows, total, err := h.service.GetShowList(page, pageSize, operaType, startTime)
	if err != nil {
		utils.InternalError(c, "获取演出列表失败")
		return
	}
	utils.PageSuccess(c, shows, total, page, pageSize)
}

func (h *TicketHandler) GetShowDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的演出ID")
		return
	}

	show, err := h.service.GetShowByID(uint(id))
	if err != nil {
		utils.NotFound(c, "演出不存在")
		return
	}
	utils.Success(c, show)
}

func (h *TicketHandler) GetShowSeats(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的演出ID")
		return
	}

	seats, err := h.service.GetSeatsByShowID(uint(id))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Success(c, seats)
}

type CreateOrderRequest struct {
	ShowID  uint   `json:"show_id" binding:"required"`
	SeatIDs []uint `json:"seat_ids" binding:"required"`
}

func (h *TicketHandler) CreateOrder(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	order, err := h.service.CreateOrder(userID, req.ShowID, req.SeatIDs)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Success(c, order)
}

func (h *TicketHandler) GetOrderList(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	orders, total, err := h.service.GetOrderList(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取订单列表失败")
		return
	}
	utils.PageSuccess(c, orders, total, page, pageSize)
}

func (h *TicketHandler) GetOrderDetail(c *gin.Context) {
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

	order, err := h.service.GetOrderByID(uint(id), userID)
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.Success(c, order)
}

func (h *TicketHandler) PayOrder(c *gin.Context) {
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

	order, err := h.service.PayOrder(uint(id), userID)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Success(c, order)
}

func (h *TicketHandler) RegisterRoutes(r *gin.RouterGroup) {
	theaterGroup := r.Group("/theaters")
	{
		theaterGroup.GET("", h.GetTheaterList)
		theaterGroup.GET("/:id", h.GetTheaterDetail)
	}

	showGroup := r.Group("/shows")
	{
		showGroup.GET("", h.GetShowList)
		showGroup.GET("/:id", h.GetShowDetail)
		showGroup.GET("/:id/seats", h.GetShowSeats)
	}

	orderGroup := r.Group("/orders")
	orderGroup.Use(middleware.JWTAuth())
	{
		orderGroup.POST("", h.CreateOrder)
		orderGroup.GET("", h.GetOrderList)
		orderGroup.GET("/:id", h.GetOrderDetail)
		orderGroup.POST("/:id/pay", h.PayOrder)
	}
}
