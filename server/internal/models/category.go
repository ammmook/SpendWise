package models

import (
	"context"
	"errors"
	"regexp"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

// MaxCustomCategories is how many categories a user can add to the defaults.
const MaxCustomCategories = 30

var (
	ErrDuplicateName = errors.New("category name already used")
	ErrCategoryInUse = errors.New("category still has entries")
)

// iconID is the shape of an icon name. The web app owns the list of pictures and shows "other" for one it doesn't know.
var iconID = regexp.MustCompile(`^[a-z0-9-]{1,32}$`)

type Category struct {
	ID        string
	Key       string
	Name      string // the user's own name for it, if they changed it
	Kind      string
	SortOrder int
	Icon      string
	Custom    bool // made by the user, not a default
	Edited    bool // a default the user has renamed or given another picture
}

type CategoryInput struct {
	Name string
	Kind string
	Icon string
}

// CategoryPatch changes only the fields that are set.
type CategoryPatch struct{ Name, Icon *string }

func (in CategoryInput) normalized() CategoryInput {
	in.Name = strings.TrimSpace(in.Name)
	return in
}

func (in CategoryInput) Validate() error {
	n := utf8.RuneCountInString(in.Name)
	if n < 1 || n > 24 || (in.Kind != KindExpense && in.Kind != KindIncome) || !iconID.MatchString(in.Icon) {
		return ErrInvalid
	}
	return nil
}

// catSelect is what the user $1 sees: the defaults with their changes applied, plus their own categories.
const catSelect = `
  select c.id::text, c.key, coalesce(o.name, c.name), c.kind, c.sort_order, coalesce(o.icon, c.icon, c.key),
         c.user_id is not null, o.category_id is not null
  from money_categories c
  left join money_category_overrides o on o.category_id=c.id and o.user_id=$1
  where (c.user_id is null or c.user_id=$1)`

func scanCategory(r pgx.Row) (Category, error) {
	var c Category
	err := r.Scan(&c.ID, &c.Key, &c.Name, &c.Kind, &c.SortOrder, &c.Icon, &c.Custom, &c.Edited)
	return c, err
}

// ListCategories returns the defaults first, then the user's own, per kind.
func (s *Store) ListCategories(ctx context.Context, userID string) ([]Category, error) {
	rows, err := s.pool.Query(ctx, catSelect+` order by c.kind, c.user_id is not null, c.sort_order, c.name`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Category{}
	for rows.Next() {
		c, err := scanCategory(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

func getCategory(ctx context.Context, tx pgx.Tx, userID, id string) (Category, error) {
	c, err := scanCategory(tx.QueryRow(ctx, catSelect+` and c.id::text=$2`, userID, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return c, ErrNotFound
	}
	return c, err
}

// changeCategories runs fn in one DB transaction. The profile row is locked in a statement of its own, so fn
// sees everything an earlier change by the same user committed (the name and limit checks depend on it).
func (s *Store) changeCategories(ctx context.Context, userID string, fn func(pgx.Tx) error) error {
	return pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `select 1 from money_profiles where id=$1 for update`, userID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return ErrInvalid // no profile yet
		}
		return fn(tx)
	})
}

// nameFree fails when another category of that kind already has the name, as the user sees it. id "" = a new one.
func nameFree(ctx context.Context, tx pgx.Tx, userID, id, kind, name string) error {
	var taken bool
	err := tx.QueryRow(ctx, `select exists (`+catSelect+`
	  and c.kind=$2 and c.id::text<>$3 and lower(coalesce(o.name, c.name))=lower($4))`, userID, kind, id, name).Scan(&taken)
	if err == nil && taken {
		return ErrDuplicateName
	}
	return err
}

func (s *Store) CreateCategory(ctx context.Context, userID string, in CategoryInput) (*Category, error) {
	in = in.normalized()
	if err := in.Validate(); err != nil {
		return nil, err
	}
	var c Category
	err := s.changeCategories(ctx, userID, func(tx pgx.Tx) error {
		if err := nameFree(ctx, tx, userID, "", in.Kind, in.Name); err != nil {
			return err
		}
		var id string
		// the c_ prefix keeps a user's key from ever matching a default one such as "saving"
		err := tx.QueryRow(ctx, `
		  insert into money_categories (user_id, key, name, kind, icon, sort_order)
		  select $1, 'c_'||gen_random_uuid(), $2, $3, $4, coalesce(max(sort_order), 0) + 1
		  from money_categories where user_id=$1 having count(*) < $5
		  returning id::text`, userID, in.Name, in.Kind, in.Icon, MaxCustomCategories).Scan(&id)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrInvalid // limit reached
		}
		if err != nil {
			return err
		}
		c, err = getCategory(ctx, tx, userID, id)
		return err
	})
	if err != nil {
		return nil, err
	}
	return &c, nil
}

// UpdateCategory renames a category or changes its picture. For a default only this user's view of it changes.
func (s *Store) UpdateCategory(ctx context.Context, userID, id string, p CategoryPatch) (*Category, error) {
	if p.Name == nil && p.Icon == nil {
		return nil, ErrInvalid
	}
	var c Category
	err := s.changeCategories(ctx, userID, func(tx pgx.Tx) error {
		cur, err := getCategory(ctx, tx, userID, id)
		if err != nil {
			return err
		}
		in := CategoryInput{Name: cur.Name, Kind: cur.Kind, Icon: cur.Icon}
		if p.Name != nil {
			in.Name = *p.Name
		}
		if p.Icon != nil {
			in.Icon = *p.Icon
		}
		in = in.normalized()
		if err := in.Validate(); err != nil {
			return err
		}
		if in.Name != cur.Name {
			if err := nameFree(ctx, tx, userID, id, in.Kind, in.Name); err != nil {
				return err
			}
		}
		if cur.Custom {
			_, err = tx.Exec(ctx, `update money_categories set name=$3, icon=$4 where user_id=$1 and id::text=$2`, userID, id, in.Name, in.Icon)
		} else {
			err = saveOverride(ctx, tx, userID, id, in)
		}
		if err != nil {
			return err
		}
		c, err = getCategory(ctx, tx, userID, id)
		return err
	})
	if err != nil {
		return nil, err
	}
	return &c, nil
}

// saveOverride stores only what differs from the default, and nothing at all when the user typed the default back.
func saveOverride(ctx context.Context, tx pgx.Tx, userID, id string, in CategoryInput) error {
	if _, err := tx.Exec(ctx, `
	  insert into money_category_overrides (user_id, category_id, name, icon)
	  select $1, c.id, nullif($3, c.name), nullif($4, coalesce(c.icon, c.key))
	  from money_categories c where c.id::text=$2 and c.user_id is null
	  on conflict (user_id, category_id) do update set name=excluded.name, icon=excluded.icon`, userID, id, in.Name, in.Icon); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, `delete from money_category_overrides where user_id=$1 and category_id::text=$2 and name is null and icon is null`, userID, id)
	return err
}

// ResetCategory gives a default its original name and picture back. It always works, even if the user has since
// given that name to another category: entries point at ids, so two equal names only look alike.
func (s *Store) ResetCategory(ctx context.Context, userID, id string) (*Category, error) {
	var c Category
	err := s.changeCategories(ctx, userID, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `delete from money_category_overrides where user_id=$1 and category_id::text=$2`, userID, id); err != nil {
			return err
		}
		var err error
		if c, err = getCategory(ctx, tx, userID, id); err == nil && c.Custom {
			return ErrNotFound // the user's own category has no default to go back to
		}
		return err
	})
	if err != nil {
		return nil, err
	}
	return &c, nil
}

// DeleteCategory removes one of the user's own categories. Its transactions and recurring rules move to moveTo
// first; without a moveTo a category that is still used is refused (deleting it would drop its recurring rules).
func (s *Store) DeleteCategory(ctx context.Context, userID, id, moveTo string) error {
	return s.changeCategories(ctx, userID, func(tx pgx.Tx) error {
		cur, err := getCategory(ctx, tx, userID, id)
		if err != nil {
			return err
		}
		if !cur.Custom {
			return ErrNotFound // defaults cannot be deleted
		}
		// rules before the category, the order GenerateRecurring takes them in; the category lock then holds back new entries
		if _, err := tx.Exec(ctx, `select 1 from money_recurring_rules where category_id::text=$1 for update`, id); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `select 1 from money_categories where id::text=$1 for update`, id); err != nil {
			return err
		}
		if moveTo == "" {
			var used bool
			if err := tx.QueryRow(ctx, `
			  select exists (select 1 from money_transactions where user_id=$1 and category_id::text=$2)
			      or exists (select 1 from money_recurring_rules where user_id=$1 and category_id::text=$2)`, userID, id).Scan(&used); err != nil {
				return err
			}
			if used {
				return ErrCategoryInUse
			}
		} else {
			to, err := getCategory(ctx, tx, userID, moveTo)
			if errors.Is(err, ErrNotFound) || (err == nil && (to.ID == id || to.Kind != cur.Kind)) {
				return ErrInvalid
			}
			if err != nil {
				return err
			}
			for _, table := range []string{"money_transactions", "money_recurring_rules"} {
				if _, err := tx.Exec(ctx, `update `+table+` set category_id=$3::uuid where user_id=$1 and category_id::text=$2`, userID, id, moveTo); err != nil {
					return err
				}
			}
		}
		_, err = tx.Exec(ctx, `delete from money_categories where user_id=$1 and id::text=$2`, userID, id)
		return err
	})
}
