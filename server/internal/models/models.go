// Package models holds domain types and all database access (the "M" of MVC).
package models

import (
	"errors"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound = errors.New("not found")
	ErrInvalid  = errors.New("invalid input")
)

// Money is stored as satang (1/100 baht) to avoid float drift.
type Money int64

// MaxMoney matches the numeric(12,2) columns (in satang).
const MaxMoney Money = 999_999_999_999

func (m Money) Baht() float64 { return float64(m) / 100 }

const (
	KindExpense = "expense"
	KindIncome  = "income"
	// SavingKey is the default category counted as "เงินออม" in the monthly summary.
	SavingKey = "saving"
	FoodKey   = "food"
)

// Store bundles the repositories so controllers depend on one handle.
type Store struct{ pool *pgxpool.Pool }

func NewStore(p *pgxpool.Pool) *Store { return &Store{pool: p} }

// Bangkok is the app's calendar timezone.
var Bangkok = func() *time.Location {
	l, err := time.LoadLocation("Asia/Bangkok")
	if err != nil {
		return time.FixedZone("ICT", 7*3600)
	}
	return l
}()
