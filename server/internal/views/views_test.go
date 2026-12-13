package views

import (
	"encoding/json"
	"strings"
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
