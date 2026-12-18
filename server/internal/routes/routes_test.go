package routes

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"mukky/server/internal/ai"
	"mukky/server/internal/config"
	"mukky/server/internal/controllers"
)

// The whole stack except the database: auth + rate limit + chat controller. A nil Store proves /chat never touches it.
func chatEngine(t *testing.T) http.Handler {
	t.Helper()
	r, err := Setup(config.Config{Env: "development", AllowedOrigins: []string{"http://localhost:5173"}}, &controllers.Controller{AI: ai.Echo{}})
	if err != nil {
		t.Fatal(err)
	}
	return r
}

func chatReq(h http.Handler, token string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", strings.NewReader(`{"messages":[{"role":"user","content":"hi"}],"context":"c"}`))
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, req)
	return w
}

const devToken = "dev-11111111-1111-1111-1111-111111111111"

func TestChatRouteNeedsLogin(t *testing.T) {
	if w := chatReq(chatEngine(t), ""); w.Code != http.StatusUnauthorized {
		t.Fatalf("got %d, want 401", w.Code)
	}
}

func TestChatRouteStreamsAndIsRateLimited(t *testing.T) {
	h := chatEngine(t)
	w := chatReq(h, devToken)
	if w.Code != 200 || !strings.Contains(w.Body.String(), "hi") {
		t.Fatalf("got %d %q", w.Code, w.Body.String())
	}
	for i := 1; i < 20; i++ {
		chatReq(h, devToken)
	}
	if w := chatReq(h, devToken); w.Code != http.StatusTooManyRequests {
		t.Fatalf("21st request: got %d, want 429", w.Code)
	}
}

func TestBodyOver64KBIsRejected(t *testing.T) {
	r, err := Setup(config.Config{Env: "development", AllowedOrigins: []string{"http://localhost:5173"}}, &controllers.Controller{})
	if err != nil {
		t.Fatal(err)
	}
	big := `{"title":"` + strings.Repeat("x", 70<<10) + `"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/transactions", strings.NewReader(big))
	req.Header.Set("Authorization", "Bearer dev-7c9e6679-7425-40de-944b-e07fc1f90ae7")
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("70 KB body = %d, want 400", w.Code)
	}
}
