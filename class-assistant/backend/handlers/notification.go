package handlers

import (
	"net/http"

	"class-assistant/middleware"
	"class-assistant/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type NotificationHandler struct {
	DB *gorm.DB
}

type createNotificationReq struct {
	Title   string `json:"title" binding:"required"`
	Content string `json:"content"`
}

func (h *NotificationHandler) Create(c *gin.Context) {
	userID := middleware.GetUserID(c)
	classID := c.Param("id")

	if !isLeader(h.DB, userID, classID) {
		c.JSON(http.StatusForbidden, gin.H{"code": 403, "msg": "无权限"})
		return
	}

	var req createNotificationReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	notification := models.Notification{
		ClassID:   parseUint(classID),
		Title:     req.Title,
		Content:   req.Content,
		CreatedBy: userID,
	}

	if err := h.DB.Create(&notification).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建通知失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": notification})
}

func (h *NotificationHandler) List(c *gin.Context) {
	userID := middleware.GetUserID(c)
	classID := c.Param("id")

	var notifications []models.Notification
	h.DB.Where("class_id = ?", classID).Order("created_at DESC").Find(&notifications)

	type notificationWithStatus struct {
		models.Notification
		IsRead bool `json:"is_read"`
	}

	result := make([]notificationWithStatus, len(notifications))
	for i, n := range notifications {
		result[i].Notification = n
		var count int64
		h.DB.Model(&models.NotificationRead{}).Where("notification_id = ? AND user_id = ?", n.ID, userID).Count(&count)
		result[i].IsRead = count > 0
	}

	if result == nil {
		result = []notificationWithStatus{}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": result})
}

func (h *NotificationHandler) MarkRead(c *gin.Context) {
	userID := middleware.GetUserID(c)
	notificationID := c.Param("id")

	var existing models.NotificationRead
	if h.DB.Where("notification_id = ? AND user_id = ?", notificationID, userID).First(&existing).Error == nil {
		c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success"})
		return
	}

	read := models.NotificationRead{
		NotificationID: parseUint(notificationID),
		UserID:         userID,
	}
	h.DB.Create(&read)

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success"})
}
