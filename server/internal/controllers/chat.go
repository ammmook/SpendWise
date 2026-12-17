package controllers

import (
	"errors"
	"log"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/ai"
	"mukky/server/internal/views"
)

// Limits keep one request small (free AI quotas are tight) and match what the web app sends.
const (
	chatMaxMessages  = 10
	chatMaxUserChars = 1000
	chatMaxAIChars   = 4000
	chatMaxTotal     = 8000
	chatMaxContext   = 4000
)

type chatBody struct {
	Messages []struct {
		Role    string `json:"role"`
		Content string `json:"content"`
	} `json:"messages"`
	Context string `json:"context"`
}

// Chat streams an AI reply as plain text. It is stateless on purpose: it never reads or writes the database
// and never logs what was said; the conversation exists only in the request and in the user's browser.
func (c *Controller) Chat(g *gin.Context) {
	if c.AI == nil {
		g.JSON(http.StatusServiceUnavailable, views.ErrorBody{Error: "ai_unavailable", Message: "ยังไม่ได้เปิดใช้แชท AI"})
		return
	}
	var b chatBody
	if g.ShouldBindJSON(&b) != nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	msgs, ok := validateChat(b)
	if !ok {
		bad(g, "ข้อความไม่ถูกต้องหรือยาวเกินไป")
		return
	}

	started := false
	err := c.AI.Stream(g.Request.Context(), ai.SystemPrompt(b.Context), msgs, func(s string) error {
		if !started {
			started = true
			g.Header("Content-Type", "text/plain; charset=utf-8")
			g.Header("Cache-Control", "no-store")
			g.Header("X-Accel-Buffering", "no") // proxies must not hold the stream back
			g.Status(http.StatusOK)
		}
		if _, err := g.Writer.WriteString(s); err != nil {
			return err
		}
		g.Writer.Flush()
		return nil
	})
	if err == nil || started { // mid-stream failure: the status is already sent, keep what the user got
		if err != nil && g.Request.Context().Err() == nil {
			log.Printf("chat: provider failed mid-stream: %v", err)
		}
		return
	}
	if errors.Is(err, ai.ErrQuota) {
		g.JSON(http.StatusTooManyRequests, views.ErrorBody{Error: "quota", Message: "วันนี้ AI ฟรีใช้เต็มโควตาแล้ว ลองใหม่ภายหลังนะ"})
		return
	}
	log.Printf("chat: provider failed: %v", err) // safe: provider errors are fixed strings / status codes, never conversation text (see ai.Provider)
	g.JSON(http.StatusBadGateway, views.ErrorBody{Error: "ai_failed", Message: "AI ไม่ตอบกลับ ลองใหม่อีกครั้งนะ"})
}

func validateChat(b chatBody) ([]ai.Message, bool) {
	n := len(b.Messages)
	if n == 0 || n > chatMaxMessages || utf8.RuneCountInString(b.Context) > chatMaxContext {
		return nil, false
	}
	if b.Messages[n-1].Role != "user" {
		return nil, false
	}
	total := 0
	out := make([]ai.Message, 0, n)
	for _, m := range b.Messages {
		limit := chatMaxUserChars
		switch m.Role {
		case "user":
		case "assistant":
			limit = chatMaxAIChars
		default:
			return nil, false
		}
		l := utf8.RuneCountInString(m.Content)
		if strings.TrimSpace(m.Content) == "" || l > limit {
			return nil, false
		}
		if total += l; total > chatMaxTotal {
			return nil, false
		}
		out = append(out, ai.Message{Role: m.Role, Content: m.Content})
	}
	return out, true
}
