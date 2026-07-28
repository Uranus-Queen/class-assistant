package models

import "time"

type Homework struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	ClassID     uint      `json:"class_id" gorm:"index;not null"`
	Title       string    `json:"title" gorm:"size:256;not null"`
	Description string    `json:"description" gorm:"type:text"`
	NamingRule  string    `json:"naming_rule" gorm:"size:256"`
	AllowedExts string    `json:"allowed_exts" gorm:"size:128"`
	Deadline    time.Time `json:"deadline"`
	CreatedBy   uint      `json:"created_by" gorm:"index;not null"`
	CreatedAt   time.Time `json:"created_at"`
}

type Submission struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	HomeworkID  uint      `json:"homework_id" gorm:"index;not null"`
	UserID      uint      `json:"user_id" gorm:"index;not null"`
	FileName    string    `json:"file_name" gorm:"size:256;not null"`
	FileURL     string    `json:"file_url" gorm:"size:512;not null"`
	FileSize    int64     `json:"file_size"`
	Version     int       `json:"version" gorm:"default:1"`
	SubmittedAt time.Time `json:"submitted_at"`
}
