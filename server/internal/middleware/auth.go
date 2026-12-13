// Package middleware: JWT verification for Supabase-issued tokens.
package middleware

import (
	"fmt"
	"log"
	"net/http"
	"strings"

	"github.com/MicahParks/keyfunc/v3"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"

	"mukky/server/internal/config"
)

const (
	CtxUserID = "userID"
	CtxEmail  = "email"
)

type claims struct {
	Email string `json:"email"`
	jwt.RegisteredClaims
}

// Auth verifies `Authorization: Bearer <supabase jwt>`.
// In development a token of the form "dev-<uuid>" is accepted so the API can be used without Supabase.
func Auth(cfg config.Config) (gin.HandlerFunc, error) {
	var kf jwt.Keyfunc
	switch {
	case cfg.SupabaseJWKSURL != "":
		if strings.Contains(cfg.SupabaseJWKSURL, "xxxx") {
			return nil, fmt.Errorf("SUPABASE_JWKS_URL is still the placeholder from .env.example")
		}
		k, err := keyfunc.NewDefault([]string{cfg.SupabaseJWKSURL})
		if err != nil {
			return nil, err
		}
		kf = k.Keyfunc
	case cfg.SupabaseJWTSecret != "":
		secret := []byte(cfg.SupabaseJWTSecret)
		kf = func(*jwt.Token) (any, error) { return secret, nil }
	}

	return func(c *gin.Context) {
		h := c.GetHeader("Authorization")
		tok, ok := strings.CutPrefix(h, "Bearer ")
		if !ok || tok == "" {
			deny(c)
			return
		}
		if cfg.IsDev() && strings.HasPrefix(tok, "dev-") {
			if id, err := uuid.Parse(strings.TrimPrefix(tok, "dev-")); err == nil {
				c.Set(CtxUserID, id.String())
				c.Set(CtxEmail, "dev@example.com")
				c.Next()
				return
			}
		}
		if kf == nil {
			deny(c)
			return
		}
		cl := &claims{}
		parsed, err := jwt.ParseWithClaims(tok, cl, kf,
			jwt.WithValidMethods([]string{"HS256", "ES256", "RS256"}), jwt.WithExpirationRequired())
		if err != nil || !parsed.Valid {
			if cfg.IsDev() {
				log.Printf("auth: token rejected: %v", err)
			}
			deny(c)
			return
		}
		if _, err := uuid.Parse(cl.Subject); err != nil {
			deny(c)
			return
		}
		c.Set(CtxUserID, cl.Subject)
		c.Set(CtxEmail, cl.Email)
		c.Next()
	}, nil
}

func deny(c *gin.Context) {
	c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized", "message": "กรุณาเข้าสู่ระบบอีกครั้ง"})
}

func UserID(c *gin.Context) string { return c.GetString(CtxUserID) }
