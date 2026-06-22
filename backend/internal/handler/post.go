package handler

import (
	"strconv"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/internal/utils"

	"github.com/gin-gonic/gin"
)

type PostHandler struct {
	postService *service.PostService
}

func NewPostHandler() *PostHandler {
	return &PostHandler{
		postService: service.NewPostService(),
	}
}

func (h *PostHandler) GetPostList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))
	operaType := c.Query("opera_type")

	postTypeStr := c.Query("post_type")
	postType := -1
	if postTypeStr != "" {
		postType, _ = strconv.Atoi(postTypeStr)
	}

	posts, total, err := h.postService.GetPostList(page, pageSize, operaType, postType)
	if err != nil {
		utils.InternalError(c, "获取帖子列表失败")
		return
	}

	utils.PageSuccess(c, posts, total, page, pageSize)
}

func (h *PostHandler) GetPostDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的帖子ID")
		return
	}

	post, err := h.postService.GetPostDetail(uint(id))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}

	utils.Success(c, post)
}

func (h *PostHandler) CreatePost(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	var req struct {
		Title         string `json:"title" binding:"required"`
		Content       string `json:"content" binding:"required"`
		OperaType     string `json:"opera_type"`
		PostType      int    `json:"post_type"`
		AudioURL      string `json:"audio_url"`
		AudioDuration int    `json:"audio_duration"`
		Images        string `json:"images"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	post, err := h.postService.CreatePost(
		userID,
		req.Title,
		req.Content,
		req.OperaType,
		req.PostType,
		req.AudioURL,
		req.AudioDuration,
		req.Images,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, post)
}

func (h *PostHandler) UpdatePost(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的帖子ID")
		return
	}

	var req struct {
		Title         string `json:"title" binding:"required"`
		Content       string `json:"content" binding:"required"`
		OperaType     string `json:"opera_type"`
		PostType      int    `json:"post_type"`
		AudioURL      string `json:"audio_url"`
		AudioDuration int    `json:"audio_duration"`
		Images        string `json:"images"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	post, err := h.postService.UpdatePost(
		userID,
		uint(id),
		req.Title,
		req.Content,
		req.OperaType,
		req.PostType,
		req.AudioURL,
		req.AudioDuration,
		req.Images,
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, post)
}

func (h *PostHandler) DeletePost(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的帖子ID")
		return
	}

	err = h.postService.DeletePost(userID, uint(id))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, nil)
}

func (h *PostHandler) GetCommentList(c *gin.Context) {
	idStr := c.Param("id")
	postID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的帖子ID")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	comments, total, err := h.postService.GetCommentList(uint(postID), page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取评论列表失败")
		return
	}

	utils.PageSuccess(c, comments, total, page, pageSize)
}

func (h *PostHandler) CreateComment(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	postID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的帖子ID")
		return
	}

	var req struct {
		Content  string `json:"content" binding:"required"`
		ParentID uint   `json:"parent_id"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, "参数错误")
		return
	}

	comment, err := h.postService.CreateComment(userID, uint(postID), req.Content, req.ParentID)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, comment)
}

func (h *PostHandler) DeleteComment(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	commentID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的评论ID")
		return
	}

	err = h.postService.DeleteComment(userID, uint(commentID))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, nil)
}

func (h *PostHandler) GetTagList(c *gin.Context) {
	tags, err := h.postService.GetTagList()
	if err != nil {
		utils.InternalError(c, "获取标签列表失败")
		return
	}

	utils.Success(c, tags)
}

func (h *PostHandler) Follow(c *gin.Context) {
	followerID := middleware.GetUserID(c)
	if followerID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	followingID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的用户ID")
		return
	}

	err = h.postService.Follow(followerID, uint(followingID))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, nil)
}

func (h *PostHandler) Unfollow(c *gin.Context) {
	followerID := middleware.GetUserID(c)
	if followerID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	followingID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的用户ID")
		return
	}

	err = h.postService.Unfollow(followerID, uint(followingID))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, nil)
}

func (h *PostHandler) GetFollowers(c *gin.Context) {
	idStr := c.Param("id")
	userID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的用户ID")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	users, total, err := h.postService.GetFollowers(uint(userID), page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取粉丝列表失败")
		return
	}

	utils.PageSuccess(c, users, total, page, pageSize)
}

func (h *PostHandler) GetFollowing(c *gin.Context) {
	idStr := c.Param("id")
	userID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的用户ID")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	users, total, err := h.postService.GetFollowing(uint(userID), page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取关注列表失败")
		return
	}

	utils.PageSuccess(c, users, total, page, pageSize)
}

func (h *PostHandler) GetMessageList(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	messages, total, err := h.postService.GetMessageList(userID, page, pageSize)
	if err != nil {
		utils.InternalError(c, "获取消息列表失败")
		return
	}

	utils.PageSuccess(c, messages, total, page, pageSize)
}

func (h *PostHandler) GetUnreadMessageCount(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	count, err := h.postService.GetUnreadMessageCount(userID)
	if err != nil {
		utils.InternalError(c, "获取未读消息数失败")
		return
	}

	utils.Success(c, gin.H{
		"unread_count": count,
	})
}

func (h *PostHandler) MarkMessageAsRead(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	messageID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的消息ID")
		return
	}

	err = h.postService.MarkMessageAsRead(userID, uint(messageID))
	if err != nil {
		utils.InternalError(c, "标记已读失败")
		return
	}

	utils.Success(c, nil)
}

func (h *PostHandler) LikePost(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.Unauthorized(c, "请先登录")
		return
	}

	idStr := c.Param("id")
	postID, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		utils.BadRequest(c, "无效的帖子ID")
		return
	}

	isLiked, err := h.postService.LikePost(userID, uint(postID))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.Success(c, gin.H{
		"is_liked": isLiked,
	})
}

func (h *PostHandler) RegisterRoutes(r *gin.RouterGroup) {
	posts := r.Group("/posts")
	{
		posts.GET("", h.GetPostList)
		posts.GET("/:id", h.GetPostDetail)
		posts.POST("", middleware.JWTAuth(), h.CreatePost)
		posts.PUT("/:id", middleware.JWTAuth(), h.UpdatePost)
		posts.DELETE("/:id", middleware.JWTAuth(), h.DeletePost)
		posts.GET("/:id/comments", h.GetCommentList)
		posts.POST("/:id/comments", middleware.JWTAuth(), h.CreateComment)
		posts.POST("/:id/like", middleware.JWTAuth(), h.LikePost)
	}

	comments := r.Group("/comments")
	comments.Use(middleware.JWTAuth())
	{
		comments.DELETE("/:id", h.DeleteComment)
	}

	r.GET("/tags", h.GetTagList)

	users := r.Group("/users")
	{
		users.POST("/:id/follow", middleware.JWTAuth(), h.Follow)
		users.POST("/:id/unfollow", middleware.JWTAuth(), h.Unfollow)
		users.GET("/:id/followers", h.GetFollowers)
		users.GET("/:id/following", h.GetFollowing)
	}

	messages := r.Group("/messages")
	messages.Use(middleware.JWTAuth())
	{
		messages.GET("", h.GetMessageList)
		messages.GET("/unread-count", h.GetUnreadMessageCount)
		messages.POST("/:id/read", h.MarkMessageAsRead)
	}
}
