// Package config loads runtime settings from environment variables.
package config

import (
	"os"
	"strings"
)

type Config struct {
	Env               string // development | production
	Port              string
	DatabaseURL       string
	SupabaseJWTSecret string // HS256 projects
	SupabaseJWKSURL   string // asymmetric-key projects (preferred when set)
	AllowedOrigins    []string
}

func Load() Config {
	origins := get("ALLOWED_ORIGINS", "http://localhost:5173")
	return Config{
		Env:               get("APP_ENV", "development"),
		Port:              get("PORT", "8080"),
		DatabaseURL:       os.Getenv("DATABASE_URL"),
		SupabaseJWTSecret: os.Getenv("SUPABASE_JWT_SECRET"),
		SupabaseJWKSURL:   os.Getenv("SUPABASE_JWKS_URL"),
		AllowedOrigins:    strings.Split(origins, ","),
	}
}

func (c Config) IsDev() bool { return c.Env == "development" }

func get(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
