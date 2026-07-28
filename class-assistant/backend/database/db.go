package database

import (
	"class-assistant/models"
	"os"
	"path/filepath"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func Init(dbPath string) (*gorm.DB, error) {
	dir := filepath.Dir(dbPath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, err
	}

	db, err := gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	if err != nil {
		return nil, err
	}

	if err := db.AutoMigrate(
		&models.User{},
		&models.Class{},
		&models.ClassMember{},
		&models.Homework{},
		&models.Submission{},
		&models.ResourceFolder{},
		&models.ResourceFile{},
		&models.Vote{},
		&models.VoteRecord{},
		&models.Notification{},
		&models.NotificationRead{},
	); err != nil {
		return nil, err
	}

	return db, nil
}
