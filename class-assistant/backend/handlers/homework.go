package handlers

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"class-assistant/middleware"
	"class-assistant/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type HomeworkHandler struct {
	DB        *gorm.DB
	UploadDir string
}

type createHomeworkReq struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
	NamingRule  string `json:"naming_rule"`
	AllowedExts string `json:"allowed_exts"`
	Deadline    string `json:"deadline"`
}

func (h *HomeworkHandler) Create(c *gin.Context) {
	userID := middleware.GetUserID(c)
	classID := c.Param("id")

	if !isLeader(h.DB, userID, classID) {
		c.JSON(http.StatusForbidden, gin.H{"code": 403, "msg": "无权限"})
		return
	}

	var req createHomeworkReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	homework := models.Homework{
		ClassID:     parseUint(classID),
		Title:       req.Title,
		Description: req.Description,
		NamingRule:  req.NamingRule,
		AllowedExts: req.AllowedExts,
		CreatedBy:   userID,
	}
	if req.Deadline != "" {
		t, err := time.Parse(time.RFC3339, req.Deadline)
		if err == nil {
			homework.Deadline = t
		}
	}

	if err := h.DB.Create(&homework).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建作业失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": homework})
}

func (h *HomeworkHandler) List(c *gin.Context) {
	classID := c.Param("id")

	var homeworks []models.Homework
	h.DB.Where("class_id = ?", classID).Order("created_at DESC").Find(&homeworks)

	type homeworkWithCount struct {
		models.Homework
		SubmissionCount int64 `json:"submission_count"`
	}

	result := make([]homeworkWithCount, len(homeworks))
	for i, hw := range homeworks {
		result[i].Homework = hw
		h.DB.Model(&models.Submission{}).Where("homework_id = ?", hw.ID).Count(&result[i].SubmissionCount)
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": result})
}

func (h *HomeworkHandler) Submit(c *gin.Context) {
	userID := middleware.GetUserID(c)
	homeworkID := parseUint(c.Param("id"))

	var homework models.Homework
	if err := h.DB.First(&homework, homeworkID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "作业不存在"})
		return
	}

	if !homework.Deadline.IsZero() && time.Now().After(homework.Deadline) {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "已超过截止时间"})
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "请上传文件"})
		return
	}

	if homework.NamingRule != "" {
		nameWithoutExt := strings.TrimSuffix(file.Filename, filepath.Ext(file.Filename))
		matched, _ := regexp.MatchString(homework.NamingRule, nameWithoutExt)
		if !matched {
			c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "文件名不符合命名规范"})
			return
		}
	}

	if homework.AllowedExts != "" {
		ext := strings.TrimPrefix(filepath.Ext(file.Filename), ".")
		allowed := strings.Split(homework.AllowedExts, ",")
		extOk := false
		for _, a := range allowed {
			if strings.TrimSpace(a) == ext {
				extOk = true
				break
			}
		}
		if !extOk {
			c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "不支持的文件类型"})
			return
		}
	}

	if err := os.MkdirAll(h.UploadDir+"/submissions", 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "文件存储失败"})
		return
	}

	saveName := fmt.Sprintf("%d_%d_%d%s", userID, homeworkID, time.Now().UnixMilli(), filepath.Ext(file.Filename))
	savePath := filepath.Join(h.UploadDir, "submissions", saveName)

	src, err := file.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "文件打开失败"})
		return
	}
	defer src.Close()

	dst, err := os.Create(savePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "文件保存失败"})
		return
	}
	defer dst.Close()

	if _, err := io.Copy(dst, src); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "文件写入失败"})
		return
	}

	fileURL := "/data/uploads/submissions/" + saveName

	var latest models.Submission
	maxVersion := 0
	if err := h.DB.Where("homework_id = ? AND user_id = ?", homeworkID, userID).Order("version DESC").First(&latest).Error; err == nil {
		maxVersion = latest.Version
	}

	submission := models.Submission{
		HomeworkID: homeworkID,
		UserID:     userID,
		FileName:   file.Filename,
		FileURL:    fileURL,
		FileSize:   file.Size,
		Version:    maxVersion + 1,
	}
	h.DB.Create(&submission)

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": submission})
}

func (h *HomeworkHandler) ListSubmissions(c *gin.Context) {
	userID := middleware.GetUserID(c)
	homeworkID := parseUint(c.Param("id"))

	var homework models.Homework
	if err := h.DB.First(&homework, homeworkID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "作业不存在"})
		return
	}

	if !isLeader(h.DB, userID, fmt.Sprintf("%d", homework.ClassID)) {
		c.JSON(http.StatusForbidden, gin.H{"code": 403, "msg": "无权限"})
		return
	}

	type subInfo struct {
		models.Submission
		Nickname string `json:"nickname"`
		Avatar   string `json:"avatar"`
	}

	var subs []subInfo
	h.DB.Table("submissions").
		Select("submissions.*, users.nickname, users.avatar").
		Joins("JOIN users ON users.id = submissions.user_id").
		Where("submissions.homework_id = ?", homeworkID).
		Order("submissions.user_id, submissions.version DESC").
		Scan(&subs)
	if subs == nil {
		subs = []subInfo{}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": subs})
}

func (h *HomeworkHandler) MySubmission(c *gin.Context) {
	userID := middleware.GetUserID(c)
	homeworkID := parseUint(c.Param("id"))

	var submission models.Submission
	if err := h.DB.Where("homework_id = ? AND user_id = ?", homeworkID, userID).Order("version DESC").First(&submission).Error; err != nil {
		c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": submission})
}

func isLeader(db *gorm.DB, userID uint, classID string) bool {
	var count int64
	db.Model(&models.ClassMember{}).Where("user_id = ? AND class_id = ? AND role IN ?", userID, classID, []string{"owner", "monitor"}).Count(&count)
	return count > 0
}

func parseUint(s string) uint {
	var v uint
	fmt.Sscanf(s, "%d", &v)
	return v
}
