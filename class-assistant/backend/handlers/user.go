package handlers

import (
	"net/http"

	"class-assistant/middleware"
	"class-assistant/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type UserHandler struct {
	DB         *gorm.DB
	JWTSecret  string
	GenerateToken func(userID uint) (string, error)
}

type loginReq struct {
	OpenID   string `json:"openid" binding:"required"`
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
}

func (h *UserHandler) Login(c *gin.Context) {
	var req loginReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	var user models.User
	result := h.DB.Where("open_id = ?", req.OpenID).First(&user)
	if result.Error != nil {
		user = models.User{
			OpenID:   req.OpenID,
			Nickname: req.Nickname,
			Avatar:   req.Avatar,
			Role:     "student",
		}
		if err := h.DB.Create(&user).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建用户失败"})
			return
		}
	} else {
		if req.Nickname != "" {
			user.Nickname = req.Nickname
		}
		if req.Avatar != "" {
			user.Avatar = req.Avatar
		}
		h.DB.Save(&user)
	}

	token, err := h.GenerateToken(user.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "生成token失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": gin.H{
			"token": token,
			"user":  user,
		},
	})
}

func (h *UserHandler) GetInfo(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var user models.User
	if err := h.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "用户不存在"})
		return
	}

	type classInfo struct {
		ID     uint   `json:"id"`
		Name   string `json:"name"`
		Role   string `json:"role"`
		School string `json:"school"`
	}
	var classes []classInfo
	h.DB.Table("class_members").
		Select("classes.id, classes.name, class_members.role, classes.school").
		Joins("JOIN classes ON classes.id = class_members.class_id").
		Where("class_members.user_id = ?", userID).
		Scan(&classes)
	if classes == nil {
		classes = []classInfo{}
	}

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": gin.H{
			"user":    user,
			"classes": classes,
		},
	})
}
