package models

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

// MaxAccounts is the per-user limit.
const MaxAccounts = 10

var Tones = []string{"yellow", "mint", "pink", "sky", "violet", "orange"}

func validTone(t string) bool {
	for _, v := range Tones {
		if v == t {
			return true
		}
	}
	return false
}

type Account struct {
	ID             string
	Name           string
	Tone           string
	OpeningBalance Money
	Balance        Money // opening + income - expense + transfers in - transfers out (only set by the account queries)
}

type AccountInput struct {
	Name           string
	Tone           string
	OpeningBalance Money
}

func validOpening(m Money) bool { return m >= -MaxMoney && m <= MaxMoney }

// accSelect adds the live balance; transactions without an account count for no account.
const accSelect = `
  select a.id::text, a.name, a.tone, (a.opening_balance*100)::bigint,
    ((a.opening_balance
      + coalesce((select sum(case when t.kind='income' then t.amount else -t.amount end) from money_transactions t where t.account_id=a.id), 0)
      + coalesce((select sum(x.amount) from money_transfers x where x.to_account=a.id), 0)
      - coalesce((select sum(x.amount) from money_transfers x where x.from_account=a.id), 0)) * 100)::bigint
  from money_accounts a`

func scanAccount(r pgx.Row) (Account, error) {
	var a Account
	var open, bal int64
	err := r.Scan(&a.ID, &a.Name, &a.Tone, &open, &bal)
	a.OpeningBalance, a.Balance = Money(open), Money(bal)
	return a, err
}

func (s *Store) getAccount(ctx context.Context, userID, id string) (*Account, error) {
	a, err := scanAccount(s.pool.QueryRow(ctx, accSelect+` where a.user_id=$1 and a.id::text=$2`, userID, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (in AccountInput) normalized() AccountInput {
	in.Name = strings.TrimSpace(in.Name)
	return in
}

func (in AccountInput) Validate() error {
	n := utf8.RuneCountInString(in.Name)
	if n < 1 || n > 24 || !validTone(in.Tone) || !validOpening(in.OpeningBalance) {
		return ErrInvalid
	}
	return nil
}

// ListAccounts returns the user's accounts, creating the two default ones the first time.
func (s *Store) ListAccounts(ctx context.Context, userID string) ([]Account, error) {
	if err := s.seedAccounts(ctx, userID); err != nil {
		return nil, err
	}
	rows, err := s.pool.Query(ctx, accSelect+` where a.user_id=$1 order by a.sort_order, a.created_at, a.id`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Account{}
	for rows.Next() {
		a, err := scanAccount(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, rows.Err()
}

func (s *Store) seedAccounts(ctx context.Context, userID string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx) //nolint:errcheck
	// the flag flips exactly once, so concurrent first calls cannot seed twice
	tag, err := tx.Exec(ctx, `update money_profiles set accounts_seeded=true where id=$1 and not accounts_seeded`, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 1 {
		if _, err := tx.Exec(ctx, `
		  insert into money_accounts (user_id, name, tone, sort_order)
		  values ($1,'เงินสด','yellow',1), ($1,'บัญชีธนาคาร','mint',2)`, userID); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func (s *Store) CreateAccount(ctx context.Context, userID string, in AccountInput) (*Account, error) {
	in = in.normalized()
	if err := in.Validate(); err != nil {
		return nil, err
	}
	var id string
	// the count check and insert are one statement; the profile row lock serialises concurrent creates
	err := s.pool.QueryRow(ctx, `
	  with p as (select id from money_profiles where id=$1 for update)
	  insert into money_accounts (user_id, name, tone, sort_order, opening_balance)
	  select p.id, $2, $3, coalesce((select max(sort_order) from money_accounts where user_id=$1), 0) + 1, $5::bigint/100.0 from p
	  where (select count(*) from money_accounts where user_id=$1) < $4
	  returning id::text`, userID, in.Name, in.Tone, MaxAccounts, int64(in.OpeningBalance)).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvalid // limit reached (or profile missing)
	}
	if err != nil {
		return nil, err
	}
	return s.getAccount(ctx, userID, id)
}

// AccountPatch changes only the fields that are set.
type AccountPatch struct {
	Name, Tone     *string
	OpeningBalance *Money
}

func (s *Store) UpdateAccount(ctx context.Context, userID, id string, in AccountPatch) (*Account, error) {
	if in.Name == nil && in.Tone == nil && in.OpeningBalance == nil {
		return nil, ErrInvalid
	}
	if in.Name != nil {
		n := strings.TrimSpace(*in.Name)
		if c := utf8.RuneCountInString(n); c < 1 || c > 24 {
			return nil, ErrInvalid
		}
		in.Name = &n
	}
	if in.Tone != nil && !validTone(*in.Tone) {
		return nil, ErrInvalid
	}
	if in.OpeningBalance != nil && !validOpening(*in.OpeningBalance) {
		return nil, ErrInvalid
	}
	var open *int64
	if in.OpeningBalance != nil {
		v := int64(*in.OpeningBalance)
		open = &v
	}
	tag, err := s.pool.Exec(ctx, `
	  update money_accounts set name=coalesce($3,name), tone=coalesce($4,tone),
	         opening_balance=case when $5::bigint is not null then $5::bigint/100.0 else opening_balance end
	  where user_id=$1 and id::text=$2`, userID, id, in.Name, in.Tone, open)
	if err != nil {
		return nil, err
	}
	if tag.RowsAffected() == 0 {
		return nil, ErrNotFound
	}
	return s.getAccount(ctx, userID, id)
}

func (s *Store) DeleteAccount(ctx context.Context, userID, id string) error {
	tag, err := s.pool.Exec(ctx, `delete from money_accounts where user_id=$1 and id::text=$2`, userID, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}
