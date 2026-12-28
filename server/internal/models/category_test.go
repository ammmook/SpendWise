package models

import (
	"strings"
	"testing"
)

func TestCategoryInputValidate(t *testing.T) {
	ok := CategoryInput{Name: "ค่าแมว", Kind: KindExpense, Icon: "bubble-tea"}
	cases := []struct {
		name string
		edit func(*CategoryInput)
		want error
	}{
		{"valid", func(*CategoryInput) {}, nil},
		{"24 Thai letters", func(i *CategoryInput) { i.Name = strings.Repeat("ก", 24) }, nil},
		{"25 letters", func(i *CategoryInput) { i.Name = strings.Repeat("ก", 25) }, ErrInvalid},
		{"blank name", func(i *CategoryInput) { i.Name = "   " }, ErrInvalid},
		{"unknown kind", func(i *CategoryInput) { i.Kind = "transfer" }, ErrInvalid},
		{"no icon", func(i *CategoryInput) { i.Icon = "" }, ErrInvalid},
		{"icon that is a path", func(i *CategoryInput) { i.Icon = "../cat" }, ErrInvalid},
		{"icon with a line break", func(i *CategoryInput) { i.Icon = "cat\n" }, ErrInvalid},
	}
	for _, c := range cases {
		in := ok
		c.edit(&in)
		if got := in.normalized().Validate(); got != c.want {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestSummaryKeepsIconAndCountsSavingsByKey(t *testing.T) {
	saving := tx(KindExpense, SavingKey, 500, 2)
	saving.Category, saving.CategoryIcon = "กองทุนแมว", "cat"
	s := ComputeSummary(2026, 12, []Transaction{saving}, d(2026, 12, 9), nil)
	if s.Savings != 50000 {
		t.Errorf("a renamed saving category must still count as savings, got %d", s.Savings)
	}
	if c := s.ByCategory[0]; c.Name != "กองทุนแมว" || c.Icon != "cat" {
		t.Errorf("category total = %+v", c)
	}
}
