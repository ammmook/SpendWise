package ai

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const geminiBase = "https://generativelanguage.googleapis.com"

// Gemini streams from Google's Generative Language API (free tier through an AI Studio key).
type Gemini struct {
	Key     string
	Model   string
	BaseURL string // overridden in tests
	HTTP    *http.Client
	Backoff time.Duration // wait before retry n is n*Backoff
}

const overloadedTries = 3 // Gemini's free tier answers 503 "overloaded" often; a quick retry usually gets through

func NewGemini(key, model string) *Gemini {
	tr := &http.Transport{
		Proxy:                 http.ProxyFromEnvironment,
		DialContext:           (&net.Dialer{Timeout: 10 * time.Second}).DialContext,
		TLSHandshakeTimeout:   10 * time.Second,
		ResponseHeaderTimeout: 25 * time.Second, // a stuck connection fails in 25s, not minutes
	}
	return &Gemini{Key: key, Model: model, BaseURL: geminiBase, HTTP: &http.Client{Transport: tr, Timeout: 90 * time.Second}, Backoff: time.Second}
}

type gPart struct {
	Text string `json:"text"`
}
type gContent struct {
	Role  string  `json:"role,omitempty"`
	Parts []gPart `json:"parts"`
}

func (g *Gemini) Stream(ctx context.Context, system string, msgs []Message, emit func(string) error) error {
	contents := make([]gContent, 0, len(msgs))
	for _, m := range msgs {
		role := "user"
		if m.Role == "assistant" {
			role = "model"
		}
		contents = append(contents, gContent{Role: role, Parts: []gPart{{Text: m.Content}}})
	}
	body, err := json.Marshal(map[string]any{
		"systemInstruction": gContent{Parts: []gPart{{Text: system}}},
		"contents":          contents,
		"generationConfig":  map[string]any{"temperature": 0.6, "maxOutputTokens": 1024},
	})
	if err != nil {
		return err
	}
	endpoint := fmt.Sprintf("%s/v1beta/models/%s:streamGenerateContent?alt=sse", strings.TrimRight(g.BaseURL, "/"), url.PathEscape(g.Model))
	var res *http.Response
	for try := 1; ; try++ {
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
		if err != nil {
			return err
		}
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("x-goog-api-key", g.Key) // header, not URL: keys in URLs end up in logs
		res, err = g.HTTP.Do(req)
		if err != nil {
			if ctx.Err() != nil {
				return ctx.Err()
			}
			return errors.New("gemini: request failed") // fixed text: transport errors can embed the URL
		}
		if res.StatusCode != http.StatusServiceUnavailable || try >= overloadedTries {
			break
		}
		res.Body.Close()
		select {
		case <-time.After(time.Duration(try) * g.Backoff):
		case <-ctx.Done():
			return ctx.Err()
		}
	}
	defer res.Body.Close()
	switch {
	case res.StatusCode == http.StatusTooManyRequests:
		return ErrQuota
	case res.StatusCode != http.StatusOK:
		return fmt.Errorf("gemini: status %d", res.StatusCode) // upstream body is dropped: it may echo the conversation
	}

	sc := bufio.NewScanner(res.Body)
	sc.Buffer(make([]byte, 0, 64<<10), 1<<20)
	sent, blocked, cutOff := false, false, false
	for sc.Scan() {
		data, ok := strings.CutPrefix(sc.Text(), "data:")
		if !ok {
			continue // blank separators, ": keep-alive" comments
		}
		var ev struct {
			Candidates []struct {
				Content      gContent `json:"content"`
				FinishReason string   `json:"finishReason"`
			} `json:"candidates"`
			PromptFeedback struct {
				BlockReason string `json:"blockReason"`
			} `json:"promptFeedback"`
		}
		if json.Unmarshal([]byte(strings.TrimSpace(data)), &ev) != nil {
			continue
		}
		if ev.PromptFeedback.BlockReason != "" {
			blocked = true
		}
		for _, c := range ev.Candidates {
			if c.FinishReason == "MAX_TOKENS" {
				cutOff = true
			}
			for _, p := range c.Content.Parts {
				if p.Text == "" {
					continue
				}
				sent = true
				if err := emit(p.Text); err != nil {
					return err
				}
			}
		}
	}
	if err := sc.Err(); err != nil {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		return errors.New("gemini: stream interrupted")
	}
	if sent && cutOff { // the model hit maxOutputTokens: say so instead of leaving a sentence hanging
		return emit(TruncatedNote)
	}
	if !sent {
		if blocked {
			return errors.New("gemini: prompt blocked")
		}
		return errors.New("gemini: empty reply")
	}
	return nil
}
