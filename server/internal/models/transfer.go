package models

import (
	"context"
	"errors"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

type Transfer struct {
	ID     string
	From   string
	To     string
	Amount Money
	Note   string
	Date   time.Time // date only, Bangkok
}

type TransferInput struct {
	From, To string
	Amount   Money
	Note     string
	Date     time.Time
}

func (in TransferInput) Validate() error {
	switch {
	case in.From == "" || in.To == "" || in.From == in.To:
		return ErrInvalid
	case in.Amount <= 0 || in.Amount > MaxMoney:
		return ErrInvalid
	case in.Date.IsZero():
		return ErrInvalid
	case utf8.RuneCountInString(strings.TrimSpace(in.Note)) > 80:
		return ErrInvalid
	}
	return nil
}

const transferSelect = `select id::text, from_account::text, to_account::text, (amount*100)::bigint, note, occurred_on from money_transfers`

func scanTransfer(r pgx.Row) (Transfer, error) {
	var t Transfer
	var a int64
	err := r.Scan(&t.ID, &t.From, &t.To, &a, &t.Note, &t.Date)
	t.Amount = Money(a)
	return t, err
}

// maxTransferList keeps one response bounded.
const maxTransferList = 1000

func (s *Store) ListTransfers(ctx context.Context, userID string) ([]Transfer, error) {
	rows, err := s.pool.Query(ctx, transferSelect+` where user_id=$1 order by occurred_on desc, created_at desc limit $2`, userID, maxTransferList)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Transfer{}
	for rows.Next() {
		t, err := scanTransfer(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

// CreateTransfer moves money between two of the user's own accounts; any other account id is ErrInvalid.
func (s *Store) CreateTransfer(ctx context.Context, userID string, in TransferInput) (*Transfer, error) {
	if err := in.Validate(); err != nil {
		return nil, err
	}
	t, err := scanTransfer(s.pool.QueryRow(ctx, `
	  insert into money_transfers (user_id, from_account, to_account, amount, note, occurred_on)
	  select $1, f.id, d.id, $4::bigint/100.0, $5, $6
	  from money_accounts f, money_accounts d
	  where f.user_id=$1 and f.id::text=$2 and d.user_id=$1 and d.id::text=$3
	  returning id::text, from_account::text, to_account::text, (amount*100)::bigint, note, occurred_on`,
		userID, in.From, in.To, int64(in.Amount), strings.TrimSpace(in.Note), in.Date))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvalid
	}
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *Store) DeleteTransfer(ctx context.Context, userID, id string) error {
	tag, err := s.pool.Exec(ctx, `delete from money_transfers where user_id=$1 and id::text=$2`, userID, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}
