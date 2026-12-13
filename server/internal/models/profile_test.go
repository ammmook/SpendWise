package models

import (
	"context"
	"errors"
	"testing"
)

func TestUpdateProfileRejectsBadSalary(t *testing.T) {
	s := &Store{} // validation fails before the pool is touched
	for _, v := range []Money{0, -100, MaxSalary + 1} {
		v := v
		if _, err := s.UpdateProfile(context.Background(), "u", ProfilePatch{Salary: &v}); !errors.Is(err, ErrInvalid) {
			t.Errorf("salary %d: want ErrInvalid, got %v", v, err)
		}
	}
}
