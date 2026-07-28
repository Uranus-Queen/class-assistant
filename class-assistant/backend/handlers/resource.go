package handlers

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"class-assistant/middleware"
	"class-assistant/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ResourceHandler struct {
	DB        *gorm.DB
	UploadDir string
}

type createFolderReq struct {
	Name     string `json:"name" binding:"required"`
	ParentID *uint  `json:"parent_id"`
	IsPublic bool   `json:"is_public"`
}

func (h *ResourceHandler) CreateFolder(c *gin.Context) {
	userID := middleware.GetUserID(c)
	classID := c.Param("id")

	if !isLeader(h.DB, userID, classID) {
		c.JSON(http.StatusForbidden, gin.H{"code": 403, "msg": "无权限"})
		return
	}

	var req createFolderReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	folder := models.ResourceFolder{
		ClassID:   parseUint(classID),
		Name:      req.Name,
		ParentID:  req.ParentID,
		IsPublic:  req.IsPublic,
		CreatedBy: userID,
	}

	if err := h.DB.Create(&folder).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建文件夹失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": folder})
}

func (h *ResourceHandler) ListFolders(c *gin.Context) {
	classID := c.Param("id")

	var folders []models.ResourceFolder
	h.DB.Where("class_id = ?", classID).Order("created_at ASC").Find(&folders)
	if folders == nil {
		folders = []models.ResourceFolder{}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": folders})
}

func (h *ResourceHandler) UploadFile(c *gin.Context) {
	userID := middleware.GetUserID(c)
	classID := parseUint(c.Param("id"))

	folderIDStr := c.PostForm("folder_id")
	if folderIDStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "请指定文件夹"})
		return
	}
	folderID := parseUint(folderIDStr)

	var folder models.ResourceFolder
	if err := h.DB.Where("id = ? AND class_id = ?", folderID, classID).First(&folder).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "文件夹不存在"})
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "请上传文件"})
		return
	}

	if err := os.MkdirAll(h.UploadDir+"/resources", 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "文件存储失败"})
		return
	}

	saveName := fmt.Sprintf("%d_%d_%d%s", userID, folderID, time.Now().UnixMilli(), filepath.Ext(file.Filename))
	savePath := filepath.Join(h.UploadDir, "resources", saveName)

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

	fileURL := "/data/uploads/resources/" + saveName
	fileType := strings.TrimPrefix(filepath.Ext(file.Filename), ".")

	resourceFile := models.ResourceFile{
		FolderID:   folderID,
		ClassID:    classID,
		Name:       file.Filename,
		FileURL:    fileURL,
		FileSize:   file.Size,
		FileType:   fileType,
		UploadedBy: userID,
	}
	h.DB.Create(&resourceFile)

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": resourceFile})
}

func (h *ResourceHandler) ListFiles(c *gin.Context) {
	folderID := c.Param("folderId")

	var files []models.ResourceFile
	h.DB.Where("folder_id = ?", folderID).Order("created_at DESC").Find(&files)
	if files == nil {
		files = []models.ResourceFile{}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": files})
}

func (h *ResourceHandler) Download(c *gin.Context) {
	fileID := c.Param("id")

	var file models.ResourceFile
	if err := h.DB.First(&file, fileID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "文件不存在"})
		return
	}

	h.DB.Model(&file).UpdateColumn("download_count", gorm.Expr("download_count + 1"))

	savePath := filepath.Join(h.UploadDir, "resources", filepath.Base(file.FileURL))
	c.File(savePath)
}
