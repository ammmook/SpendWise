package models

import (
	"context"
	"errors"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

type Transaction struct {
	ID          string
	CategoryID  string
	CategoryKey string
	Category    string
	Kind        string
	Amount      Money
	Title       string
	TaxWithheld Money
	Date        time.Time // date only, Bangkok
	CreatedAt   time.Time
	Account     *Account // nil = no account chosen
}

type TransactionInput struct {
	CategoryID  string
	Kind        string
	Amount      Money
	Title       string
	TaxWithheld Money
	Date        time.Time
	AccountID   string // optional; must belong to the user
}

// Validate enforces the rules shown in the design's "ยังกรอกไม่ครบ" state.
func (in TransactionInput) Validate() error {
	switch {
	case in.Kind != KindExpense && in.Kind != KindIncome:
		return ErrInvalid
	case in.Amount <= 0 || in.Amount > 99999999999:
		return ErrInvalid
	case in.CategoryID == "":
		return ErrInvalid
	case in.TaxWithheld < 0:
		return ErrInvalid
	case in.Date.IsZero():
		return ErrInvalid
	case utf8.RuneCountInString(in.Title) > 80:
		return ErrInvalid
	}
	return nil
}

const txSelect = `
  select t.id::text, t.category_id::text, c.key, c.name, t.kind,
         (t.amount*100)::bigint, t.title, (t.tax_withheld*100)::bigint, t.occurred_on, t.created_at,
         a.id::text, a.name, a.tone
  from transactions t join categories c on c.id = t.category_id
  left join accounts a on a.id = t.account_id`

func scanTx(r pgx.Row) (Transaction, error) {
	var t Transaction
	var a, tax int64
	var accID, accName, accTone *string
	err := r.Scan(&t.ID, &t.CategoryID, &t.CategoryKey, &t.Category, &t.Kind, &a, &t.Title, &tax, &t.Date, &t.CreatedAt,
		&accID, &accName, &accTone)
	t.Amount, t.TaxWithheld = Money(a), Money(tax)
	if accID != nil && accName != nil && accTone != nil {
		t.Account = &Account{ID: *accID, Name: *accName, Tone: *accTone}
	}
	return t, err
}

type TxFilter struct {
	From, To   time.Time // inclusive dates
	Kind       string
	CategoryID string
	Query      string
}

func (s *Store) ListTransactions(ctx context.Context, userID string, f TxFilter) ([]Transaction, error) {
	rows, err := s.pool.Query(ctx, txSelect+`
	  where t.user_id=$1 and t.occurred_on between $2 and $3
	    and ($4='' or t.kind=$4) and ($5='' or t.category_id::text=$5)
	    and ($6='' or t.title ilike '%'||$6||'%' or c.name ilike '%'||$6||'%')
	  order by t.occurred_on desc, t.created_at desc`,
		userID, f.From, f.To, f.Kind, f.CategoryID, escapeLike(f.Query))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Transaction{}
	for rows.Next() {
		t, err := scanTx(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *Store) GetTransaction(ctx context.Context, userID, id string) (*Transaction, error) {
	t, err := scanTx(s.pool.QueryRow(ctx, txSelect+` where t.user_id=$1 and t.id::text=$2`, userID, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	return &t, err
}

func (s *Store) CreateTransaction(ctx context.Context, userID string, in TransactionInput) (*Transaction, error) {
	if err := in.Validate(); err != nil {
		return nil, err
	}
	acc, err := s.accountRef(ctx, userID, in.AccountID)
	if err != nil {
		return nil, err
	}
	var id string
	err = s.pool.QueryRow(ctx, `
	  insert into transactions (user_id, category_id, kind, amount, title, tax_withheld, occurred_on, account_id)
	  select $1, c.id, $3, $4::bigint/100.0, $5, $6::bigint/100.0, $7, $8::uuid
	  from categories c where c.id::text=$2 and c.kind=$3 and (c.user_id is null or c.user_id=$1)
	  returning id::text`,
		userID, in.CategoryID, in.Kind, int64(in.Amount), strings.TrimSpace(in.Title), int64(in.TaxWithheld), in.Date, acc).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvalid // category missing or kind mismatch
	}
	if err != nil {
		return nil, err
	}
	return s.GetTransaction(ctx, userID, id)
}

func (s *Store) UpdateTransaction(ctx context.Context, userID, id string, in TransactionInput) (*Transaction, error) {
	if err := in.Validate(); err != nil {
		return nil, err
	}
	acc, err := s.accountRef(ctx, userID, in.AccountID)
	if err != nil {
		return nil, err
	}
	tag, err := s.pool.Exec(ctx, `
	  update transactions t set category_id=c.id, kind=$4, amount=$5::bigint/100.0, title=$6,
	         tax_withheld=$7::bigint/100.0, occurred_on=$8, account_id=$9::uuid
	  from categories c
	  where t.user_id=$1 and t.id::text=$2 and c.id::text=$3 and c.kind=$4 and (c.user_id is null or c.user_id=$1)`,
		userID, id, in.CategoryID, in.Kind, int64(in.Amount), strings.TrimSpace(in.Title), int64(in.TaxWithheld), in.Date, acc)
	if err != nil {
		return nil, err
	}
	if tag.RowsAffected() == 0 {
		return nil, ErrNotFound
	}
	return s.GetTransaction(ctx, userID, id)
}

func (s *Store) DeleteTransaction(ctx context.Context, userID, id string) error {
	tag, err := s.pool.Exec(ctx, `delete from transactions where user_id=$1 and id::text=$2`, userID, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// accountRef returns the account id to store (nil = none), or ErrInvalid if it is not the user's account.
func (s *Store) accountRef(ctx context.Context, userID, id string) (*string, error) {
	if id == "" {
		return nil, nil
	}
	var found string
	err := s.pool.QueryRow(ctx, `select id::text from accounts where user_id=$1 and id::text=$2`, userID, id).Scan(&found)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvalid
	}
	if err != nil {
		return nil, err
	}
	return &found, nil
}

func escapeLike(s string) string {
	r := strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)
	return r.Replace(strings.TrimSpace(s))
}
