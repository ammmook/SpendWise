package models

import (
	"context"
	"errors"
	"sort"
	"time"
)

type CategoryTotal struct {
	CategoryID string
	Key        string
	Icon       string
	Name       string
	Total      Money
}

type DayTotal struct {
	Date    time.Time
	Expense Money
	Income  Money
}

type MonthSummary struct {
	Year, Month    int
	DaysElapsed    int
	Income         Money
	Expense        Money
	Balance        Money
	Savings        Money
	SpentPercent   float64 // expense / income * 100, 0 when no income
	AvgPerDay      Money
	Budget         *Money
	ByCategory     []CategoryTotal // expense only, largest first
	Daily          []DayTotal      // every day of the month
	TransactionCnt int
}

// MonthRange returns first and last calendar day for a month.
func MonthRange(year int, month time.Month) (time.Time, time.Time) {
	from := time.Date(year, month, 1, 0, 0, 0, 0, time.UTC)
	return from, from.AddDate(0, 1, -1)
}

// ComputeSummary is pure so it can be unit-tested without a database.
// today decides how many days of the month count towards the daily average.
func ComputeSummary(year int, month time.Month, txs []Transaction, today time.Time, budget *Money) MonthSummary {
	from, to := MonthRange(year, month)
	s := MonthSummary{Year: year, Month: int(month), Budget: budget, TransactionCnt: len(txs)}

	switch {
	case today.Before(from):
		s.DaysElapsed = 0
	case today.After(to):
		s.DaysElapsed = to.Day()
	default:
		s.DaysElapsed = today.Day()
	}

	daily := make([]DayTotal, to.Day())
	for i := range daily {
		daily[i].Date = from.AddDate(0, 0, i)
	}
	cats := map[string]*CategoryTotal{}
	for _, t := range txs {
		d := t.Date.Day() - 1
		if d < 0 || d >= len(daily) {
			continue
		}
		switch t.Kind {
		case KindIncome:
			s.Income += t.Amount
			daily[d].Income += t.Amount
		case KindExpense:
			s.Expense += t.Amount
			daily[d].Expense += t.Amount
			if t.CategoryKey == SavingKey {
				s.Savings += t.Amount
			}
			c := cats[t.CategoryID]
			if c == nil {
				c = &CategoryTotal{CategoryID: t.CategoryID, Key: t.CategoryKey, Icon: t.CategoryIcon, Name: t.Category}
				cats[t.CategoryID] = c
			}
			c.Total += t.Amount
		}
	}
	s.Balance = s.Income - s.Expense
	if s.Income > 0 {
		s.SpentPercent = round1(float64(s.Expense) / float64(s.Income) * 100)
	}
	if s.DaysElapsed > 0 {
		s.AvgPerDay = Money((int64(s.Expense)*2 + int64(s.DaysElapsed)) / (2 * int64(s.DaysElapsed))) // round half up
	}
	for _, c := range cats {
		s.ByCategory = append(s.ByCategory, *c)
	}
	sort.Slice(s.ByCategory, func(i, j int) bool { return s.ByCategory[i].Total > s.ByCategory[j].Total })
	s.Daily = daily
	return s
}

func round1(f float64) float64 { return float64(int64(f*10+0.5)) / 10 }

func (s *Store) MonthSummary(ctx context.Context, userID string, year int, month time.Month, today time.Time) (MonthSummary, error) {
	from, to := MonthRange(year, month)
	txs, err := s.ListTransactions(ctx, userID, TxFilter{From: from, To: to})
	if err != nil {
		return MonthSummary{}, err
	}
	p, err := s.GetProfile(ctx, userID)
	var budget *Money
	switch {
	case err == nil:
		budget = p.MonthlyBudget
	case !errors.Is(err, ErrNotFound): // no profile row yet is fine (no budget); a database error is not
		return MonthSummary{}, err
	}
	return ComputeSummary(year, month, txs, today, budget), nil
}

// DayView backs the "รายวัน" screen.
type DayView struct {
	Date          time.Time
	Items         []Transaction
	Spent, Income Money
	FoodAvgPerDay Money
	Week          []WeekDay
	MonthBalance  Money
}

type WeekDay struct {
	Date     time.Time
	HasItems bool
	IsToday  bool
}

func ComputeDay(date, today time.Time, weekTxs, monthTxs []Transaction) DayView {
	v := DayView{Date: date, Items: []Transaction{}}
	for _, t := range weekTxs {
		if t.Date.Equal(date) {
			v.Items = append(v.Items, t)
			if t.Kind == KindIncome {
				v.Income += t.Amount
			} else {
				v.Spent += t.Amount
			}
		}
	}
	var food, income, expense Money
	for _, t := range monthTxs {
		if t.Kind == KindIncome {
			income += t.Amount
		} else {
			expense += t.Amount
			if t.CategoryKey == FoodKey && !t.Date.After(date) {
				food += t.Amount
			}
		}
	}
	v.MonthBalance = income - expense
	if d := int64(date.Day()); d > 0 {
		v.FoodAvgPerDay = Money((int64(food)*2 + d) / (2 * d))
	}
	start := date.AddDate(0, 0, -int(date.Weekday())) // Sunday first, matching the design
	for i := 0; i < 7; i++ {
		d := start.AddDate(0, 0, i)
		w := WeekDay{Date: d, IsToday: d.Equal(today)}
		for _, t := range weekTxs {
			if t.Date.Equal(d) {
				w.HasItems = true
				break
			}
		}
		v.Week = append(v.Week, w)
	}
	return v
}

func (s *Store) Day(ctx context.Context, userID string, date, today time.Time) (DayView, error) {
	ws := date.AddDate(0, 0, -int(date.Weekday()))
	week, err := s.ListTransactions(ctx, userID, TxFilter{From: ws, To: ws.AddDate(0, 0, 6)})
	if err != nil {
		return DayView{}, err
	}
	from, to := MonthRange(date.Year(), date.Month())
	month, err := s.ListTransactions(ctx, userID, TxFilter{From: from, To: to})
	if err != nil {
		return DayView{}, err
	}
	return ComputeDay(date, today, week, month), nil
}
