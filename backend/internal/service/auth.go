package service

import (
	"errors"
	"ximi-community/internal/middleware"
	"ximi-community/internal/model"
	"ximi-community/internal/repository"
	"ximi-community/pkg/sensitive"

	"golang.org/x/crypto/bcrypt"
)

type AuthService struct {
	userRepo *repository.UserRepository
}

func NewAuthService() *AuthService {
	return &AuthService{
		userRepo: repository.NewUserRepository(),
	}
}

type RegisterRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
	Nickname string `json:"nickname"`
}

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type UpdateProfileRequest struct {
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Phone    string `json:"phone"`
	Email    string `json:"email"`
	Bio      string `json:"bio"`
}

type LoginResponse struct {
	Token string      `json:"token"`
	User  *model.User `json:"user"`
}

func (s *AuthService) Register(req *RegisterRequest) (*model.User, error) {
	if len(req.Username) < 3 || len(req.Username) > 20 {
		return nil, errors.New("用户名长度需在3-20字符之间")
	}

	if len(req.Password) < 6 || len(req.Password) > 20 {
		return nil, errors.New("密码长度需在6-20字符之间")
	}

	if sensitive.ContainsSensitive(req.Username) {
		return nil, errors.New("用户名包含敏感词")
	}

	if req.Nickname != "" && sensitive.ContainsSensitive(req.Nickname) {
		return nil, errors.New("昵称包含敏感词")
	}

	exists, err := s.userRepo.ExistsByUsername(req.Username)
	if err != nil {
		return nil, errors.New("系统错误")
	}
	if exists {
		return nil, errors.New("用户名已存在")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, errors.New("系统错误")
	}

	nickname := req.Nickname
	if nickname == "" {
		nickname = req.Username
	}

	user := &model.User{
		Username: req.Username,
		Password: string(hashedPassword),
		Nickname: nickname,
		Status:   1,
	}

	err = s.userRepo.Create(user)
	if err != nil {
		return nil, errors.New("注册失败")
	}

	return user, nil
}

func (s *AuthService) Login(req *LoginRequest) (*LoginResponse, error) {
	user, err := s.userRepo.GetByUsername(req.Username)
	if err != nil {
		return nil, errors.New("用户名或密码错误")
	}

	if user.Status != 1 {
		return nil, errors.New("账号已被禁用")
	}

	err = bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password))
	if err != nil {
		return nil, errors.New("用户名或密码错误")
	}

	token, err := middleware.GenerateToken(user.ID, user.Username)
	if err != nil {
		return nil, errors.New("生成token失败")
	}

	return &LoginResponse{
		Token: token,
		User:  user,
	}, nil
}

func (s *AuthService) GetProfile(userID uint) (*model.User, error) {
	user, err := s.userRepo.GetByID(userID)
	if err != nil {
		return nil, errors.New("用户不存在")
	}
	return user, nil
}

func (s *AuthService) UpdateProfile(userID uint, req *UpdateProfileRequest) (*model.User, error) {
	user, err := s.userRepo.GetByID(userID)
	if err != nil {
		return nil, errors.New("用户不存在")
	}

	if req.Nickname != "" {
		if sensitive.ContainsSensitive(req.Nickname) {
			return nil, errors.New("昵称包含敏感词")
		}
		user.Nickname = req.Nickname
	}

	if req.Avatar != "" {
		user.Avatar = req.Avatar
	}

	if req.Phone != "" {
		user.Phone = req.Phone
	}

	if req.Email != "" {
		user.Email = req.Email
	}

	if req.Bio != "" {
		if sensitive.ContainsSensitive(req.Bio) {
			return nil, errors.New("个人简介包含敏感词")
		}
		user.Bio = req.Bio
	}

	err = s.userRepo.Update(user)
	if err != nil {
		return nil, errors.New("更新失败")
	}

	return user, nil
}
