package handlers

import (
	"math/rand"
	"net/http"

	"class-assistant/middleware"
	"class-assistant/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ClassHandler struct {
	DB *gorm.DB
}

func generateInviteCode() string {
	const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	b := make([]byte, 6)
	for i := range b {
		b[i] = letters[rand.Intn(len(letters))]
	}
	return string(b)
}

type createClassReq struct {
	Name       string `json:"name" binding:"required"`
	School     string `json:"school"`
	Department string `json:"department"`
	Grade      string `json:"grade"`
}

func (h *ClassHandler) Create(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req createClassReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	var code string
	for {
		code = generateInviteCode()
		var count int64
		h.DB.Model(&models.Class{}).Where("invite_code = ?", code).Count(&count)
		if count == 0 {
			break
		}
	}

	class := models.Class{
		Name:       req.Name,
		School:     req.School,
		Department: req.Department,
		Grade:      req.Grade,
		InviteCode: code,
		OwnerID:    userID,
	}

	if err := h.DB.Create(&class).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建班级失败"})
		return
	}

	member := models.ClassMember{
		UserID:  userID,
		ClassID: class.ID,
		Role:    "owner",
	}
	h.DB.Create(&member)

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": class,
	})
}

type joinClassReq struct {
	InviteCode string `json:"invite_code" binding:"required"`
}

func (h *ClassHandler) Join(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req joinClassReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	var class models.Class
	if err := h.DB.Where("invite_code = ?", req.InviteCode).First(&class).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "邀请码无效"})
		return
	}

	var existing models.ClassMember
	if err := h.DB.Where("user_id = ? AND class_id = ?", userID, class.ID).First(&existing).Error; err == nil {
		c.JSON(http.StatusOK, gin.H{
			"code": 200,
			"msg":  "success",
			"data": class,
		})
		return
	}

	member := models.ClassMember{
		UserID: userID,
		ClassID: class.ID,
		Role:   "member",
	}
	h.DB.Create(&member)

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": class,
	})
}

func (h *ClassHandler) GetClassInfo(c *gin.Context) {
	classID := c.Param("id")

	var class models.Class
	if err := h.DB.First(&class, classID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "班级不存在"})
		return
	}

	var memberCount int64
	h.DB.Model(&models.ClassMember{}).Where("class_id = ?", classID).Count(&memberCount)

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": gin.H{
			"class":        class,
			"member_count": memberCount,
		},
	})
}

func (h *ClassHandler) ListMembers(c *gin.Context) {
	classID := c.Param("id")

	type memberInfo struct {
		ID       uint   `json:"id"`
		UserID   uint   `json:"user_id"`
		Nickname string `json:"nickname"`
		Avatar   string `json:"avatar"`
		Role     string `json:"role"`
		JoinedAt string `json:"joined_at"`
	}

	var members []memberInfo
	h.DB.Table("class_members").
		Select("class_members.id, class_members.user_id, users.nickname, users.avatar, class_members.role, class_members.joined_at").
		Joins("JOIN users ON users.id = class_members.user_id").
		Where("class_members.class_id = ?", classID).
		Scan(&members)
	if members == nil {
		members = []memberInfo{}
	}

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": members,
	})
}

func (h *ClassHandler) ListMyClasses(c *gin.Context) {
	userID := middleware.GetUserID(c)

	type classInfo struct {
		ID         uint   `json:"id"`
		Name       string `json:"name"`
		School     string `json:"school"`
		Role       string `json:"role"`
		MemberCount int64 `json:"member_count"`
	}

	var classes []classInfo
	h.DB.Table("class_members").
		Select("classes.id, classes.name, classes.school, class_members.role").
		Joins("JOIN classes ON classes.id = class_members.class_id").
		Where("class_members.user_id = ?", userID).
		Scan(&classes)

	for i := range classes {
		h.DB.Model(&models.ClassMember{}).Where("class_id = ?", classes[i].ID).Count(&classes[i].MemberCount)
	}
	if classes == nil {
		classes = []classInfo{}
	}

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": classes,
	})
}
