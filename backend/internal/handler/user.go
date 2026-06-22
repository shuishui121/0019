package handler

import (
	"strconv"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/internal/utils"

	"github.com/gin-gonic/gin"
)

type UserHandler struct {
	userService *service.UserService
}

func NewUserHandler() *UserHandler {
	return &UserHandler{
		userService: service.NewUserService(),
	}
}

type createWorkRequest struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
	OperaType   string `json:"opera_type"`
	AudioURL    string `json:"audio_url" binding:"required"`
	Duration    int    `json:"duration"`
}

type addWatchedRequest struct {
	ShowID  uint   `json:"show_id" binding:"required"`
	Rating  int    `json:"rating"`
	Comment string `json:"comment"`
}

func (h *UserHandler) GetMyWorks(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	works, total, err := h.userService.GetUserWorks(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取作品列表失败")
		return
	}

	utils.PageSuccess(c, works, total, page, pageSize)
}

func (h *UserHandler) UploadWork(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req createWorkRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误: "+err.Error())
		return
	}

	work, err := h.userService.CreateUserWork(
		userID,
		req.Title,
		req.Description,
		req.OperaType,
		req.AudioURL,
		req.Duration,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, work)
}

func (h *UserHandler) DeleteWork(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的作品ID")
		return
	}

	err = h.userService.DeleteUserWork(userID, uint(id))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "删除成功", nil)
}

func (h *UserHandler) GetWatchedShows(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	watched, total, err := h.userService.GetWatchedShows(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取看过的戏失败")
		return
	}

	utils.PageSuccess(c, watched, total, page, pageSize)
}

func (h *UserHandler) AddWatchedShow(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req addWatchedRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误: "+err.Error())
		return
	}

	watched, err := h.userService.AddWatchedShow(
		userID,
		req.ShowID,
		req.Rating,
		req.Comment,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, watched)
}

func (h *UserHandler) RemoveWatchedShow(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的ID")
		return
	}

	err = h.userService.RemoveWatchedShow(userID, uint(id))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "取消成功", nil)
}

func (h *UserHandler) GetFollowing(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	users, total, err := h.userService.GetFollowing(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取关注列表失败")
		return
	}

	utils.PageSuccess(c, users, total, page, pageSize)
}

func (h *UserHandler) GetFollowers(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	users, total, err := h.userService.GetFollowers(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取粉丝列表失败")
		return
	}

	utils.PageSuccess(c, users, total, page, pageSize)
}

func (h *UserHandler) GetMyOrders(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	orders, total, err := h.userService.GetUserOrders(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取购票记录失败")
		return
	}

	utils.PageSuccess(c, orders, total, page, pageSize)
}

func (h *UserHandler) GetUserProfile(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的用户ID")
		return
	}

	profile, err := h.userService.GetUserProfile(uint(id))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}

	utils.Success(c, profile)
}

func (h *UserHandler) GetUserPosts(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的用户ID")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	posts, total, err := h.userService.GetUserPosts(uint(id), page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取用户帖子失败")
		return
	}

	utils.PageSuccess(c, posts, total, page, pageSize)
}

func (h *UserHandler) UploadFile(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	fileType := c.DefaultQuery("type", "image")

	file, err := c.FormFile("file")
	if err != nil {
		utils.BadRequest(c, "请选择要上传的文件")
		return
	}

	fileURL, err := h.userService.UploadFile(userID, file, fileType)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"url": fileURL,
	})
}

func (h *UserHandler) GetDailyStats(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "30"))

	stats, total, err := h.userService.GetDailyStats(page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取统计数据失败")
		return
	}

	utils.PageSuccess(c, stats, total, page, pageSize)
}

func (h *UserHandler) GetSummaryStats(c *gin.Context) {
	summary, err := h.userService.GetSummaryStats()
	if err != nil {
		utils.InternalError(c, "获取汇总统计失败")
		return
	}

	utils.Success(c, summary)
}

func (h *UserHandler) RegisterRoutes(r *gin.RouterGroup) {
	user := r.Group("/user")
	user.Use(middleware.JWTAuth())
	{
		works := user.Group("/works")
		{
			works.GET("", h.GetMyWorks)
			works.POST("", h.UploadWork)
			works.DELETE("/:id", h.DeleteWork)
		}

		watched := user.Group("/watched")
		{
			watched.GET("", h.GetWatchedShows)
			watched.POST("", h.AddWatchedShow)
			watched.DELETE("/:id", h.RemoveWatchedShow)
		}

		user.GET("/following", h.GetFollowing)
		user.GET("/followers", h.GetFollowers)
		user.GET("/orders", h.GetMyOrders)
	}

	r.GET("/users/:id", h.GetUserProfile)
	r.GET("/users/:id/posts", h.GetUserPosts)

	r.POST("/upload", middleware.JWTAuth(), h.UploadFile)

	stats := r.Group("/stats")
	{
		stats.GET("/daily", h.GetDailyStats)
		stats.GET("/summary", h.GetSummaryStats)
	}
}
