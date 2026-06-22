package repository

import (
	"ximi-community/internal/config"
	"ximi-community/internal/model"
)

type UserRepository struct{}

func NewUserRepository() *UserRepository {
	return &UserRepository{}
}

func (r *UserRepository) Create(user *model.User) error {
	return config.DB.Create(user).Error
}

func (r *UserRepository) Update(user *model.User) error {
	return config.DB.Save(user).Error
}

func (r *UserRepository) GetByID(id uint) (*model.User, error) {
	var user model.User
	err := config.DB.First(&user, id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *UserRepository) GetByUsername(username string) (*model.User, error) {
	var user model.User
	err := config.DB.Where("username = ?", username).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *UserRepository) ExistsByUsername(username string) (bool, error) {
	var count int64
	err := config.DB.Model(&model.User{}).Where("username = ?", username).Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func (r *UserRepository) GetUserByID(id uint) (*model.User, error) {
	var user model.User
	err := config.DB.First(&user, id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *UserRepository) GetUserWorks(userID uint, page, pageSize int) ([]model.UserWork, int64, error) {
	var works []model.UserWork
	var total int64

	query := config.DB.Model(&model.UserWork{}).Where("user_id = ? AND status = ?", userID, 1)

	query.Count(&total)

	err := query.Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&works).Error

	return works, total, err
}

func (r *UserRepository) CreateUserWork(work *model.UserWork) error {
	return config.DB.Create(work).Error
}

func (r *UserRepository) DeleteUserWork(id, userID uint) error {
	return config.DB.Where("id = ? AND user_id = ?", id, userID).
		Delete(&model.UserWork{}).Error
}

func (r *UserRepository) GetUserWorkByID(id uint) (*model.UserWork, error) {
	var work model.UserWork
	err := config.DB.First(&work, id).Error
	if err != nil {
		return nil, err
	}
	return &work, nil
}

func (r *UserRepository) GetWatchedShows(userID uint, page, pageSize int) ([]model.WatchedShow, int64, error) {
	var watched []model.WatchedShow
	var total int64

	query := config.DB.Model(&model.WatchedShow{}).Where("user_id = ?", userID)

	query.Count(&total)

	err := query.Preload("Show").
		Preload("Show.Theater").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&watched).Error

	return watched, total, err
}

func (r *UserRepository) AddWatchedShow(watched *model.WatchedShow) error {
	return config.DB.Create(watched).Error
}

func (r *UserRepository) RemoveWatchedShow(id, userID uint) error {
	return config.DB.Where("id = ? AND user_id = ?", id, userID).
		Delete(&model.WatchedShow{}).Error
}

func (r *UserRepository) GetWatchedByUserAndShow(userID, showID uint) (*model.WatchedShow, error) {
	var watched model.WatchedShow
	err := config.DB.Where("user_id = ? AND show_id = ?", userID, showID).
		First(&watched).Error
	if err != nil {
		return nil, err
	}
	return &watched, nil
}

func (r *UserRepository) GetFollowing(userID uint, page, pageSize int) ([]model.User, int64, error) {
	var users []model.User
	var total int64

	var follows []model.Follow
	followQuery := config.DB.Model(&model.Follow{}).Where("follower_id = ?", userID)
	followQuery.Count(&total)

	err := followQuery.Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&follows).Error
	if err != nil {
		return nil, 0, err
	}

	if len(follows) == 0 {
		return []model.User{}, total, nil
	}

	var followingIDs []uint
	for _, f := range follows {
		followingIDs = append(followingIDs, f.FollowingID)
	}

	err = config.DB.Where("id IN ?", followingIDs).Find(&users).Error
	if err != nil {
		return nil, 0, err
	}

	return users, total, nil
}

func (r *UserRepository) GetFollowers(userID uint, page, pageSize int) ([]model.User, int64, error) {
	var users []model.User
	var total int64

	var follows []model.Follow
	followQuery := config.DB.Model(&model.Follow{}).Where("following_id = ?", userID)
	followQuery.Count(&total)

	err := followQuery.Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&follows).Error
	if err != nil {
		return nil, 0, err
	}

	if len(follows) == 0 {
		return []model.User{}, total, nil
	}

	var followerIDs []uint
	for _, f := range follows {
		followerIDs = append(followerIDs, f.FollowerID)
	}

	err = config.DB.Where("id IN ?", followerIDs).Find(&users).Error
	if err != nil {
		return nil, 0, err
	}

	return users, total, nil
}

func (r *UserRepository) GetUserOrders(userID uint, page, pageSize int) ([]model.Order, int64, error) {
	var orders []model.Order
	var total int64

	query := config.DB.Model(&model.Order{}).Where("user_id = ?", userID)

	query.Count(&total)

	err := query.Preload("Show").
		Preload("Show.Theater").
		Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&orders).Error

	return orders, total, err
}

func (r *UserRepository) GetUserPosts(userID uint, page, pageSize int) ([]model.Post, int64, error) {
	var posts []model.Post
	var total int64

	query := config.DB.Model(&model.Post{}).Where("user_id = ? AND status = ?", userID, 1)

	query.Count(&total)

	err := query.Order("created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&posts).Error

	return posts, total, err
}

func (r *UserRepository) GetDailyStats(page, pageSize int) ([]model.DailyStats, int64, error) {
	var stats []model.DailyStats
	var total int64

	query := config.DB.Model(&model.DailyStats{})

	query.Count(&total)

	err := query.Order("date DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&stats).Error

	return stats, total, err
}

func (r *UserRepository) GetSummaryStats() (map[string]interface{}, error) {
	var totalUsers int64
	var totalPosts int64
	var totalOrders int64
	var totalActivities int64

	config.DB.Model(&model.User{}).Count(&totalUsers)
	config.DB.Model(&model.Post{}).Where("status = ?", 1).Count(&totalPosts)
	config.DB.Model(&model.Order{}).Where("status >= ?", 1).Count(&totalOrders)
	config.DB.Model(&model.Activity{}).Where("status = ?", 1).Count(&totalActivities)

	result := map[string]interface{}{
		"total_users":      totalUsers,
		"total_posts":      totalPosts,
		"total_orders":     totalOrders,
		"total_activities": totalActivities,
	}

	return result, nil
}

func (r *UserRepository) GetFollowCount(userID uint) (followers int64, following int64, err error) {
	config.DB.Model(&model.Follow{}).Where("following_id = ?", userID).Count(&followers)
	config.DB.Model(&model.Follow{}).Where("follower_id = ?", userID).Count(&following)
	return
}

func (r *UserRepository) GetUserPostCount(userID uint) (int64, error) {
	var count int64
	err := config.DB.Model(&model.Post{}).
		Where("user_id = ? AND status = ?", userID, 1).
		Count(&count).Error
	return count, err
}

func (r *UserRepository) GetUserWorkCount(userID uint) (int64, error) {
	var count int64
	err := config.DB.Model(&model.UserWork{}).
		Where("user_id = ? AND status = ?", userID, 1).
		Count(&count).Error
	return count, err
}
