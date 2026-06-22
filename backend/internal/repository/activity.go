package repository

import (
	"time"
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"gorm.io/gorm"
)

type ActivityRepository struct{}

func NewActivityRepository() *ActivityRepository {
	return &ActivityRepository{}
}

func (r *ActivityRepository) GetList(page, pageSize int, startTime, endTime *time.Time, keyword string) ([]model.Activity, int64, error) {
	var activities []model.Activity
	var total int64

	query := config.DB.Model(&model.Activity{}).Where("status = ?", 1)

	if startTime != nil {
		query = query.Where("activity_time >= ?", *startTime)
	}
	if endTime != nil {
		query = query.Where("activity_time <= ?", *endTime)
	}
	if keyword != "" {
		query = query.Where("title LIKE ?", "%"+keyword+"%")
	}

	query.Count(&total)

	err := query.Preload("User").
		Preload("Theater").
		Order("activity_time ASC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&activities).Error

	return activities, total, err
}

func (r *ActivityRepository) GetByID(id uint) (*model.Activity, error) {
	var activity model.Activity
	err := config.DB.Preload("User").
		Preload("Theater").
		First(&activity, id).Error
	if err != nil {
		return nil, err
	}
	return &activity, nil
}

func (r *ActivityRepository) Create(activity *model.Activity) error {
	return config.DB.Create(activity).Error
}

func (r *ActivityRepository) Update(activity *model.Activity) error {
	return config.DB.Save(activity).Error
}

func (r *ActivityRepository) Delete(id uint) error {
	return config.DB.Model(&model.Activity{}).
		Where("id = ?", id).
		Update("status", 0).Error
}

func (r *ActivityRepository) UpdateCurrentPeople(activityID uint, delta int) error {
	return config.DB.Model(&model.Activity{}).
		Where("id = ?", activityID).
		UpdateColumn("current_people", gorm.Expr("current_people + ?", delta)).Error
}

func (r *ActivityRepository) GetParticipant(activityID, userID uint) (*model.ActivityParticipant, error) {
	var participant model.ActivityParticipant
	err := config.DB.Where("activity_id = ? AND user_id = ?", activityID, userID).
		First(&participant).Error
	if err != nil {
		return nil, err
	}
	return &participant, nil
}

func (r *ActivityRepository) AddParticipant(participant *model.ActivityParticipant) error {
	return config.DB.Create(participant).Error
}

func (r *ActivityRepository) RemoveParticipant(activityID, userID uint) error {
	return config.DB.Where("activity_id = ? AND user_id = ?", activityID, userID).
		Delete(&model.ActivityParticipant{}).Error
}

func (r *ActivityRepository) GetParticipants(activityID uint, isOrganizer bool) ([]model.ActivityParticipant, int64, error) {
	var participants []model.ActivityParticipant
	var total int64

	query := config.DB.Model(&model.ActivityParticipant{}).
		Where("activity_id = ? AND status = ?", activityID, 1)

	query.Count(&total)

	dbQuery := query.Preload("User")
	if !isOrganizer {
		dbQuery = dbQuery.Select("id, activity_id, user_id, status, created_at")
	}

	err := dbQuery.Order("created_at ASC").Find(&participants).Error

	return participants, total, err
}
