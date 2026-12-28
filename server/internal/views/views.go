// Package views shapes models into JSON responses (the "V" of MVC for an API).
package views

import (
	"time"

	"mukky/server/internal/models"
)

const dateLayout = "2006-01-02"

func FormatDate(t time.Time) string { return t.Format(dateLayout) }

type Category struct {
	ID   string `json:"id"`
	Key  string `json:"key"`
	Name string `json:"name"`
	Kind string `json:"kind"`
	Icon string `json:"icon"`
}

// CategoryFull is a category as the /categories endpoints return it, with what the user may do to it.
type CategoryFull struct {
	Category
	Custom bool `json:"custom"` // the user's own: can be deleted
	Edited bool `json:"edited"` // a changed default: can be reset
}

func CategoryFullOf(c models.Category) CategoryFull {
	return CategoryFull{Category: Category{ID: c.ID, Key: c.Key, Name: c.Name, Kind: c.Kind, Icon: c.Icon}, Custom: c.Custom, Edited: c.Edited}
}

type Account struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Tone string `json:"tone"`
}

func AccountOf(a models.Account) Account { return Account{ID: a.ID, Name: a.Name, Tone: a.Tone} }

// AccountFull is an account as the /accounts endpoints return it, with its money.
type AccountFull struct {
	Account
	OpeningBalance float64 `json:"openingBalance"`
	Balance        float64 `json:"balance"`
}

func AccountFullOf(a models.Account) AccountFull {
	return AccountFull{Account: AccountOf(a), OpeningBalance: a.OpeningBalance.Baht(), Balance: a.Balance.Baht()}
}

func Accounts(as []models.Account) []AccountFull {
	out := make([]AccountFull, 0, len(as))
	for _, a := range as {
		out = append(out, AccountFullOf(a))
	}
	return out
}

type Transfer struct {
	ID     string  `json:"id"`
	From   string  `json:"from"`
	To     string  `json:"to"`
	Amount float64 `json:"amount"`
	Note   string  `json:"note"`
	Date   string  `json:"date"`
}

func TransferOf(t models.Transfer) Transfer {
	return Transfer{ID: t.ID, From: t.From, To: t.To, Amount: t.Amount.Baht(), Note: t.Note, Date: FormatDate(t.Date)}
}

func Transfers(ts []models.Transfer) []Transfer {
	out := make([]Transfer, 0, len(ts))
	for _, t := range ts {
		out = append(out, TransferOf(t))
	}
	return out
}

type Transaction struct {
	ID          string   `json:"id"`
	Kind        string   `json:"kind"`
	Amount      float64  `json:"amount"`
	Title       string   `json:"title"`
	Date        string   `json:"date"`
	Category    Category `json:"category"`
	Account     *Account `json:"account"`
}

type Profile struct {
	ID            string   `json:"id"`
	DisplayName   string   `json:"displayName"`
	Email         string   `json:"email"`
	MonthlyBudget *float64 `json:"monthlyBudget"`
	Salary        *float64 `json:"salary"`
	Stats         *Stats   `json:"stats,omitempty"`
}

type Stats struct {
	TransactionsThisMonth int `json:"transactionsThisMonth"`
	DaysRecorded          int `json:"daysRecorded"`
}

func Categories(cs []models.Category) []CategoryFull {
	out := make([]CategoryFull, 0, len(cs))
	for _, c := range cs {
		out = append(out, CategoryFullOf(c))
	}
	return out
}

func TransactionOf(t models.Transaction) Transaction {
	var acc *Account
	if t.Account != nil {
		a := AccountOf(*t.Account)
		acc = &a
	}
	return Transaction{
		Account: acc,
		ID: t.ID, Kind: t.Kind, Amount: t.Amount.Baht(), Title: t.Title,
		Date:     FormatDate(t.Date),
		Category: Category{ID: t.CategoryID, Key: t.CategoryKey, Name: t.Category, Kind: t.Kind, Icon: t.CategoryIcon},
	}
}

func Transactions(ts []models.Transaction) []Transaction {
	out := make([]Transaction, 0, len(ts))
	for _, t := range ts {
		out = append(out, TransactionOf(t))
	}
	return out
}

func ProfileOf(p *models.Profile, email string, st *Stats) Profile {
	var b *float64
	if p.MonthlyBudget != nil {
		v := p.MonthlyBudget.Baht()
		b = &v
	}
	var sal *float64
	if p.Salary != nil {
		v := p.Salary.Baht()
		sal = &v
	}
	return Profile{ID: p.ID, DisplayName: p.DisplayName, Email: email, MonthlyBudget: b, Salary: sal, Stats: st}
}

type CategoryTotal struct {
	Category Category `json:"category"`
	Total    float64  `json:"total"`
	Percent  float64  `json:"percent"`
}

type DayTotal struct {
	Date    string  `json:"date"`
	Expense float64 `json:"expense"`
	Income  float64 `json:"income"`
}

type MonthSummary struct {
	Month        string          `json:"month"`
	Empty        bool            `json:"empty"`
	Income       float64         `json:"income"`
	Expense      float64         `json:"expense"`
	Balance      float64         `json:"balance"`
	Savings      float64         `json:"savings"`
	SpentPercent float64         `json:"spentPercent"`
	AvgPerDay    float64         `json:"avgPerDay"`
	DaysElapsed  int             `json:"daysElapsed"`
	Budget       *float64        `json:"budget"`
	ByCategory   []CategoryTotal `json:"byCategory"`
	Daily        []DayTotal      `json:"daily"`
}

func MonthSummaryOf(s models.MonthSummary) MonthSummary {
	out := MonthSummary{
		Month:  time.Date(s.Year, time.Month(s.Month), 1, 0, 0, 0, 0, time.UTC).Format("2006-01"),
		Empty:  s.TransactionCnt == 0,
		Income: s.Income.Baht(), Expense: s.Expense.Baht(), Balance: s.Balance.Baht(),
		Savings: s.Savings.Baht(),
		SpentPercent: s.SpentPercent, AvgPerDay: s.AvgPerDay.Baht(), DaysElapsed: s.DaysElapsed,
		ByCategory: []CategoryTotal{}, Daily: []DayTotal{},
	}
	if s.Budget != nil {
		b := s.Budget.Baht()
		out.Budget = &b
	}
	for _, c := range s.ByCategory {
		pct := 0.0
		if s.Expense > 0 {
			pct = float64(int64(float64(c.Total)/float64(s.Expense)*1000+0.5)) / 10
		}
		out.ByCategory = append(out.ByCategory, CategoryTotal{
			Category: Category{ID: c.CategoryID, Key: c.Key, Name: c.Name, Kind: models.KindExpense, Icon: c.Icon},
			Total:    c.Total.Baht(), Percent: pct,
		})
	}
	for _, d := range s.Daily {
		out.Daily = append(out.Daily, DayTotal{Date: FormatDate(d.Date), Expense: d.Expense.Baht(), Income: d.Income.Baht()})
	}
	return out
}

type WeekDay struct {
	Date     string `json:"date"`
	HasItems bool   `json:"hasItems"`
	IsToday  bool   `json:"isToday"`
}

type Day struct {
	Date          string        `json:"date"`
	Spent         float64       `json:"spent"`
	Income        float64       `json:"income"`
	FoodAvgPerDay float64       `json:"foodAvgPerDay"`
	MonthBalance  float64       `json:"monthBalance"`
	Week          []WeekDay     `json:"week"`
	Items         []Transaction `json:"items"`
}

func DayOf(d models.DayView) Day {
	out := Day{
		Date: FormatDate(d.Date), Spent: d.Spent.Baht(), Income: d.Income.Baht(),
		FoodAvgPerDay: d.FoodAvgPerDay.Baht(), MonthBalance: d.MonthBalance.Baht(),
		Items: Transactions(d.Items), Week: []WeekDay{},
	}
	for _, w := range d.Week {
		out.Week = append(out.Week, WeekDay{Date: FormatDate(w.Date), HasItems: w.HasItems, IsToday: w.IsToday})
	}
	return out
}

type ErrorBody struct {
	Error   string `json:"error"`
	Message string `json:"message"`
}

type Rule struct {
	ID         string  `json:"id"`
	Kind       string  `json:"kind"`
	Amount     float64 `json:"amount"`
	Title      string  `json:"title"`
	CategoryID string  `json:"categoryId"`
	AccountID  string  `json:"accountId"` // "" = no account
	Day        int     `json:"day"`
	NextDue    string  `json:"nextDue"`
	Active     bool    `json:"active"`
}

func RuleOf(r models.RecurringRule) Rule {
	return Rule{ID: r.ID, Kind: r.Kind, Amount: r.Amount.Baht(), Title: r.Title, CategoryID: r.CategoryID,
		AccountID: r.AccountID, Day: r.Day, NextDue: FormatDate(r.NextDue), Active: r.Active}
}

func Rules(rs []models.RecurringRule) []Rule {
	out := make([]Rule, 0, len(rs))
	for _, r := range rs {
		out = append(out, RuleOf(r))
	}
	return out
}
