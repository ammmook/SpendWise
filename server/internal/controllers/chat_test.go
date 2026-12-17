package controllers

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/ai"
	"mukky/server/internal/middleware"
)

type fakeAI struct {
	chunks []string
	err    error // returned after the chunks were emitted
	system string
	msgs   []ai.Message
	called bool
}

func (f *fakeAI) Stream(_ context.Context, system string, msgs []ai.Message, emit func(string) error) error {
	f.called, f.system, f.msgs = true, system, msgs
	for _, c := range f.chunks {
		if err := emit(c); err != nil {
			return err
		}
	}
	return f.err
}

// chatServer has a nil Store on purpose: the chat endpoint must never touch the database.
func chatServer(p ai.Provider) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(func(c *gin.Context) { c.Set(middleware.CtxUserID, "u1") })
	ctl := &Controller{}
	if p != nil {
		ctl.AI = p
	}
	r.POST("/chat", ctl.Chat)
	return r
}

func post(r *gin.Engine, body string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodPost, "/chat", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

const okBody = `{"messages":[{"role":"user","content":"ออมยังไง"}],"context":"เงินเดือน 30000"}`

func TestChatStreamsReply(t *testing.T) {
	f := &fakeAI{chunks: []string{"สวัส", "ดี"}}
	w := post(chatServer(f), okBody)
	if w.Code != 200 || w.Body.String() != "สวัสดี" {
		t.Fatalf("got %d %q", w.Code, w.Body.String())
	}
	if ct := w.Header().Get("Content-Type"); !strings.HasPrefix(ct, "text/plain") {
		t.Fatalf("content-type %q", ct)
	}
	if !strings.Contains(f.system, "เงินเดือน 30000") {
		t.Fatalf("snapshot missing from system prompt: %q", f.system)
	}
	if len(f.msgs) != 1 || f.msgs[0] != (ai.Message{Role: "user", Content: "ออมยังไง"}) {
		t.Fatalf("messages: %+v", f.msgs)
	}
}

func TestChatRejectsBadInput(t *testing.T) {
	long := strings.Repeat("ก", 1001)
	many := strings.Repeat(`{"role":"user","content":"x"},`, 11)
	cases := map[string]string{
		"not json":           `nope`,
		"no messages":        `{"messages":[],"context":""}`,
		"too many messages":  `{"messages":[` + strings.TrimSuffix(many, ",") + `],"context":""}`,
		"last is assistant":  `{"messages":[{"role":"user","content":"a"},{"role":"assistant","content":"b"}],"context":""}`,
		"bad role":           `{"messages":[{"role":"system","content":"a"}],"context":""}`,
		"blank content":      `{"messages":[{"role":"user","content":"  "}],"context":""}`,
		"user msg too long":  `{"messages":[{"role":"user","content":"` + long + `"}],"context":""}`,
		"context too long":   `{"messages":[{"role":"user","content":"a"}],"context":"` + strings.Repeat("ก", 4001) + `"}`,
		"total too long":     `{"messages":[{"role":"user","content":"a"},` + strings.Repeat(`{"role":"assistant","content":"`+strings.Repeat("ข", 2700)+`"},{"role":"user","content":"a"},`, 3) + `{"role":"assistant","content":"z"},{"role":"user","content":"a"}],"context":""}`,
	}
	for name, body := range cases {
		t.Run(name, func(t *testing.T) {
			f := &fakeAI{chunks: []string{"x"}}
			w := post(chatServer(f), body)
			if w.Code != http.StatusBadRequest {
				t.Fatalf("got %d, want 400 (%s)", w.Code, w.Body.String())
			}
			if f.called {
				t.Fatal("provider must not be called for invalid input")
			}
		})
	}
}

func TestChatAcceptsLongAssistantReplyInHistory(t *testing.T) {
	body := `{"messages":[{"role":"user","content":"a"},{"role":"assistant","content":"` + strings.Repeat("ก", 3000) + `"},{"role":"user","content":"b"}],"context":""}`
	if w := post(chatServer(&fakeAI{chunks: []string{"ok"}}), body); w.Code != 200 {
		t.Fatalf("got %d: %s", w.Code, w.Body.String())
	}
}

func TestChatWithoutProviderIs503(t *testing.T) {
	if w := post(chatServer(nil), okBody); w.Code != http.StatusServiceUnavailable {
		t.Fatalf("got %d, want 503", w.Code)
	}
}

func TestChatProviderErrorBeforeAnyOutput(t *testing.T) {
	w := post(chatServer(&fakeAI{err: ai.ErrQuota}), okBody)
	if w.Code != http.StatusTooManyRequests || !strings.Contains(w.Body.String(), "โควตา") {
		t.Fatalf("quota: got %d %s", w.Code, w.Body.String())
	}
	w = post(chatServer(&fakeAI{err: errors.New("boom secret-conversation")}), okBody)
	if w.Code != http.StatusBadGateway || strings.Contains(w.Body.String(), "boom") {
		t.Fatalf("other error: got %d %s (must not leak internals)", w.Code, w.Body.String())
	}
}

func TestChatProviderErrorMidStreamKeepsPartialText(t *testing.T) {
	w := post(chatServer(&fakeAI{chunks: []string{"ครึ่ง"}, err: errors.New("cut")}), okBody)
	if w.Code != 200 || w.Body.String() != "ครึ่ง" {
		t.Fatalf("got %d %q", w.Code, w.Body.String())
	}
}
