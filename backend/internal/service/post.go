package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"
	"ximi-community/internal/config"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"
	"ximi-community/pkg/sensitive"

	"github.com/redis/go-redis/v9"
)

type PostService struct {
	postRepo *repository.PostRepository
}

func NewPostService() *PostService {
	return &PostService{
		postRepo: repository.NewPostRepository(),
	}
}

type PostListCache struct {
	List  []model.Post
	Total int64
}

func (s *PostService) GetPostList(page, pageSize int, operaType string, postType int) ([]model.Post, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}

	cacheKey := fmt.Sprintf("post:list:%d:%d:%s:%d", page, pageSize, operaType, postType)
	ctx := context.Background()

	cached, err := config.RedisClient.Get(ctx, cacheKey).Result()
	if err == nil {
		var cacheData PostListCache
		if json.Unmarshal([]byte(cached), &cacheData) == nil {
			return cacheData.List, cacheData.Total, nil
		}
	}

	posts, total, err := s.postRepo.GetPostList(page, pageSize, operaType, postType)
	if err != nil {
		return nil, 0, err
	}

	cacheData := PostListCache{
		List:  posts,
		Total: total,
	}
	cacheJSON, _ := json.Marshal(cacheData)
	config.RedisClient.SetEX(ctx, cacheKey, cacheJSON, 60*time.Second)

	return posts, total, nil
}

func ClearPostListCache() {
	ctx := context.Background()
	iter := config.RedisClient.Scan(ctx, 0, "post:list:*", 0).Iterator()
	for iter.Next(ctx) {
		config.RedisClient.Del(ctx, iter.Val())
	}
}

func (s *PostService) GetPostDetail(id uint) (*model.Post, error) {
	post, err := s.postRepo.GetPostByID(id)
	if err != nil {
		return nil, err
	}
	if post.Status != 1 {
		return nil, errors.New("帖子不存在或已删除")
	}

	err = s.postRepo.IncrementViewCount(id)
	if err != nil {
		return nil, err
	}

	post.ViewCount++
	return post, nil
}

func (s *PostService) CreatePost(userID uint, title, content, operaType string, postType int, audioURL string, audioDuration int, images string) (*model.Post, error) {
	if sensitive.ContainsSensitive(title) || sensitive.ContainsSensitive(content) {
		return nil, errors.New("内容包含敏感词，请修改后重试")
	}

	post := &model.Post{
		UserID:        userID,
		Title:         title,
		Content:       content,
		OperaType:     operaType,
		PostType:      postType,
		AudioURL:      audioURL,
		AudioDuration: audioDuration,
		Images:        images,
		Status:        1,
	}

	err := s.postRepo.CreatePost(post)
	if err != nil {
		return nil, err
	}

	if operaType != "" {
		tag, err := s.postRepo.GetTagByName(operaType)
		if err != nil {
			tag = &model.Tag{
				Name:  operaType,
				Type:  "opera",
				Count: 0,
			}
			err = s.postRepo.CreateTag(tag)
			if err != nil {
				return post, nil
			}
		}
		s.postRepo.IncrementTagCount(tag.ID)

		postTag := &model.PostTag{
			PostID: post.ID,
			TagID:  tag.ID,
		}
		s.postRepo.CreatePostTag(postTag)
	}

	go s.sendNewPostNotification(userID, post.ID, title)

	ClearPostListCache()

	return post, nil
}

func (s *PostService) sendNewPostNotification(userID uint, postID uint, postTitle string) {
	user, err := s.postRepo.GetUserByID(userID)
	if err != nil {
		return
	}

	followerIDs, err := s.postRepo.GetFollowerIDs(userID)
	if err != nil || len(followerIDs) == 0 {
		return
	}

	var messages []model.Message
	for _, followerID := range followerIDs {
		messages = append(messages, model.Message{
			UserID:    followerID,
			Type:      1,
			Title:     "新帖提醒",
			Content:   fmt.Sprintf("你关注的%s发布了新帖子：%s", user.Nickname, postTitle),
			RelatedID: postID,
			IsRead:    false,
		})
	}

	s.postRepo.BatchCreateMessages(messages)
}

func (s *PostService) UpdatePost(userID uint, postID uint, title, content, operaType string, postType int, audioURL string, audioDuration int, images string) (*model.Post, error) {
	post, err := s.postRepo.GetPostByID(postID)
	if err != nil {
		return nil, errors.New("帖子不存在")
	}

	if post.UserID != userID {
		return nil, errors.New("无权编辑他人的帖子")
	}

	if sensitive.ContainsSensitive(title) || sensitive.ContainsSensitive(content) {
		return nil, errors.New("内容包含敏感词，请修改后重试")
	}

	post.Title = title
	post.Content = content
	post.OperaType = operaType
	post.PostType = postType
	post.AudioURL = audioURL
	post.AudioDuration = audioDuration
	post.Images = images

	err = s.postRepo.UpdatePost(post)
	if err != nil {
		return nil, err
	}

	return post, nil
}

func (s *PostService) DeletePost(userID uint, postID uint) error {
	post, err := s.postRepo.GetPostByID(postID)
	if err != nil {
		return errors.New("帖子不存在")
	}

	if post.UserID != userID {
		return errors.New("无权删除他人的帖子")
	}

	return s.postRepo.DeletePost(postID)
}

func (s *PostService) GetCommentList(postID uint, page, pageSize int) ([]model.Comment, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}
	return s.postRepo.GetCommentList(postID, page, pageSize)
}

func (s *PostService) CreateComment(userID uint, postID uint, content string, parentID uint) (*model.Comment, error) {
	if sensitive.ContainsSensitive(content) {
		return nil, errors.New("评论包含敏感词，请修改后重试")
	}

	post, err := s.postRepo.GetPostByID(postID)
	if err != nil || post.Status != 1 {
		return nil, errors.New("帖子不存在或已删除")
	}

	comment := &model.Comment{
		PostID:   postID,
		UserID:   userID,
		Content:  content,
		ParentID: parentID,
		Status:   1,
	}

	err = s.postRepo.CreateComment(comment)
	if err != nil {
		return nil, err
	}

	s.postRepo.IncrementCommentCount(postID)

	if post.UserID != userID {
		message := &model.Message{
			UserID:    post.UserID,
			Type:      2,
			Title:     "评论提醒",
			Content:   "你的帖子收到了新评论",
			RelatedID: postID,
			IsRead:    false,
		}
		s.postRepo.CreateMessage(message)
	}

	return comment, nil
}

func (s *PostService) DeleteComment(userID uint, commentID uint) error {
	comment, err := s.postRepo.GetCommentByID(commentID)
	if err != nil {
		return errors.New("评论不存在")
	}

	if comment.UserID != userID {
		return errors.New("无权删除他人的评论")
	}

	err = s.postRepo.DeleteComment(commentID)
	if err != nil {
		return err
	}

	s.postRepo.DecrementCommentCount(comment.PostID)

	return nil
}

func (s *PostService) GetTagList() ([]model.Tag, error) {
	return s.postRepo.GetTagList()
}

func (s *PostService) Follow(followerID uint, followingID uint) error {
	if followerID == followingID {
		return errors.New("不能关注自己")
	}

	user, err := s.postRepo.GetUserByID(followingID)
	if err != nil || user.Status != 1 {
		return errors.New("用户不存在")
	}

	if s.postRepo.IsFollowing(followerID, followingID) {
		return errors.New("已经关注了该用户")
	}

	return s.postRepo.Follow(followerID, followingID)
}

func (s *PostService) Unfollow(followerID uint, followingID uint) error {
	if followerID == followingID {
		return errors.New("不能取消关注自己")
	}

	if !s.postRepo.IsFollowing(followerID, followingID) {
		return errors.New("未关注该用户")
	}

	return s.postRepo.Unfollow(followerID, followingID)
}

func (s *PostService) GetFollowers(userID uint, page, pageSize int) ([]model.User, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}
	return s.postRepo.GetFollowers(userID, page, pageSize)
}

func (s *PostService) GetFollowing(userID uint, page, pageSize int) ([]model.User, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}
	return s.postRepo.GetFollowing(userID, page, pageSize)
}

func (s *PostService) GetMessageList(userID uint, page, pageSize int) ([]model.Message, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}
	return s.postRepo.GetMessageList(userID, page, pageSize)
}

func (s *PostService) GetUnreadMessageCount(userID uint) (int64, error) {
	return s.postRepo.GetUnreadMessageCount(userID)
}

func (s *PostService) MarkMessageAsRead(userID uint, messageID uint) error {
	return s.postRepo.MarkMessageAsRead(messageID, userID)
}

func (s *PostService) LikePost(userID uint, postID uint) (bool, error) {
	post, err := s.postRepo.GetPostByID(postID)
	if err != nil || post.Status != 1 {
		return false, errors.New("帖子不存在或已删除")
	}

	isLiked := s.postRepo.IsLiked(postID, userID)

	if isLiked {
		err = s.postRepo.UnlikePost(postID, userID)
		if err != nil {
			return false, err
		}
		s.postRepo.DecrementLikeCount(postID)
		return false, nil
	} else {
		err = s.postRepo.LikePost(postID, userID)
		if err != nil {
			return false, err
		}
		s.postRepo.IncrementLikeCount(postID)

		if post.UserID != userID {
			message := &model.Message{
				UserID:    post.UserID,
				Type:      3,
				Title:     "点赞提醒",
				Content:   "你的帖子收到了新点赞",
				RelatedID: postID,
				IsRead:    false,
			}
			s.postRepo.CreateMessage(message)
		}

		return true, nil
	}
}
