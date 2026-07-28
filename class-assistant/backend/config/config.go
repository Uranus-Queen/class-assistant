package config

type Config struct {
	Port      string
	JWTSecret string
	DBPath    string
	UploadDir string
}

func Load() *Config {
	return &Config{
		Port:      "8080",
		JWTSecret: "class-assistant-secret-key",
		DBPath:    "./data/class-assistant.db",
		UploadDir: "./data/uploads",
	}
}
