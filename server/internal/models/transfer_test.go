package models

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"
)

func TestTransferInputValidate(t *testing.T) {
	d := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	ok := TransferInput{From: "a", To: "b", Amount: 5000, Date: d}
	if err := ok.Validate(); err != nil {
		t.Fatalf("valid input rejected: %v", err)
	}
	for name, in := range map[string]TransferInput{
		"same account": {From: "a", To: "a", Amount: 1, Date: d},
		"no source":    {To: "b", Amount: 1, Date: d},
		"zero":         {From: "a", To: "b", Amount: 0, Date: d},
		"negative":     {From: "a", To: "b", Amount: -1, Date: d},
		"too big":      {From: "a", To: "b", Amount: MaxMoney + 1, Date: d},
		"no date":      {From: "a", To: "b", Amount: 1},
		"long note":    {From: "a", To: "b", Amount: 1, Date: d, Note: strings.Repeat("ก", 81)},
	} {
		if err := in.Validate(); !errors.Is(err, ErrInvalid) {
			t.Errorf("%s: want ErrInvalid, got %v", name, err)
		}
	}
	if _, err := (&Store{}).CreateTransfer(context.Background(), "u", TransferInput{}); !errors.Is(err, ErrInvalid) {
		t.Errorf("empty input should fail before the DB: %v", err)
	}
}

func TestOpeningBalanceRange(t *testing.T) {
	if err := (AccountInput{Name: "x", Tone: "mint", OpeningBalance: -5000}).Validate(); err != nil {
		t.Errorf("negative opening (credit card) should be allowed: %v", err)
	}
	if err := (AccountInput{Name: "x", Tone: "mint", OpeningBalance: MaxMoney + 1}).Validate(); !errors.Is(err, ErrInvalid) {
		t.Errorf("too large opening accepted: %v", err)
	}
}
