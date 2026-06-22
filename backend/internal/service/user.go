package service

import (
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"os"
	"path/filepath"
	"strings"
	"time"
	"ximi-community/internal/config"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"
	"ximi-community/pkg/sensitive"

	"github.com/google/uuid"
)

type UserService struct {
	userRepo *repository.UserRepository
}

func NewUserService() *UserService {
	return &UserService{
		userRepo: repository.NewUserRepository(),
	}
}

func (s *UserService) GetUserWorks(userID uint, page, pageSize int) ([]model.UserWork, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetUserWorks(userID, page, pageSize)
}

func (s *UserService) CreateUserWork(userID uint, title, description, operaType, audioURL string, duration int) (*model.UserWork, error) {
	if title == "" {
		return nil, errors.New("作品标题不能为空")
	}
	if audioURL == "" {
		return nil, errors.New("请上传音频文件")
	}

	if sensitive.ContainsSensitive(title) || sensitive.ContainsSensitive(description) {
		return nil, errors.New("内容包含敏感词，请修改后重试")
	}

	work := &model.UserWork{
		UserID:      userID,
		Title:       sensitive.FilterText(title),
		Description: sensitive.FilterText(description),
		OperaType:   operaType,
		AudioURL:    audioURL,
		Duration:    duration,
		PlayCount:   0,
		LikeCount:   0,
		Status:      1,
	}

	err := s.userRepo.CreateUserWork(work)
	if err != nil {
		return nil, err
	}

	return work, nil
}

func (s *UserService) DeleteUserWork(userID, workID uint) error {
	work, err := s.userRepo.GetUserWorkByID(workID)
	if err != nil {
		return errors.New("作品不存在")
	}
	if work.UserID != userID {
		return errors.New("无权限删除此作品")
	}
	return s.userRepo.DeleteUserWork(workID, userID)
}

func (s *UserService) GetWatchedShows(userID uint, page, pageSize int) ([]model.WatchedShow, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetWatchedShows(userID, page, pageSize)
}

func (s *UserService) AddWatchedShow(userID, showID uint, rating int, comment string) (*model.WatchedShow, error) {
	if showID == 0 {
		return nil, errors.New("演出ID不能为空")
	}

	existing, _ := s.userRepo.GetWatchedByUserAndShow(userID, showID)
	if existing != nil {
		return nil, errors.New("已标记过此演出")
	}

	if sensitive.ContainsSensitive(comment) {
		return nil, errors.New("评论包含敏感词，请修改后重试")
	}

	watched := &model.WatchedShow{
		UserID:  userID,
		ShowID:  showID,
		Rating:  rating,
		Comment: sensitive.FilterText(comment),
	}

	err := s.userRepo.AddWatchedShow(watched)
	if err != nil {
		return nil, err
	}

	return watched, nil
}

func (s *UserService) RemoveWatchedShow(userID, id uint) error {
	return s.userRepo.RemoveWatchedShow(id, userID)
}

func (s *UserService) GetFollowing(userID uint, page, pageSize int) ([]model.User, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetFollowing(userID, page, pageSize)
}

func (s *UserService) GetFollowers(userID uint, page, pageSize int) ([]model.User, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetFollowers(userID, page, pageSize)
}

func (s *UserService) GetUserOrders(userID uint, page, pageSize int) ([]model.Order, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetUserOrders(userID, page, pageSize)
}

func (s *UserService) GetUserProfile(id uint) (map[string]interface{}, error) {
	user, err := s.userRepo.GetUserByID(id)
	if err != nil {
		return nil, errors.New("用户不存在")
	}

	followers, following, _ := s.userRepo.GetFollowCount(id)
	postCount, _ := s.userRepo.GetUserPostCount(id)
	workCount, _ := s.userRepo.GetUserWorkCount(id)

	result := map[string]interface{}{
		"id":            user.ID,
		"username":      user.Username,
		"nickname":      user.Nickname,
		"avatar":        user.Avatar,
		"bio":           user.Bio,
		"followers":     followers,
		"following":     following,
		"post_count":    postCount,
		"work_count":    workCount,
		"created_at":    user.CreatedAt,
	}

	return result, nil
}

func (s *UserService) GetUserPosts(userID uint, page, pageSize int) ([]model.Post, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetUserPosts(userID, page, pageSize)
}

func (s *UserService) UploadFile(userID uint, file *multipart.FileHeader, fileType string) (string, error) {
	if file == nil {
		return "", errors.New("请选择要上传的文件")
	}

	uploadDir := config.AppConfigInstance.App.UploadDir
	maxSize := config.AppConfigInstance.App.MaxUploadSize

	if file.Size > maxSize {
		return "", fmt.Errorf("文件大小不能超过 %d MB", maxSize/(1024*1024))
	}

	ext := filepath.Ext(file.Filename)
	ext = strings.ToLower(ext)

	allowedImageExts := map[string]bool{
		".jpg": true, ".jpeg": true, ".png": true, ".gif": true, ".webp": true, ".bmp": true,
	}
	allowedAudioExts := map[string]bool{
		".mp3": true, ".wav": true, ".m4a": true, ".aac": true, ".flac": true, ".ogg": true,
	}

	var allowedExts map[string]bool
	var subDir string

	switch fileType {
	case "image":
		allowedExts = allowedImageExts
		subDir = "images"
	case "audio":
		allowedExts = allowedAudioExts
		subDir = "audios"
	default:
		allowedExts = make(map[string]bool)
		for k, v := range allowedImageExts {
			allowedExts[k] = v
		}
		for k, v := range allowedAudioExts {
			allowedExts[k] = v
		}
		subDir = "others"
	}

	if !allowedExts[ext] {
		return "", errors.New("不支持的文件格式")
	}

	fullDir := filepath.Join(uploadDir, subDir, time.Now().Format("2006/01/02"))
	err := os.MkdirAll(fullDir, 0755)
	if err != nil {
		return "", errors.New("创建上传目录失败")
	}

	fileName := fmt.Sprintf("%s%s", uuid.New().String(), ext)
	filePath := filepath.Join(fullDir, fileName)

	src, err := file.Open()
	if err != nil {
		return "", errors.New("打开文件失败")
	}
	defer src.Close()

	dst, err := os.Create(filePath)
	if err != nil {
		return "", errors.New("创建文件失败")
	}
	defer dst.Close()

	_, err = io.Copy(dst, src)
	if err != nil {
		return "", errors.New("保存文件失败")
	}

	fileURL := fmt.Sprintf("/uploads/%s/%s/%s", subDir, time.Now().Format("2006/01/02"), fileName)
	return fileURL, nil
}

func (s *UserService) GetDailyStats(page, pageSize int) ([]model.DailyStats, int64, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 10
	}
	return s.userRepo.GetDailyStats(page, pageSize)
}

func (s *UserService) GetSummaryStats() (map[string]interface{}, error) {
	return s.userRepo.GetSummaryStats()
}
