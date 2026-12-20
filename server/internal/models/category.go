package models

import "context"

type Category struct {
	ID        string
	Key       string
	Name      string
	Kind      string
	SortOrder int
}

// ListCategories returns shared defaults plus the user's own categories.
func (s *Store) ListCategories(ctx context.Context, userID string) ([]Category, error) {
	rows, err := s.pool.Query(ctx, `
	  select id::text, key, name, kind, sort_order from money_categories
	  where user_id is null or user_id=$1 order by kind, sort_order, name`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Category{}
	for rows.Next() {
		var c Category
		if err := rows.Scan(&c.ID, &c.Key, &c.Name, &c.Kind, &c.SortOrder); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}
