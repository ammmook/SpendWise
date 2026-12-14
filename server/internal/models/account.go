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
	ID   string
	Name string
	Tone string
}

type AccountInput struct {
	Name string
	Tone string
}

func (in AccountInput) normalized() AccountInput {
	in.Name = strings.TrimSpace(in.Name)
	return in
}

func (in AccountInput) Validate() error {
	n := utf8.RuneCountInString(in.Name)
	if n < 1 || n > 24 || !validTone(in.Tone) {
		return ErrInvalid
	}
	return nil
}

// ListAccounts returns the user's accounts, creating the two default ones the first time.
func (s *Store) ListAccounts(ctx context.Context, userID string) ([]Account, error) {
	if err := s.seedAccounts(ctx, userID); err != nil {
		return nil, err
	}
	rows, err := s.pool.Query(ctx,
		`select id::text, name, tone from accounts where user_id=$1 order by sort_order, created_at, id`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Account{}
	for rows.Next() {
		var a Account
		if err := rows.Scan(&a.ID, &a.Name, &a.Tone); err != nil {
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
	tag, err := tx.Exec(ctx, `update profiles set accounts_seeded=true where id=$1 and not accounts_seeded`, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 1 {
		if _, err := tx.Exec(ctx, `
		  insert into accounts (user_id, name, tone, sort_order)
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
	var a Account
	// the count check and insert are one statement; the profile row lock serialises concurrent creates
	err := s.pool.QueryRow(ctx, `
	  with p as (select id from profiles where id=$1 for update)
	  insert into accounts (user_id, name, tone, sort_order)
	  select p.id, $2, $3, coalesce((select max(sort_order) from accounts where user_id=$1), 0) + 1 from p
	  where (select count(*) from accounts where user_id=$1) < $4
	  returning id::text, name, tone`, userID, in.Name, in.Tone, MaxAccounts).Scan(&a.ID, &a.Name, &a.Tone)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvalid // limit reached (or profile missing)
	}
	if err != nil {
		return nil, err
	}
	return &a, nil
}

// AccountPatch changes only the fields that are set.
type AccountPatch struct{ Name, Tone *string }

func (s *Store) UpdateAccount(ctx context.Context, userID, id string, in AccountPatch) (*Account, error) {
	if in.Name == nil && in.Tone == nil {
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
	var a Account
	err := s.pool.QueryRow(ctx, `
	  update accounts set name=coalesce($3,name), tone=coalesce($4,tone)
	  where user_id=$1 and id::text=$2 returning id::text, name, tone`,
		userID, id, in.Name, in.Tone).Scan(&a.ID, &a.Name, &a.Tone)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (s *Store) DeleteAccount(ctx context.Context, userID, id string) error {
	tag, err := s.pool.Exec(ctx, `delete from accounts where user_id=$1 and id::text=$2`, userID, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}
