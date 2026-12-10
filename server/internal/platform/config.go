package platform

import (
	"fmt"
	"os"
	"strings"
	"time"
)

type Config struct {
	Addr          string
	DatabaseURL   string
	AllowedOrigin map[string]struct{}
	BodyLimit     int64
	PhotoLimit    int64
	ClockSkew     time.Duration
}

func LoadConfig() (Config, error) {
	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if databaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	}
	addr := strings.TrimSpace(os.Getenv("HTTP_ADDR"))
	if addr == "" {
		addr = "127.0.0.1:8787"
	}
	origins := make(map[string]struct{})
	for _, origin := range strings.Split(os.Getenv("CORS_ORIGINS"), ",") {
		if value := strings.TrimSpace(origin); value != "" {
			origins[value] = struct{}{}
		}
	}
	return Config{
		Addr:          addr,
		DatabaseURL:   databaseURL,
		AllowedOrigin: origins,
		BodyLimit:     8 << 20,
		PhotoLimit:    6 << 20,
		ClockSkew:     5 * time.Minute,
	}, nil
}
