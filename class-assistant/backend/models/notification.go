package models

import "time"

type Notification struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	ClassID   uint      `json:"class_id" gorm:"index;not null"`
	Title     string    `json:"title" gorm:"size:256;not null"`
	Content   string    `json:"content" gorm:"type:text"`
	CreatedBy uint      `json:"created_by" gorm:"index;not null"`
	CreatedAt time.Time `json:"created_at"`
}

type NotificationRead struct {
	ID             uint      `json:"id" gorm:"primaryKey"`
	NotificationID uint      `json:"notification_id" gorm:"index;not null"`
	UserID         uint      `json:"user_id" gorm:"index;not null"`
	ReadAt         time.Time `json:"read_at"`
}
