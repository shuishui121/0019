package middleware

import (
	"context"
	"fmt"
	"strconv"
	"time"
	"ximi-community/internal/config"
	"ximi-community/internal/model"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func ActiveUserStats() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		userID := GetUserID(c)
		if userID == 0 {
			return
		}

		today := time.Now().Format("2006-01-02")
		redisKey := fmt.Sprintf("active_users:%s", today)

		ctx := context.Background()
		userIDStr := strconv.FormatUint(uint64(userID), 10)

		added, err := config.RedisClient.SAdd(ctx, redisKey, userIDStr).Result()
		if err != nil {
			return
		}

		if added > 0 {
			config.RedisClient.Expire(ctx, redisKey, 7*24*time.Hour)
			updateDailyStats(today)
		}
	}
}

func updateDailyStats(date string) {
	var stats model.DailyStats
	err := config.DB.Where("date = ?", date).First(&stats).Error

	if err == gorm.ErrRecordNotFound {
		stats = model.DailyStats{
			Date:        date,
			ActiveUsers: 1,
		}
		config.DB.Create(&stats)
		return
	}

	if err != nil {
		return
	}

	stats.ActiveUsers++
	config.DB.Save(&stats)
}

func GetActiveUserCount(date string) (int, error) {
	ctx := context.Background()
	redisKey := fmt.Sprintf("active_users:%s", date)

	count, err := config.RedisClient.SCard(ctx, redisKey).Result()
	if err != nil {
		return 0, err
	}

	return int(count), nil
}
