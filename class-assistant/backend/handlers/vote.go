package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"class-assistant/middleware"
	"class-assistant/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type VoteHandler struct {
	DB *gorm.DB
}

type createVoteReq struct {
	Title       string   `json:"title" binding:"required"`
	Description string   `json:"description"`
	Type        string   `json:"type" binding:"required"`
	Anonymous   bool     `json:"anonymous"`
	Options     []string `json:"options" binding:"required"`
	Deadline    string   `json:"deadline"`
}

func (h *VoteHandler) Create(c *gin.Context) {
	userID := middleware.GetUserID(c)
	classID := c.Param("id")

	if !isLeader(h.DB, userID, classID) {
		c.JSON(http.StatusForbidden, gin.H{"code": 403, "msg": "无权限"})
		return
	}

	var req createVoteReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	optsBytes, _ := json.Marshal(req.Options)

	vote := models.Vote{
		ClassID:     parseUint(classID),
		Title:       req.Title,
		Description: req.Description,
		Type:        req.Type,
		Anonymous:   req.Anonymous,
		Options:     string(optsBytes),
		CreatedBy:   userID,
	}
	if req.Deadline != "" {
		t, err := time.Parse(time.RFC3339, req.Deadline)
		if err == nil {
			vote.Deadline = t
		}
	}

	if err := h.DB.Create(&vote).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建投票失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": vote})
}

func (h *VoteHandler) List(c *gin.Context) {
	classID := c.Param("id")

	var votes []models.Vote
	h.DB.Where("class_id = ?", classID).Order("created_at DESC").Find(&votes)
	if votes == nil {
		votes = []models.Vote{}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": votes})
}

func (h *VoteHandler) GetDetail(c *gin.Context) {
	userID := middleware.GetUserID(c)
	voteID := c.Param("id")

	var vote models.Vote
	if err := h.DB.First(&vote, voteID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "投票不存在"})
		return
	}

	var totalCount int64
	h.DB.Model(&models.VoteRecord{}).Where("vote_id = ?", voteID).Count(&totalCount)

	var myRecord models.VoteRecord
	hasVoted := h.DB.Where("vote_id = ? AND user_id = ?", voteID, userID).First(&myRecord).Error == nil

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"msg":  "success",
		"data": gin.H{
			"vote":        vote,
			"total_count": totalCount,
			"has_voted":   hasVoted,
			"my_record":   myRecord,
		},
	})
}

type castVoteReq struct {
	OptionIndexes []int `json:"option_indexes" binding:"required"`
}

func (h *VoteHandler) CastVote(c *gin.Context) {
	userID := middleware.GetUserID(c)
	voteID := c.Param("id")

	var vote models.Vote
	if err := h.DB.First(&vote, voteID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "投票不存在"})
		return
	}

	if !vote.Deadline.IsZero() && time.Now().After(vote.Deadline) {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "投票已截止"})
		return
	}

	var existing models.VoteRecord
	if h.DB.Where("vote_id = ? AND user_id = ?", voteID, userID).First(&existing).Error == nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "已投过票"})
		return
	}

	var req castVoteReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "参数错误"})
		return
	}

	idxBytes, _ := json.Marshal(req.OptionIndexes)

	record := models.VoteRecord{
		VoteID:        parseUint(voteID),
		UserID:        userID,
		OptionIndexes: string(idxBytes),
	}
	h.DB.Create(&record)

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": record})
}

func (h *VoteHandler) Results(c *gin.Context) {
	voteID := c.Param("id")

	var vote models.Vote
	if err := h.DB.First(&vote, voteID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 400, "msg": "投票不存在"})
		return
	}

	var records []models.VoteRecord
	h.DB.Where("vote_id = ?", voteID).Find(&records)

	var options []string
	json.Unmarshal([]byte(vote.Options), &options)

	type resultItem struct {
		Option string `json:"option"`
		Index  int    `json:"index"`
		Count  int    `json:"count"`
	}

	results := make([]resultItem, len(options))
	for i, opt := range options {
		results[i] = resultItem{Option: opt, Index: i}
	}

	for _, r := range records {
		var indexes []int
		json.Unmarshal([]byte(r.OptionIndexes), &indexes)
		for _, idx := range indexes {
			if idx >= 0 && idx < len(results) {
				results[idx].Count++
			}
		}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "success", "data": results})
}
