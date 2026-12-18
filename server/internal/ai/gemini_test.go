package ai

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func sse(chunks ...string) string {
	var b strings.Builder
	for _, c := range chunks {
		b.WriteString("data: " + c + "\r\n\r\n")
	}
	return b.String()
}

func part(text string) string {
	return `{"candidates":[{"content":{"role":"model","parts":[{"text":` + mustJSON(text) + `}]}}]}`
}

func mustJSON(s string) string { b, _ := json.Marshal(s); return string(b) }

func serve(t *testing.T, status int, body string, check func(*http.Request, []byte)) *Gemini {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		if check != nil {
			check(r, raw)
		}
		w.Header().Set("Content-Type", "text/event-stream")
		w.WriteHeader(status)
		_, _ = io.WriteString(w, body)
	}))
	t.Cleanup(srv.Close)
	g := NewGemini("secret-key", "gemini-test")
	g.BaseURL = srv.URL
	return g
}

func collect(g *Gemini, msgs []Message) (string, error) {
	var out strings.Builder
	err := g.Stream(context.Background(), "SYS", msgs, func(s string) error { out.WriteString(s); return nil })
	return out.String(), err
}

func TestGeminiStreamsTextAndSendsTheRightRequest(t *testing.T) {
	g := serve(t, 200, sse(part("สวัส"), part("ดี")), func(r *http.Request, raw []byte) {
		if r.URL.Path != "/v1beta/models/gemini-test:streamGenerateContent" || r.URL.Query().Get("alt") != "sse" {
			t.Errorf("url: %s", r.URL)
		}
		if r.Header.Get("x-goog-api-key") != "secret-key" || strings.Contains(r.URL.String(), "secret-key") {
			t.Errorf("key must travel in the header only")
		}
		var req struct {
			SystemInstruction struct{ Parts []struct{ Text string } }
			Contents          []struct {
				Role  string
				Parts []struct{ Text string }
			}
		}
		if err := json.Unmarshal(raw, &req); err != nil {
			t.Fatal(err)
		}
		if req.SystemInstruction.Parts[0].Text != "SYS" {
			t.Errorf("system: %+v", req.SystemInstruction)
		}
		if len(req.Contents) != 2 || req.Contents[0].Role != "user" || req.Contents[1].Role != "model" || req.Contents[1].Parts[0].Text != "ตอบ" {
			t.Errorf("assistant must be sent as role model: %+v", req.Contents)
		}
	})
	got, err := collect(g, []Message{{"user", "ถาม"}, {"assistant", "ตอบ"}})
	if err != nil || got != "สวัสดี" {
		t.Fatalf("got %q, %v", got, err)
	}
}

func TestGeminiSkipsKeepAliveAndBrokenLinesAndEmptyParts(t *testing.T) {
	body := ": ping\n\n" + "data: not json\n\n" + sse(`{"candidates":[{"content":{"parts":[]}}]}`, part("ok"), "[DONE]")
	if got, err := collect(serve(t, 200, body, nil), []Message{{"user", "a"}}); err != nil || got != "ok" {
		t.Fatalf("got %q, %v", got, err)
	}
}

func TestGeminiTellsTheUserWhenTheReplyIsCutOff(t *testing.T) {
	last := `{"candidates":[{"content":{"parts":[{"text":"b"}]},"finishReason":"MAX_TOKENS"}]}`
	got, err := collect(serve(t, 200, sse(part("a"), last), nil), []Message{{"user", "q"}})
	if err != nil || got != "ab"+TruncatedNote {
		t.Fatalf("got %q, %v", got, err)
	}
	if got, _ := collect(serve(t, 200, sse(part("a")), nil), []Message{{"user", "q"}}); got != "a" {
		t.Fatalf("normal reply must not get the note, got %q", got)
	}
}

func TestGeminiQuotaAndOtherErrors(t *testing.T) {
	_, err := collect(serve(t, 429, `{"error":{"message":"quota for secret conversation"}}`, nil), []Message{{"user", "a"}})
	if !errors.Is(err, ErrQuota) {
		t.Fatalf("429 → want ErrQuota, got %v", err)
	}
	_, err = collect(serve(t, 500, `{"error":{"message":"echoes secret conversation"}}`, nil), []Message{{"user", "a"}})
	if err == nil || errors.Is(err, ErrQuota) || strings.Contains(err.Error(), "conversation") || !strings.Contains(err.Error(), "500") {
		t.Fatalf("500 → want generic error without upstream text, got %v", err)
	}
}

func TestGeminiBlockedPromptIsAnError(t *testing.T) {
	_, err := collect(serve(t, 200, sse(`{"promptFeedback":{"blockReason":"SAFETY"}}`), nil), []Message{{"user", "a"}})
	if err == nil {
		t.Fatal("a blocked prompt produced no text: must surface as an error, not an empty success")
	}
}

func TestGeminiEmptyReplyIsAnError(t *testing.T) {
	if _, err := collect(serve(t, 200, sse(`{"candidates":[{"finishReason":"STOP"}]}`), nil), []Message{{"user", "a"}}); err == nil {
		t.Fatal("no text at all must not look like success")
	}
}

func TestGeminiStopsWhenEmitFails(t *testing.T) {
	gone := errors.New("client gone")
	calls := 0
	g := serve(t, 200, sse(part("a"), part("b"), part("c")), nil)
	err := g.Stream(context.Background(), "", []Message{{"user", "x"}}, func(string) error { calls++; return gone })
	if !errors.Is(err, gone) || calls != 1 {
		t.Fatalf("err=%v calls=%d", err, calls)
	}
}

func TestGeminiHonoursContextCancel(t *testing.T) {
	g := serve(t, 200, sse(part("a")), nil)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if err := g.Stream(ctx, "", []Message{{"user", "x"}}, func(string) error { return nil }); err == nil {
		t.Fatal("cancelled context must fail the call")
	}
}

func TestGeminiRetriesWhenOverloaded(t *testing.T) {
	calls := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		if calls < 3 {
			w.WriteHeader(http.StatusServiceUnavailable)
			return
		}
		_, _ = io.WriteString(w, sse(part("ได้แล้ว")))
	}))
	defer srv.Close()
	g := NewGemini("k", "m")
	g.BaseURL, g.Backoff = srv.URL, time.Millisecond
	got, err := collect(g, []Message{{"user", "a"}})
	if err != nil || got != "ได้แล้ว" || calls != 3 {
		t.Fatalf("got %q err=%v calls=%d", got, err, calls)
	}
}

func TestGeminiGivesUpAfterThreeOverloadedTries(t *testing.T) {
	calls := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { calls++; w.WriteHeader(503) }))
	defer srv.Close()
	g := NewGemini("k", "m")
	g.BaseURL, g.Backoff = srv.URL, time.Millisecond
	_, err := collect(g, []Message{{"user", "a"}})
	if err == nil || !strings.Contains(err.Error(), "503") || calls != 3 {
		t.Fatalf("err=%v calls=%d", err, calls)
	}
}

func TestGeminiDoesNotRetryOtherErrors(t *testing.T) {
	calls := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { calls++; w.WriteHeader(404) }))
	defer srv.Close()
	g := NewGemini("k", "m")
	g.BaseURL, g.Backoff = srv.URL, time.Millisecond
	if _, err := collect(g, []Message{{"user", "a"}}); err == nil || calls != 1 {
		t.Fatalf("err=%v calls=%d (a wrong model/key will not fix itself)", err, calls)
	}
}
