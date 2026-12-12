package models

import (
	"testing"
	"time"
)

func d(y int, m time.Month, day int) time.Time { return time.Date(y, m, day, 0, 0, 0, 0, time.UTC) }

func tx(kind, key string, baht int64, day int) Transaction {
	return Transaction{ID: key, CategoryID: key, CategoryKey: key, Category: key, Kind: kind, Amount: Money(baht * 100), Date: d(2026, 12, day)}
}

func TestComputeSummaryMatchesDesignRules(t *testing.T) {
	txs := []Transaction{
		tx(KindIncome, "salary", 17000, 1),
		tx(KindIncome, "side", 720, 3),
		tx(KindExpense, "food", 384, 2),
		tx(KindExpense, "saving", 2615, 5),
		tx(KindExpense, "debt", 11414, 6),
	}
	txs[0].TaxWithheld = 15000
	s := ComputeSummary(2026, time.December, txs, d(2026, 12, 9), nil)

	if s.Income != 1772000 || s.Expense != 1441300 {
		t.Fatalf("totals: income=%d expense=%d", s.Income, s.Expense)
	}
	if s.Balance != 330700 {
		t.Errorf("balance = %d", s.Balance)
	}
	if s.Savings != 261500 || s.TaxWithheld != 15000 {
		t.Errorf("savings=%d tax=%d", s.Savings, s.TaxWithheld)
	}
	if s.DaysElapsed != 9 || s.AvgPerDay != Money(160144) { // 14413.00/9 = 1601.44
		t.Errorf("elapsed=%d avg=%d", s.DaysElapsed, s.AvgPerDay)
	}
	if s.SpentPercent != 81.3 {
		t.Errorf("spent%% = %v", s.SpentPercent)
	}
	if len(s.Daily) != 31 || s.ByCategory[0].Key != "debt" {
		t.Errorf("daily=%d top=%s", len(s.Daily), s.ByCategory[0].Key)
	}
}

func TestComputeSummaryEmptyAndFutureMonth(t *testing.T) {
	s := ComputeSummary(2027, time.January, nil, d(2026, 12, 12), nil)
	if s.TransactionCnt != 0 || s.DaysElapsed != 0 || s.AvgPerDay != 0 || s.SpentPercent != 0 {
		t.Fatalf("unexpected: %+v", s)
	}
	if len(s.Daily) != 31 {
		t.Fatalf("daily = %d", len(s.Daily))
	}
}

func TestComputeDayWeekStripStartsSunday(t *testing.T) {
	week := []Transaction{tx(KindExpense, "food", 25, 9), tx(KindIncome, "side", 30, 9), tx(KindExpense, "food", 58, 8)}
	v := ComputeDay(d(2026, 12, 9), d(2026, 12, 12), week, week)
	if v.Week[0].Date.Day() != 6 || v.Week[6].Date.Day() != 12 || !v.Week[6].IsToday {
		t.Fatalf("week: %+v", v.Week)
	}
	if v.Spent != 2500 || v.Income != 3000 || len(v.Items) != 2 {
		t.Errorf("spent=%d income=%d items=%d", v.Spent, v.Income, len(v.Items))
	}
	if !v.Week[2].HasItems || v.Week[4].HasItems { // 8 Dec has items, 10 Dec does not
		t.Errorf("hasItems wrong: %+v", v.Week)
	}
	if v.FoodAvgPerDay != 922 { // 83/9 = 9.22
		t.Errorf("food avg = %d", v.FoodAvgPerDay)
	}
}

func TestValidate(t *testing.T) {
	ok := TransactionInput{CategoryID: "c", Kind: KindExpense, Amount: 8500, Date: d(2026, 12, 12)}
	if err := ok.Validate(); err != nil {
		t.Fatal(err)
	}
	for name, mut := range map[string]func(*TransactionInput){
		"zero amount": func(i *TransactionInput) { i.Amount = 0 },
		"no category": func(i *TransactionInput) { i.CategoryID = "" },
		"bad kind":    func(i *TransactionInput) { i.Kind = "x" },
		"no date":     func(i *TransactionInput) { i.Date = time.Time{} },
	} {
		in := ok
		mut(&in)
		if in.Validate() == nil {
			t.Errorf("%s should be invalid", name)
		}
	}
}
