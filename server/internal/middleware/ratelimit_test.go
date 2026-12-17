package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func limiterFor(now *time.Time) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(func(c *gin.Context) { c.Set(CtxUserID, c.GetHeader("X-User")) })
	r.Use(RateLimit(3, time.Minute, func() time.Time { return *now }))
	r.POST("/x", func(c *gin.Context) { c.Status(http.StatusOK) })
	return r
}

func hit(r *gin.Engine, user string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodPost, "/x", nil)
	req.Header.Set("X-User", user)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func TestRateLimit(t *testing.T) {
	now := time.Date(2026, 12, 17, 10, 0, 0, 0, time.UTC)
	r := limiterFor(&now)

	for i := 0; i < 3; i++ {
		if w := hit(r, "a"); w.Code != 200 {
			t.Fatalf("request %d: got %d, want 200", i+1, w.Code)
		}
	}
	w := hit(r, "a")
	if w.Code != http.StatusTooManyRequests || w.Header().Get("Retry-After") == "" {
		t.Fatalf("4th request: got %d (Retry-After=%q), want 429 with Retry-After", w.Code, w.Header().Get("Retry-After"))
	}
	if hit(r, "b").Code != 200 {
		t.Fatal("another user must have their own allowance")
	}
	now = now.Add(61 * time.Second)
	if hit(r, "a").Code != 200 {
		t.Fatal("allowance must come back after the window")
	}
}
