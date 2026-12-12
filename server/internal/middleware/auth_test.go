package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"mukky/server/internal/config"
)

const uid = "7c9e6679-7425-40de-944b-e07fc1f90ae7"

func run(t *testing.T, cfg config.Config, header string) *httptest.ResponseRecorder {
	t.Helper()
	gin.SetMode(gin.TestMode)
	h, err := Auth(cfg)
	if err != nil {
		t.Fatal(err)
	}
	r := gin.New()
	r.GET("/x", h, func(c *gin.Context) { c.String(200, UserID(c)) })
	req := httptest.NewRequest("GET", "/x", nil)
	if header != "" {
		req.Header.Set("Authorization", header)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func sign(t *testing.T, secret string, exp time.Duration) string {
	s, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": uid, "exp": time.Now().Add(exp).Unix()}).SignedString([]byte(secret))
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestAuth(t *testing.T) {
	cfg := config.Config{Env: "production", SupabaseJWTSecret: "s3cret"}
	if w := run(t, cfg, ""); w.Code != http.StatusUnauthorized {
		t.Errorf("missing header = %d", w.Code)
	}
	if w := run(t, cfg, "Bearer "+sign(t, "s3cret", time.Hour)); w.Code != 200 || w.Body.String() != uid {
		t.Errorf("valid token = %d %q", w.Code, w.Body.String())
	}
	if w := run(t, cfg, "Bearer "+sign(t, "wrong", time.Hour)); w.Code != http.StatusUnauthorized {
		t.Errorf("bad signature = %d", w.Code)
	}
	if w := run(t, cfg, "Bearer "+sign(t, "s3cret", -time.Hour)); w.Code != http.StatusUnauthorized {
		t.Errorf("expired = %d", w.Code)
	}
}

func TestDevTokenOnlyInDevelopment(t *testing.T) {
	if w := run(t, config.Config{Env: "development"}, "Bearer dev-"+uid); w.Code != 200 {
		t.Errorf("dev token in dev = %d", w.Code)
	}
	if w := run(t, config.Config{Env: "production", SupabaseJWTSecret: "x"}, "Bearer dev-"+uid); w.Code != http.StatusUnauthorized {
		t.Errorf("dev token in prod = %d", w.Code)
	}
}
