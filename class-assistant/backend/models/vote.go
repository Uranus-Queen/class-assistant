package models

import "time"

type Vote struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	ClassID     uint      `json:"class_id" gorm:"index;not null"`
	Title       string    `json:"title" gorm:"size:256;not null"`
	Description string    `json:"description" gorm:"type:text"`
	Type        string    `json:"type" gorm:"size:20;not null"`
	Anonymous   bool      `json:"anonymous" gorm:"default:false"`
	Options     string    `json:"options" gorm:"type:text;not null"`
	Deadline    time.Time `json:"deadline"`
	CreatedBy   uint      `json:"created_by" gorm:"index;not null"`
	CreatedAt   time.Time `json:"created_at"`
}

type VoteRecord struct {
	ID            uint      `json:"id" gorm:"primaryKey"`
	VoteID        uint      `json:"vote_id" gorm:"index;not null"`
	UserID        uint      `json:"user_id" gorm:"index;not null"`
	OptionIndexes string    `json:"option_indexes" gorm:"type:text;not null"`
	CreatedAt     time.Time `json:"created_at"`
}
