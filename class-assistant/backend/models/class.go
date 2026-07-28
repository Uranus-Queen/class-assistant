package models

import "time"

type Class struct {
	ID         uint      `json:"id" gorm:"primaryKey"`
	Name       string    `json:"name" gorm:"size:128;not null"`
	School     string    `json:"school" gorm:"size:128"`
	Department string    `json:"department" gorm:"size:128"`
	Grade      string    `json:"grade" gorm:"size:64"`
	InviteCode string    `json:"invite_code" gorm:"uniqueIndex;size:6;not null"`
	OwnerID    uint      `json:"owner_id" gorm:"index;not null"`
	CreatedAt  time.Time `json:"created_at"`
}

type ClassMember struct {
	ID       uint      `json:"id" gorm:"primaryKey"`
	UserID   uint      `json:"user_id" gorm:"index;not null"`
	ClassID  uint      `json:"class_id" gorm:"index;not null"`
	Role     string    `json:"role" gorm:"size:20;not null"`
	JoinedAt time.Time `json:"joined_at"`
}
