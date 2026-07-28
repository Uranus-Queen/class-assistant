package models

import "time"

type User struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	OpenID    string    `json:"openid" gorm:"uniqueIndex;size:128;not null"`
	Nickname  string    `json:"nickname" gorm:"size:64"`
	Avatar    string    `json:"avatar" gorm:"size:512"`
	Role      string    `json:"role" gorm:"size:20;default:student"`
	CreatedAt time.Time `json:"created_at"`
}
