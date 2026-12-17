// Package controllers handles HTTP: parse input, call models, render views.
package controllers

import (
	"errors"
	"math"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/ai"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

type Controller struct {
	Store *models.Store
	Now   func() time.Time
	AI    ai.Provider // nil = chat disabled (503)
}

func New(s *models.Store) *Controller { return &Controller{Store: s, Now: time.Now} }

// today is the current calendar date in Bangkok as a UTC-midnight date.
func (c *Controller) today() time.Time {
	n := c.Now().In(models.Bangkok)
	return time.Date(n.Year(), n.Month(), n.Day(), 0, 0, 0, 0, time.UTC)
}

func parseDate(s string) (time.Time, error) { return time.Parse("2006-01-02", s) }

func parseMonth(s string, fallback time.Time) (int, time.Month, error) {
	if s == "" {
		return fallback.Year(), fallback.Month(), nil
	}
	t, err := time.Parse("2006-01", s)
	return t.Year(), t.Month(), err
}

func toSatang(baht float64) models.Money { return models.Money(math.Round(baht * 100)) }

func fail(c *gin.Context, err error) {
	switch {
	case errors.Is(err, models.ErrNotFound):
		c.JSON(http.StatusNotFound, views.ErrorBody{Error: "not_found", Message: "ไม่พบรายการนี้"})
	case errors.Is(err, models.ErrInvalid):
		bad(c, "ข้อมูลไม่ครบหรือไม่ถูกต้อง")
	default:
		_ = c.Error(err)
		c.JSON(http.StatusInternalServerError, views.ErrorBody{Error: "internal", Message: "มีบางอย่างผิดพลาด ลองใหม่อีกครั้งนะ"})
	}
}

func bad(c *gin.Context, msg string) {
	c.JSON(http.StatusBadRequest, views.ErrorBody{Error: "invalid", Message: msg})
}
