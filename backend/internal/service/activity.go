package service

import (
	"errors"
	"time"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"
	"ximi-community/pkg/sensitive"
)

type ActivityService struct {
	activityRepo *repository.ActivityRepository
}

func NewActivityService() *ActivityService {
	return &ActivityService{
		activityRepo: repository.NewActivityRepository(),
	}
}

func (s *ActivityService) GetActivityList(page, pageSize int, startTime, endTime *time.Time, keyword string) ([]model.Activity, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.activityRepo.GetList(page, pageSize, startTime, endTime, keyword)
}

func (s *ActivityService) GetActivityDetail(id uint) (*model.Activity, error) {
	return s.activityRepo.GetByID(id)
}

func (s *ActivityService) CreateActivity(userID uint, title, description string, theaterID, showID uint, activityTime time.Time, meetPlace string, maxPeople int) (*model.Activity, error) {
	if title == "" {
		return nil, errors.New("活动标题不能为空")
	}
	if activityTime.IsZero() {
		return nil, errors.New("活动时间不能为空")
	}
	if maxPeople <= 0 {
		maxPeople = 20
	}

	if sensitive.ContainsSensitive(title) || sensitive.ContainsSensitive(description) {
		return nil, errors.New("内容包含敏感词，请修改后重试")
	}

	filteredTitle := sensitive.FilterText(title)
	filteredDesc := sensitive.FilterText(description)

	activity := &model.Activity{
		UserID:        userID,
		Title:         filteredTitle,
		Description:   filteredDesc,
		TheaterID:     theaterID,
		ShowID:        showID,
		ActivityTime:  activityTime,
		MeetPlace:     meetPlace,
		MaxPeople:     maxPeople,
		CurrentPeople: 0,
		Status:        1,
	}

	err := s.activityRepo.Create(activity)
	if err != nil {
		return nil, err
	}

	return activity, nil
}

func (s *ActivityService) UpdateActivity(userID, activityID uint, title, description string, theaterID, showID uint, activityTime time.Time, meetPlace string, maxPeople int) (*model.Activity, error) {
	activity, err := s.activityRepo.GetByID(activityID)
	if err != nil {
		return nil, errors.New("活动不存在")
	}

	if activity.UserID != userID {
		return nil, errors.New("无权限编辑此活动")
	}

	if title != "" {
		if sensitive.ContainsSensitive(title) {
			return nil, errors.New("标题包含敏感词，请修改后重试")
		}
		activity.Title = sensitive.FilterText(title)
	}
	if description != "" {
		if sensitive.ContainsSensitive(description) {
			return nil, errors.New("描述包含敏感词，请修改后重试")
		}
		activity.Description = sensitive.FilterText(description)
	}
	if theaterID > 0 {
		activity.TheaterID = theaterID
	}
	if showID > 0 {
		activity.ShowID = showID
	}
	if !activityTime.IsZero() {
		activity.ActivityTime = activityTime
	}
	if meetPlace != "" {
		activity.MeetPlace = meetPlace
	}
	if maxPeople > 0 {
		if maxPeople < activity.CurrentPeople {
			return nil, errors.New("最大人数不能小于当前报名人数")
		}
		activity.MaxPeople = maxPeople
	}

	err = s.activityRepo.Update(activity)
	if err != nil {
		return nil, err
	}

	return activity, nil
}

func (s *ActivityService) DeleteActivity(userID, activityID uint) error {
	activity, err := s.activityRepo.GetByID(activityID)
	if err != nil {
		return errors.New("活动不存在")
	}

	if activity.UserID != userID {
		return errors.New("无权限删除此活动")
	}

	return s.activityRepo.Delete(activityID)
}

func (s *ActivityService) JoinActivity(userID, activityID uint, remark string) error {
	activity, err := s.activityRepo.GetByID(activityID)
	if err != nil {
		return errors.New("活动不存在")
	}

	if activity.Status != 1 {
		return errors.New("活动已关闭")
	}

	if activity.UserID == userID {
		return errors.New("不能报名自己发起的活动")
	}

	if activity.CurrentPeople >= activity.MaxPeople {
		return errors.New("活动人数已满")
	}

	existing, _ := s.activityRepo.GetParticipant(activityID, userID)
	if existing != nil && existing.Status == 1 {
		return errors.New("您已报名此活动")
	}

	if existing != nil {
		existing.Status = 1
		existing.Remark = remark
	} else {
		participant := &model.ActivityParticipant{
			ActivityID: activityID,
			UserID:     userID,
			Status:     1,
			Remark:     remark,
		}
		err = s.activityRepo.AddParticipant(participant)
	}

	if err != nil {
		return err
	}

	return s.activityRepo.UpdateCurrentPeople(activityID, 1)
}

func (s *ActivityService) QuitActivity(userID, activityID uint) error {
	activity, err := s.activityRepo.GetByID(activityID)
	if err != nil {
		return errors.New("活动不存在")
	}

	participant, err := s.activityRepo.GetParticipant(activityID, userID)
	if err != nil || participant == nil || participant.Status != 1 {
		return errors.New("您未报名此活动")
	}

	err = s.activityRepo.RemoveParticipant(activityID, userID)
	if err != nil {
		return err
	}

	return s.activityRepo.UpdateCurrentPeople(activityID, -1)
}

func (s *ActivityService) GetParticipants(activityID, userID uint) ([]model.ActivityParticipant, int64, bool, error) {
	activity, err := s.activityRepo.GetByID(activityID)
	if err != nil {
		return nil, 0, false, errors.New("活动不存在")
	}

	isOrganizer := activity.UserID == userID

	participants, total, err := s.activityRepo.GetParticipants(activityID, isOrganizer)
	if err != nil {
		return nil, 0, false, err
	}

	return participants, total, isOrganizer, nil
}
