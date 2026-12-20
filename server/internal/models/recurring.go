package models

import (
	"context"
	"errors"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

// MaxRules is the per-user limit; MaxCatchUp caps how many missed months one rule backfills.
const (
	MaxRules   = 30
	MaxCatchUp = 12
)

type RecurringRule struct {
	ID         string
	Kind       string
	CategoryID string
	AccountID  string // "" = none
	Amount     Money
	Title      string
	Day        int
	NextDue    time.Time
	Active     bool
}

type RecurringInput struct {
	Kind       string
	CategoryID string
	AccountID  string
	Amount     Money
	Title      string
	Day        int
	Active     bool
}

func (in RecurringInput) Validate() error {
	switch {
	case in.Kind != KindExpense && in.Kind != KindIncome:
		return ErrInvalid
	case in.Amount <= 0 || in.Amount > MaxMoney:
		return ErrInvalid
	case in.CategoryID == "":
		return ErrInvalid
	case in.Day < 1 || in.Day > 31:
		return ErrInvalid
	case utf8.RuneCountInString(strings.TrimSpace(in.Title)) > 80:
		return ErrInvalid
	}
	return nil
}

func daysIn(y int, m time.Month) int { return time.Date(y, m+1, 0, 0, 0, 0, 0, time.UTC).Day() }

// onDay is the given day of the month, or the month's last day when it has fewer days (29-31).
func onDay(y int, m time.Month, day int) time.Time {
	if n := daysIn(y, m); day > n {
		day = n
	}
	return time.Date(y, m, day, 0, 0, 0, 0, time.UTC)
}

// NextDue is the first date on or after today that the rule falls on.
func NextDue(day int, today time.Time) time.Time {
	if d := onDay(today.Year(), today.Month(), day); !d.Before(today) {
		return d
	}
	return onDay(today.Year(), today.Month()+1, day)
}

// DueDates lists the dates from next up to and including today (at most the latest MaxCatchUp),
// and the next_due to store afterwards (always after today).
func DueDates(day int, next, today time.Time) (dates []time.Time, newNext time.Time) {
	for !next.After(today) {
		dates = append(dates, next)
		next = onDay(next.Year(), next.Month()+1, day)
	}
	if len(dates) > MaxCatchUp {
		dates = dates[len(dates)-MaxCatchUp:]
	}
	return dates, next
}

const ruleSelect = `select id::text, kind, category_id::text, coalesce(account_id::text,''), (amount*100)::bigint,
  title, day_of_month, next_due, active from money_recurring_rules`

func scanRule(r pgx.Row) (RecurringRule, error) {
	var x RecurringRule
	var a int64
	err := r.Scan(&x.ID, &x.Kind, &x.CategoryID, &x.AccountID, &a, &x.Title, &x.Day, &x.NextDue, &x.Active)
	x.Amount = Money(a)
	return x, err
}

func (s *Store) ListRules(ctx context.Context, userID string) ([]RecurringRule, error) {
	rows, err := s.pool.Query(ctx, ruleSelect+` where user_id=$1 order by created_at, id`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []RecurringRule{}
	for rows.Next() {
		x, err := scanRule(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, x)
	}
	return out, rows.Err()
}

func (s *Store) getRule(ctx context.Context, userID, id string) (*RecurringRule, error) {
	x, err := scanRule(s.pool.QueryRow(ctx, ruleSelect+` where user_id=$1 and id::text=$2`, userID, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &x, nil
}

func (s *Store) CreateRule(ctx context.Context, userID string, in RecurringInput, today time.Time) (*RecurringRule, error) {
	if err := in.Validate(); err != nil {
		return nil, err
	}
	acc, err := s.accountRef(ctx, userID, in.AccountID)
	if err != nil {
		return nil, err
	}
	var id string
	// the count check and insert are one statement; the profile row lock serialises concurrent creates
	err = s.pool.QueryRow(ctx, `
	  with p as (select id from money_profiles where id=$1 for update)
	  insert into money_recurring_rules (user_id, kind, category_id, account_id, amount, title, day_of_month, next_due, active)
	  select p.id, $3, c.id, $4::uuid, $5::bigint/100.0, $6, $7, $8, $9
	  from p, money_categories c
	  where c.id::text=$2 and c.kind=$3 and (c.user_id is null or c.user_id=$1)
	    and (select count(*) from money_recurring_rules where user_id=$1) < $10
	  returning id::text`,
		userID, in.CategoryID, in.Kind, acc, int64(in.Amount), strings.TrimSpace(in.Title), in.Day,
		NextDue(in.Day, today), in.Active, MaxRules).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvalid // category missing, kind mismatch or limit reached
	}
	if err != nil {
		return nil, err
	}
	return s.getRule(ctx, userID, id)
}

// UpdateRule replaces the rule's fields. It only affects future entries; a new day or a
// re-activation recomputes next_due from today so nothing is backfilled for the paused time.
func (s *Store) UpdateRule(ctx context.Context, userID, id string, in RecurringInput, today time.Time) (*RecurringRule, error) {
	if err := in.Validate(); err != nil {
		return nil, err
	}
	acc, err := s.accountRef(ctx, userID, in.AccountID)
	if err != nil {
		return nil, err
	}
	tag, err := s.pool.Exec(ctx, `
	  update money_recurring_rules r set kind=$4, category_id=c.id, account_id=$5::uuid, amount=$6::bigint/100.0,
	         title=$7, day_of_month=$8, active=$9,
	         next_due = case when r.day_of_month <> $8 or (not r.active and $9) then $10::date else r.next_due end
	  from money_categories c
	  where r.user_id=$1 and r.id::text=$2 and c.id::text=$3 and c.kind=$4 and (c.user_id is null or c.user_id=$1)`,
		userID, id, in.CategoryID, in.Kind, acc, int64(in.Amount), strings.TrimSpace(in.Title), in.Day, in.Active,
		NextDue(in.Day, today))
	if err != nil {
		return nil, err
	}
	if tag.RowsAffected() == 0 {
		return nil, ErrNotFound
	}
	return s.getRule(ctx, userID, id)
}

func (s *Store) DeleteRule(ctx context.Context, userID, id string) error {
	tag, err := s.pool.Exec(ctx, `delete from money_recurring_rules where user_id=$1 and id::text=$2`, userID, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// GenerateRecurring creates the transactions for every active rule that is due and moves next_due
// forward, in one DB transaction (rows are locked, so concurrent or repeated calls never duplicate).
// It returns how many transactions were created.
func (s *Store) GenerateRecurring(ctx context.Context, userID string, today time.Time) (int, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx) //nolint:errcheck
	rows, err := tx.Query(ctx, ruleSelect+` where user_id=$1 and active and next_due <= $2 order by created_at, id for update`, userID, today)
	if err != nil {
		return 0, err
	}
	var due []RecurringRule
	for rows.Next() {
		x, err := scanRule(rows)
		if err != nil {
			rows.Close()
			return 0, err
		}
		due = append(due, x)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return 0, err
	}
	created := 0
	for _, r := range due {
		dates, next := DueDates(r.Day, r.NextDue, today)
		for _, d := range dates {
			tag, err := tx.Exec(ctx, `
			  insert into money_transactions (user_id, category_id, kind, amount, title, occurred_on, account_id)
			  values ($1,$2,$3,$4::bigint/100.0,$5,$6,nullif($7,'')::uuid)`,
				userID, r.CategoryID, r.Kind, int64(r.Amount), r.Title, d, r.AccountID)
			if err != nil {
				return 0, err
			}
			created += int(tag.RowsAffected())
		}
		if _, err := tx.Exec(ctx, `update money_recurring_rules set next_due=$2 where id::text=$1`, r.ID, next); err != nil {
			return 0, err
		}
	}
	return created, tx.Commit(ctx)
}
