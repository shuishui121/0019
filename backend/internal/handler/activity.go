package handler

import (
	"strconv"
	"time"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/internal/utils"

	"github.com/gin-gonic/gin"
)

type ActivityHandler struct {
	activityService *service.ActivityService
}

func NewActivityHandler() *ActivityHandler {
	return &ActivityHandler{
		activityService: service.NewActivityService(),
	}
}

type createActivityRequest struct {
	Title        string    `json:"title" binding:"required"`
	Description  string    `json:"description"`
	TheaterID    uint      `json:"theater_id"`
	ShowID       uint      `json:"show_id"`
	ActivityTime time.Time `json:"activity_time" binding:"required"`
	MeetPlace    string    `json:"meet_place"`
	MaxPeople    int       `json:"max_people"`
}

type updateActivityRequest struct {
	Title        string    `json:"title"`
	Description  string    `json:"description"`
	TheaterID    uint      `json:"theater_id"`
	ShowID       uint      `json:"show_id"`
	ActivityTime time.Time `json:"activity_time"`
	MeetPlace    string    `json:"meet_place"`
	MaxPeople    int       `json:"max_people"`
}

type joinActivityRequest struct {
	Remark string `json:"remark"`
}

func (h *ActivityHandler) GetActivityList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	keyword := c.Query("keyword")

	var startTime, endTime *time.Time
	if startStr := c.Query("start_time"); startStr != "" {
		if t, err := time.Parse("2006-01-02 15:04:05", startStr); err == nil {
			startTime = &t
		} else if t, err := time.Parse("2006-01-02", startStr); err == nil {
			startTime = &t
		}
	}
	if endStr := c.Query("end_time"); endStr != "" {
		if t, err := time.Parse("2006-01-02 15:04:05", endStr); err == nil {
			endTime = &t
		} else if t, err := time.Parse("2006-01-02", endStr); err == nil {
			endTime = &t
		}
	}

	list, total, err := h.activityService.GetActivityList(page, pageSize, startTime, endTime, keyword)
	if err != nil {
		utils.InternalError(c, "获取活动列表失败")
		return
	}

	utils.PageSuccess(c, list, total, page, pageSize)
}

func (h *ActivityHandler) GetActivityDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的活动ID")
		return
	}

	activity, err := h.activityService.GetActivityDetail(uint(id))
	if err != nil {
		utils.NotFound(c, "活动不存在")
		return
	}

	utils.Success(c, activity)
}

func (h *ActivityHandler) CreateActivity(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req createActivityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误: "+err.Error())
		return
	}

	activity, err := h.activityService.CreateActivity(
		userID,
		req.Title,
		req.Description,
		req.TheaterID,
		req.ShowID,
		req.ActivityTime,
		req.MeetPlace,
		req.MaxPeople,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, activity)
}

func (h *ActivityHandler) UpdateActivity(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的活动ID")
		return
	}

	var req updateActivityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误: "+err.Error())
		return
	}

	activity, err := h.activityService.UpdateActivity(
		userID,
		uint(id),
		req.Title,
		req.Description,
		req.TheaterID,
		req.ShowID,
		req.ActivityTime,
		req.MeetPlace,
		req.MaxPeople,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, activity)
}

func (h *ActivityHandler) DeleteActivity(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的活动ID")
		return
	}

	err = h.activityService.DeleteActivity(userID, uint(id))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "删除成功", nil)
}

func (h *ActivityHandler) JoinActivity(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的活动ID")
		return
	}

	var req joinActivityRequest
	c.ShouldBindJSON(&req)

	err = h.activityService.JoinActivity(userID, uint(id), req.Remark)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "报名成功", nil)
}

func (h *ActivityHandler) QuitActivity(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的活动ID")
		return
	}

	err = h.activityService.QuitActivity(userID, uint(id))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "已退出活动", nil)
}

func (h *ActivityHandler) GetParticipants(c *gin.Context) {
	userID := middleware.GetUserID(c)

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的活动ID")
		return
	}

	participants, total, isOrganizer, err := h.activityService.GetParticipants(uint(id), userID)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"list":         participants,
		"total":        total,
		"is_organizer": isOrganizer,
	})
}

func (h *ActivityHandler) RegisterRoutes(r *gin.RouterGroup) {
	activities := r.Group("/activities")
	{
		activities.GET("", h.GetActivityList)
		activities.GET("/:id", h.GetActivityDetail)
		activities.POST("", middleware.JWTAuth(), h.CreateActivity)
		activities.PUT("/:id", middleware.JWTAuth(), h.UpdateActivity)
		activities.DELETE("/:id", middleware.JWTAuth(), h.DeleteActivity)
		activities.POST("/:id/join", middleware.JWTAuth(), h.JoinActivity)
		activities.POST("/:id/quit", middleware.JWTAuth(), h.QuitActivity)
		activities.GET("/:id/participants", h.GetParticipants)
	}
}
