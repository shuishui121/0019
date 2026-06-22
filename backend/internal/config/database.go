package config

import (
	"fmt"
	"log"
	"ximi-community/internal/model"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

var DB *gorm.DB

func InitDB() {
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		AppConfigInstance.Database.User,
		AppConfigInstance.Database.Password,
		AppConfigInstance.Database.Host,
		AppConfigInstance.Database.Port,
		AppConfigInstance.Database.DBName,
	)

	var err error
	DB, err = gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	log.Println("Database connected successfully")

	err = DB.AutoMigrate(
		&model.User{},
		&model.Theater{},
		&model.Show{},
		&model.Seat{},
		&model.Order{},
		&model.Post{},
		&model.Comment{},
		&model.Tag{},
		&model.PostTag{},
		&model.Follow{},
		&model.Message{},
		&model.Activity{},
		&model.ActivityParticipant{},
		&model.UserWork{},
		&model.WatchedShow{},
		&model.PostLike{},
		&model.DailyStats{},
		&model.UserWallet{},
		&model.RewardOrder{},
		&model.NFTCollection{},
		&model.NFTItem{},
		&model.NFTTransfer{},
		&model.WalletTransaction{},
		&model.CommunityFund{},
		&model.FundRecord{},
		&model.ExchangeItem{},
		&model.ExchangeOrder{},
	)
	if err != nil {
		log.Fatalf("Failed to migrate database: %v", err)
	}

	log.Println("Database migration completed")
}
