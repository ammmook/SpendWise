package models

import (
	"errors"
	"testing"
	"time"
)

func dt(y int, m time.Month, day int) time.Time { return time.Date(y, m, day, 0, 0, 0, 0, time.UTC) }

func TestNextDue(t *testing.T) {
	cases := []struct {
		day   int
		today time.Time
		want  time.Time
	}{
		{15, dt(2026, 12, 14), dt(2026, 12, 15)},
		{14, dt(2026, 12, 14), dt(2026, 12, 14)}, // today counts
		{10, dt(2026, 12, 14), dt(2027, 1, 10)},
		{31, dt(2026, 2, 5), dt(2026, 2, 28)},
		{31, dt(2026, 2, 28), dt(2026, 2, 28)},
		{30, dt(2028, 2, 29), dt(2028, 2, 29)}, // leap year
		{31, dt(2026, 4, 30), dt(2026, 4, 30)},
		{5, dt(2026, 12, 31), dt(2027, 1, 5)},
	}
	for _, c := range cases {
		if got := NextDue(c.day, c.today); !got.Equal(c.want) {
			t.Errorf("NextDue(%d,%v)=%v want %v", c.day, c.today, got, c.want)
		}
	}
}

func TestDueDates(t *testing.T) {
	// nothing due yet
	if ds, n := DueDates(15, dt(2026, 12, 15), dt(2026, 12, 14)); len(ds) != 0 || !n.Equal(dt(2026, 12, 15)) {
		t.Errorf("not due: %v %v", ds, n)
	}
	// due today: one entry, next month; calling again with the new next creates nothing (idempotent)
	ds, n := DueDates(15, dt(2026, 12, 15), dt(2026, 12, 15))
	if len(ds) != 1 || !n.Equal(dt(2027, 1, 15)) {
		t.Fatalf("due today: %v %v", ds, n)
	}
	if ds2, _ := DueDates(15, n, dt(2026, 12, 15)); len(ds2) != 0 {
		t.Errorf("repeat call created %v", ds2)
	}
	// day 31 steps through short months and returns to 31 afterwards
	ds, n = DueDates(31, dt(2026, 1, 31), dt(2026, 4, 30))
	want := []time.Time{dt(2026, 1, 31), dt(2026, 2, 28), dt(2026, 3, 31), dt(2026, 4, 30)}
	if len(ds) != 4 {
		t.Fatalf("got %v", ds)
	}
	for i := range want {
		if !ds[i].Equal(want[i]) {
			t.Errorf("date %d = %v want %v", i, ds[i], want[i])
		}
	}
	if !n.Equal(dt(2026, 5, 31)) {
		t.Errorf("next = %v", n)
	}
	// long gap: only the latest 12 are kept, next is still in the future
	ds, n = DueDates(1, dt(2020, 1, 1), dt(2026, 12, 14))
	if len(ds) != MaxCatchUp || !ds[len(ds)-1].Equal(dt(2026, 12, 1)) || !ds[0].Equal(dt(2026, 1, 1)) || !n.Equal(dt(2027, 1, 1)) {
		t.Errorf("catch-up: first=%v last=%v n=%v len=%d", ds[0], ds[len(ds)-1], n, len(ds))
	}
}

func TestRecurringInputValidate(t *testing.T) {
	ok := RecurringInput{Kind: KindExpense, CategoryID: "c", Amount: 1000, Day: 31, Active: true}
	if err := ok.Validate(); err != nil {
		t.Fatalf("valid rejected: %v", err)
	}
	for name, in := range map[string]RecurringInput{
		"day 0":       {Kind: KindExpense, CategoryID: "c", Amount: 1, Day: 0},
		"day 32":      {Kind: KindExpense, CategoryID: "c", Amount: 1, Day: 32},
		"no amount":   {Kind: KindExpense, CategoryID: "c", Day: 1},
		"bad kind":    {Kind: "x", CategoryID: "c", Amount: 1, Day: 1},
		"no category": {Kind: KindIncome, Amount: 1, Day: 1},
	} {
		if err := in.Validate(); !errors.Is(err, ErrInvalid) {
			t.Errorf("%s: %v", name, err)
		}
	}
}
