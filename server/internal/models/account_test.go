package models

import (
	"context"
	"errors"
	"strings"
	"testing"
)

func TestAccountInputValidate(t *testing.T) {
	ok := AccountInput{Name: "เงินสด", Tone: "yellow"}
	if err := ok.Validate(); err != nil {
		t.Fatalf("valid input rejected: %v", err)
	}
	for name, in := range map[string]AccountInput{
		"empty name":   {Name: "", Tone: "mint"},
		"too long":     {Name: strings.Repeat("ก", 25), Tone: "mint"},
		"unknown tone": {Name: "x", Tone: "red"},
	} {
		if err := in.Validate(); !errors.Is(err, ErrInvalid) {
			t.Errorf("%s: want ErrInvalid, got %v", name, err)
		}
	}
}

func TestCreateAndUpdateAccountRejectBadInputBeforeDB(t *testing.T) {
	s := &Store{} // validation fails before the pool is touched
	ctx := context.Background()
	if _, err := s.CreateAccount(ctx, "u", AccountInput{Name: "   ", Tone: "pink"}); !errors.Is(err, ErrInvalid) {
		t.Errorf("blank name: got %v", err)
	}
	empty := "  "
	bad := "red"
	good := "ok"
	for name, p := range map[string]AccountPatch{
		"nothing":    {},
		"blank name": {Name: &empty},
		"bad tone":   {Name: &good, Tone: &bad},
	} {
		if _, err := s.UpdateAccount(ctx, "u", "id", p); !errors.Is(err, ErrInvalid) {
			t.Errorf("%s: got %v", name, err)
		}
	}
}
