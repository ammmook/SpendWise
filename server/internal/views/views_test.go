package views

import (
	"encoding/json"
	"strings"
	"time"
	"testing"

	"mukky/server/internal/models"
)

func TestProfileOfSalary(t *testing.T) {
	sal := models.Money(3000050)
	b, _ := json.Marshal(ProfileOf(&models.Profile{ID: "u", Salary: &sal}, "a@b.c", nil))
	if !strings.Contains(string(b), `"salary":30000.5`) {
		t.Errorf("salary missing from %s", b)
	}
	b, _ = json.Marshal(ProfileOf(&models.Profile{ID: "u"}, "a@b.c", nil))
	if !strings.Contains(string(b), `"salary":null`) {
		t.Errorf("unset salary should be null: %s", b)
	}
}

func TestTransactionAccountJSON(t *testing.T) {
	base := models.Transaction{ID: "t", Kind: "expense", Date: time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)}
	b, _ := json.Marshal(TransactionOf(base))
	if !strings.Contains(string(b), `"account":null`) {
		t.Errorf("no account should be null: %s", b)
	}
	base.Account = &models.Account{ID: "a1", Name: "เงินสด", Tone: "yellow"}
	b, _ = json.Marshal(TransactionOf(base))
	if !strings.Contains(string(b), `"account":{"id":"a1","name":"เงินสด","tone":"yellow"}`) {
		t.Errorf("account missing: %s", b)
	}
}
