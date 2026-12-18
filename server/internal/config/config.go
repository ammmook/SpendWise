// Package config loads runtime settings from environment variables.
package config

import (
	"bufio"
	"os"
	"strings"
)

type Config struct {
	Env               string // development | production (default: the safe one, so the dev login bypass needs APP_ENV=development)
	Port              string
	DatabaseURL       string
	SupabaseJWTSecret string // HS256 projects
	SupabaseJWKSURL   string // asymmetric-key projects (preferred when set)
	AllowedOrigins    []string
	AIProvider        string // gemini | echo (dev only) | empty = chat disabled
	GeminiAPIKey      string
	AIModel           string
}

const DefaultAIModel = "gemini-flash-lite-latest"

func Load() Config {
	// Real environment variables win; then .env.local, then .env.
	loadFile(".env.local")
	loadFile(".env")
	origins := strings.Split(get("ALLOWED_ORIGINS", "http://localhost:5173"), ",")
	for i := range origins {
		origins[i] = strings.TrimSpace(origins[i]) // "https://a.app, https://b.app" must match both
	}
	return Config{
		Env:               get("APP_ENV", "production"),
		Port:              get("PORT", "8080"),
		DatabaseURL:       os.Getenv("DATABASE_URL"),
		SupabaseJWTSecret: os.Getenv("SUPABASE_JWT_SECRET"),
		SupabaseJWKSURL:   os.Getenv("SUPABASE_JWKS_URL"),
		AllowedOrigins:    origins,
		AIProvider:        strings.ToLower(strings.TrimSpace(os.Getenv("AI_PROVIDER"))),
		GeminiAPIKey:      os.Getenv("GEMINI_API_KEY"),
		AIModel:           get("AI_MODEL", DefaultAIModel),
	}
}

func (c Config) IsDev() bool { return c.Env == "development" }

func get(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

// loadFile sets KEY=VALUE pairs from a dotenv file without overriding existing vars.
func loadFile(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		line = strings.TrimPrefix(line, "export ")
		k, v, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		k, v = strings.TrimSpace(k), strings.TrimSpace(v)
		if len(v) >= 2 && (v[0] == '"' || v[0] == '\'') && v[len(v)-1] == v[0] {
			v = v[1 : len(v)-1]
		} else if i := strings.Index(v, " #"); i >= 0 {
			v = strings.TrimSpace(v[:i]) // inline comment on an unquoted value
		}
		if _, set := os.LookupEnv(k); !set {
			os.Setenv(k, v)
		}
	}
}
