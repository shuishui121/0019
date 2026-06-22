package main

import (
	"log"
	"ximi-community/internal/config"
	"ximi-community/internal/handler"
	"ximi-community/internal/middleware"
	"ximi-community/internal/service"
	"ximi-community/pkg/sensitive"

	"github.com/gin-gonic/gin"
)

func main() {
	config.LoadConfig()
	config.InitDB()
	config.InitRedis()
	sensitive.InitSensitiveFilter()

	ticketService := service.NewTicketService()
	ticketService.InitData()

	nftService := service.NewNFTService()
	_ = nftService.InitExchangeItems()

	r := gin.Default()

	r.Use(middleware.CORS())
	r.Use(middleware.ActiveUserStats())

	api := r.Group("/api")

	authHandler := handler.NewAuthHandler()
	authHandler.RegisterRoutes(api)

	ticketHandler := handler.NewTicketHandler()
	ticketHandler.RegisterRoutes(api)

	postHandler := handler.NewPostHandler()
	postHandler.RegisterRoutes(api)

	activityHandler := handler.NewActivityHandler()
	activityHandler.RegisterRoutes(api)

	userHandler := handler.NewUserHandler()
	userHandler.RegisterRoutes(api)

	rewardHandler := handler.NewRewardHandler()
	rewardHandler.RegisterRoutes(api)

	nftHandler := handler.NewNFTHandler()
	nftHandler.RegisterRoutes(api)

	r.Static("/uploads", "./uploads")

	log.Printf("Server starting on port %s", config.AppConfigInstance.Server.Port)
	if err := r.Run(":" + config.AppConfigInstance.Server.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
