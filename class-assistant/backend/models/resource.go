package models

import "time"

type ResourceFolder struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	ClassID   uint      `json:"class_id" gorm:"index;not null"`
	Name      string    `json:"name" gorm:"size:128;not null"`
	ParentID  *uint     `json:"parent_id" gorm:"index"`
	CreatedBy uint      `json:"created_by" gorm:"index;not null"`
	CreatedAt time.Time `json:"created_at"`
	IsPublic  bool      `json:"is_public" gorm:"default:false"`
}

type ResourceFile struct {
	ID            uint      `json:"id" gorm:"primaryKey"`
	FolderID      uint      `json:"folder_id" gorm:"index;not null"`
	ClassID       uint      `json:"class_id" gorm:"index;not null"`
	Name          string    `json:"name" gorm:"size:256;not null"`
	FileURL       string    `json:"file_url" gorm:"size:512;not null"`
	FileSize      int64     `json:"file_size"`
	FileType      string    `json:"file_type" gorm:"size:64"`
	UploadedBy    uint      `json:"uploaded_by" gorm:"index;not null"`
	CreatedAt     time.Time `json:"created_at"`
	DownloadCount int64     `json:"download_count" gorm:"default:0"`
}
