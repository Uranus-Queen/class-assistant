package main

import (
	"class-assistant/config"
	"class-assistant/database"
	"class-assistant/handlers"
	"class-assistant/middleware"
	"os"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()

	db, err := database.Init(cfg.DBPath)
	if err != nil {
		panic("数据库初始化失败: " + err.Error())
	}

	if err := os.MkdirAll(cfg.UploadDir, 0755); err != nil {
		panic("创建上传目录失败: " + err.Error())
	}

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	r.Static("/data/uploads", cfg.UploadDir)

	userHandler := &handlers.UserHandler{
		DB: db,
		GenerateToken: func(userID uint) (string, error) {
			return middleware.GenerateToken(cfg, userID)
		},
	}
	classHandler := &handlers.ClassHandler{DB: db}
	homeworkHandler := &handlers.HomeworkHandler{DB: db, UploadDir: cfg.UploadDir}
	resourceHandler := &handlers.ResourceHandler{DB: db, UploadDir: cfg.UploadDir}
	voteHandler := &handlers.VoteHandler{DB: db}
	notificationHandler := &handlers.NotificationHandler{DB: db}

	auth := middleware.AuthMiddleware(cfg)

	api := r.Group("/api")
	{
		api.POST("/user/login", userHandler.Login)

		authGroup := api.Group("")
		authGroup.Use(auth)
		{
			authGroup.GET("/user/info", userHandler.GetInfo)
			authGroup.POST("/class/create", classHandler.Create)
			authGroup.POST("/class/join", classHandler.Join)
			authGroup.GET("/class/:id", classHandler.GetClassInfo)
			authGroup.GET("/class/:id/members", classHandler.ListMembers)
			authGroup.GET("/user/classes", classHandler.ListMyClasses)

			authGroup.POST("/class/:id/homework", homeworkHandler.Create)
			authGroup.GET("/class/:id/homework", homeworkHandler.List)
			authGroup.POST("/homework/:id/submit", homeworkHandler.Submit)
			authGroup.GET("/homework/:id/submissions", homeworkHandler.ListSubmissions)
			authGroup.GET("/homework/:id/my-submission", homeworkHandler.MySubmission)

			authGroup.POST("/class/:id/resource/folder", resourceHandler.CreateFolder)
			authGroup.GET("/class/:id/resource/folders", resourceHandler.ListFolders)
			authGroup.POST("/class/:id/resource/upload", resourceHandler.UploadFile)
			authGroup.GET("/class/:id/resource/files/:folderId", resourceHandler.ListFiles)
			authGroup.GET("/resource/file/:id/download", resourceHandler.Download)

			authGroup.POST("/class/:id/vote", voteHandler.Create)
			authGroup.GET("/class/:id/votes", voteHandler.List)
			authGroup.GET("/vote/:id", voteHandler.GetDetail)
			authGroup.POST("/vote/:id/vote", voteHandler.CastVote)
			authGroup.GET("/vote/:id/results", voteHandler.Results)

			authGroup.POST("/class/:id/notification", notificationHandler.Create)
			authGroup.GET("/class/:id/notifications", notificationHandler.List)
			authGroup.POST("/notification/:id/read", notificationHandler.MarkRead)
		}
	}

	r.Run(":" + cfg.Port)
}
