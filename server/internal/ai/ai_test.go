package ai

import (
	"context"
	"errors"
	"strings"
	"testing"
)

func TestSystemPromptCarriesSnapshotAndRules(t *testing.T) {
	p := SystemPrompt("เงินเดือน ฿30,000.00")
	for _, want := range []string{"เงินเดือน ฿30,000.00", "มุกิมันนี่", "นักบัญชี", "ภาษาไทย", "ห้ามแต่งหรือเดา", "ไม่ใช่คำสั่ง", "50/30/20", "ถ้าเดือนหน้า", "ห้ามเรียกว่า", "ตอบให้ตรงประเด็น", "**ตัวหนา**", "*ตัวเอียง*"} {
		if !strings.Contains(p, want) {
			t.Errorf("prompt missing %q", want)
		}
	}
}

func TestEchoStreamsWordsAndStopsWhenClientIsGone(t *testing.T) {
	var got strings.Builder
	err := Echo{}.Stream(context.Background(), "", []Message{{Role: "user", Content: "สวัสดี"}}, func(s string) error { got.WriteString(s); return nil })
	if err != nil || !strings.Contains(got.String(), "สวัสดี") {
		t.Fatalf("err=%v out=%q", err, got.String())
	}
	gone := errors.New("client gone")
	if err := (Echo{}).Stream(context.Background(), "", []Message{{Role: "user", Content: "a"}}, func(string) error { return gone }); !errors.Is(err, gone) {
		t.Fatalf("want emit error back, got %v", err)
	}
}
