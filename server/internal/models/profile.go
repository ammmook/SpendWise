package models

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
)

type Profile struct {
	ID            string
	DisplayName   string
	Email         string
	MonthlyBudget *Money
	DailyReminder bool
}

// EnsureProfile creates the profile row on first sight (covers users created before the trigger).
func (s *Store) EnsureProfile(ctx context.Context, id, email string) error {
	_, err := s.pool.Exec(ctx,
		`insert into profiles (id, display_name) values ($1, split_part($2,'@',1)) on conflict (id) do nothing`, id, email)
	return err
}

func (s *Store) GetProfile(ctx context.Context, id string) (*Profile, error) {
	p := &Profile{ID: id}
	var budget *int64
	err := s.pool.QueryRow(ctx,
		`select display_name, (monthly_budget*100)::bigint, daily_reminder from profiles where id=$1`, id).
		Scan(&p.DisplayName, &budget, &p.DailyReminder)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if budget != nil {
		m := Money(*budget)
		p.MonthlyBudget = &m
	}
	return p, err
}

type ProfilePatch struct {
	DisplayName   *string
	MonthlyBudget *Money // use ClearBudget to unset
	ClearBudget   bool
	DailyReminder *bool
}

func (s *Store) UpdateProfile(ctx context.Context, id string, in ProfilePatch) (*Profile, error) {
	if in.DisplayName != nil && len([]rune(*in.DisplayName)) > 60 {
		return nil, ErrInvalid
	}
	if in.MonthlyBudget != nil && *in.MonthlyBudget < 0 {
		return nil, ErrInvalid
	}
	var budget *int64
	if in.MonthlyBudget != nil {
		v := int64(*in.MonthlyBudget)
		budget = &v
	}
	_, err := s.pool.Exec(ctx, `
	  update profiles set
	    display_name   = coalesce($2, display_name),
	    monthly_budget = case when $4 then null when $3::bigint is not null then $3::bigint/100.0 else monthly_budget end,
	    daily_reminder = coalesce($5, daily_reminder),
	    updated_at = now()
	  where id=$1`, id, in.DisplayName, budget, in.ClearBudget, in.DailyReminder)
	if err != nil {
		return nil, err
	}
	return s.GetProfile(ctx, id)
}
