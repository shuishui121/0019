package repository

import (
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"gorm.io/gorm"
)

type PostRepository struct {
	db *gorm.DB
}

func NewPostRepository() *PostRepository {
	return &PostRepository{
		db: config.DB,
	}
}

func (r *PostRepository) GetPostList(page, pageSize int, operaType string, postType int) ([]model.Post, int64, error) {
	var posts []model.Post
	var total int64

	query := r.db.Model(&model.Post{}).Where("status = ?", 1)

	if operaType != "" {
		query = query.Where("opera_type = ?", operaType)
	}
	if postType >= 0 {
		query = query.Where("post_type = ?", postType)
	}

	query.Count(&total)

	err := query.Preload("User").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&posts).Error

	return posts, total, err
}

func (r *PostRepository) GetPostByID(id uint) (*model.Post, error) {
	var post model.Post
	err := r.db.Preload("User").First(&post, id).Error
	if err != nil {
		return nil, err
	}
	return &post, nil
}

func (r *PostRepository) CreatePost(post *model.Post) error {
	return r.db.Create(post).Error
}

func (r *PostRepository) UpdatePost(post *model.Post) error {
	return r.db.Save(post).Error
}

func (r *PostRepository) DeletePost(id uint) error {
	return r.db.Model(&model.Post{}).Where("id = ?", id).Update("status", 0).Error
}

func (r *PostRepository) IncrementViewCount(id uint) error {
	return r.db.Model(&model.Post{}).Where("id = ?", id).UpdateColumn("view_count", gorm.Expr("view_count + ?", 1)).Error
}

func (r *PostRepository) GetCommentList(postID uint, page, pageSize int) ([]model.Comment, int64, error) {
	var comments []model.Comment
	var total int64

	query := r.db.Model(&model.Comment{}).Where("post_id = ? AND status = ?", postID, 1)

	query.Count(&total)

	err := query.Preload("User").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&comments).Error

	return comments, total, err
}

func (r *PostRepository) CreateComment(comment *model.Comment) error {
	return r.db.Create(comment).Error
}

func (r *PostRepository) GetCommentByID(id uint) (*model.Comment, error) {
	var comment model.Comment
	err := r.db.First(&comment, id).Error
	if err != nil {
		return nil, err
	}
	return &comment, nil
}

func (r *PostRepository) DeleteComment(id uint) error {
	return r.db.Model(&model.Comment{}).Where("id = ?", id).Update("status", 0).Error
}

func (r *PostRepository) IncrementCommentCount(postID uint) error {
	return r.db.Model(&model.Post{}).Where("id = ?", postID).UpdateColumn("comment_count", gorm.Expr("comment_count + ?", 1)).Error
}

func (r *PostRepository) DecrementCommentCount(postID uint) error {
	return r.db.Model(&model.Post{}).Where("id = ?", postID).UpdateColumn("comment_count", gorm.Expr("comment_count - ?", 1)).Error
}

func (r *PostRepository) GetTagList() ([]model.Tag, error) {
	var tags []model.Tag
	err := r.db.Where("type = ?", "opera").Order("count DESC").Limit(20).Find(&tags).Error
	return tags, err
}

func (r *PostRepository) GetTagByName(name string) (*model.Tag, error) {
	var tag model.Tag
	err := r.db.Where("name = ?", name).First(&tag).Error
	if err != nil {
		return nil, err
	}
	return &tag, nil
}

func (r *PostRepository) CreateTag(tag *model.Tag) error {
	return r.db.Create(tag).Error
}

func (r *PostRepository) IncrementTagCount(tagID uint) error {
	return r.db.Model(&model.Tag{}).Where("id = ?", tagID).UpdateColumn("count", gorm.Expr("count + ?", 1)).Error
}

func (r *PostRepository) CreatePostTag(postTag *model.PostTag) error {
	return r.db.Create(postTag).Error
}

func (r *PostRepository) Follow(followerID, followingID uint) error {
	follow := &model.Follow{
		FollowerID:  followerID,
		FollowingID: followingID,
	}
	return r.db.Create(follow).Error
}

func (r *PostRepository) Unfollow(followerID, followingID uint) error {
	return r.db.Where("follower_id = ? AND following_id = ?", followerID, followingID).Delete(&model.Follow{}).Error
}

func (r *PostRepository) IsFollowing(followerID, followingID uint) bool {
	var count int64
	r.db.Model(&model.Follow{}).Where("follower_id = ? AND following_id = ?", followerID, followingID).Count(&count)
	return count > 0
}

func (r *PostRepository) GetFollowers(userID uint, page, pageSize int) ([]model.User, int64, error) {
	var users []model.User
	var total int64

	subQuery := r.db.Model(&model.Follow{}).
		Select("follower_id").
		Where("following_id = ?", userID)

	r.db.Model(&model.User{}).Where("id IN (?)", subQuery).Count(&total)

	err := r.db.Where("id IN (?)", subQuery).
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&users).Error

	return users, total, err
}

func (r *PostRepository) GetFollowing(userID uint, page, pageSize int) ([]model.User, int64, error) {
	var users []model.User
	var total int64

	subQuery := r.db.Model(&model.Follow{}).
		Select("following_id").
		Where("follower_id = ?", userID)

	r.db.Model(&model.User{}).Where("id IN (?)", subQuery).Count(&total)

	err := r.db.Where("id IN (?)", subQuery).
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&users).Error

	return users, total, err
}

func (r *PostRepository) GetFollowerIDs(userID uint) ([]uint, error) {
	var follows []model.Follow
	err := r.db.Where("following_id = ?", userID).Find(&follows).Error
	if err != nil {
		return nil, err
	}

	ids := make([]uint, len(follows))
	for i, f := range follows {
		ids[i] = f.FollowerID
	}
	return ids, nil
}

func (r *PostRepository) GetMessageList(userID uint, page, pageSize int) ([]model.Message, int64, error) {
	var messages []model.Message
	var total int64

	query := r.db.Model(&model.Message{}).Where("user_id = ?", userID)

	query.Count(&total)

	err := query.Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&messages).Error

	return messages, total, err
}

func (r *PostRepository) GetUnreadMessageCount(userID uint) (int64, error) {
	var count int64
	err := r.db.Model(&model.Message{}).Where("user_id = ? AND is_read = ?", userID, false).Count(&count).Error
	return count, err
}

func (r *PostRepository) MarkMessageAsRead(id uint, userID uint) error {
	return r.db.Model(&model.Message{}).Where("id = ? AND user_id = ?", id, userID).Update("is_read", true).Error
}

func (r *PostRepository) CreateMessage(message *model.Message) error {
	return r.db.Create(message).Error
}

func (r *PostRepository) BatchCreateMessages(messages []model.Message) error {
	if len(messages) == 0 {
		return nil
	}
	return r.db.Create(&messages).Error
}

func (r *PostRepository) LikePost(postID, userID uint) error {
	return r.db.Exec("INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)", postID, userID).Error
}

func (r *PostRepository) UnlikePost(postID, userID uint) error {
	return r.db.Exec("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?", postID, userID).Error
}

func (r *PostRepository) IsLiked(postID, userID uint) bool {
	var count int64
	r.db.Raw("SELECT COUNT(*) FROM post_likes WHERE post_id = ? AND user_id = ?", postID, userID).Scan(&count)
	return count > 0
}

func (r *PostRepository) IncrementLikeCount(postID uint) error {
	return r.db.Model(&model.Post{}).Where("id = ?", postID).UpdateColumn("like_count", gorm.Expr("like_count + ?", 1)).Error
}

func (r *PostRepository) DecrementLikeCount(postID uint) error {
	return r.db.Model(&model.Post{}).Where("id = ?", postID).UpdateColumn("like_count", gorm.Expr("like_count - ?", 1)).Error
}

func (r *PostRepository) GetUserByID(id uint) (*model.User, error) {
	var user model.User
	err := r.db.First(&user, id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}
