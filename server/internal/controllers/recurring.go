package controllers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

type ruleBody struct {
	Kind       string   `json:"kind"`
	CategoryID string   `json:"categoryId"`
	AccountID  string   `json:"accountId"`
	Amount     *float64 `json:"amount"`
	Title      string   `json:"title"`
	Day        int      `json:"day"`
	Active     *bool    `json:"active"`
}

func (b ruleBody) input() (models.RecurringInput, bool) {
	if b.Amount == nil {
		return models.RecurringInput{}, false
	}
	active := true
	if b.Active != nil {
		active = *b.Active
	}
	return models.RecurringInput{Kind: b.Kind, CategoryID: b.CategoryID, AccountID: b.AccountID,
		Amount: toSatang(*b.Amount), Title: b.Title, Day: b.Day, Active: active}, true
}

func (c *Controller) ListRules(g *gin.Context) {
	items, err := c.Store.ListRules(g, middleware.UserID(g))
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, gin.H{"items": views.Rules(items)})
}

func (c *Controller) CreateRule(g *gin.Context) {
	var b ruleBody
	in, ok := models.RecurringInput{}, false
	if g.ShouldBindJSON(&b) == nil {
		in, ok = b.input()
	}
	if !ok {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	r, err := c.Store.CreateRule(g, middleware.UserID(g), in, c.today())
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusCreated, views.RuleOf(*r))
}

func (c *Controller) UpdateRule(g *gin.Context) {
	var b ruleBody
	in, ok := models.RecurringInput{}, false
	if g.ShouldBindJSON(&b) == nil {
		in, ok = b.input()
	}
	if !ok {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	r, err := c.Store.UpdateRule(g, middleware.UserID(g), g.Param("id"), in, c.today())
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, views.RuleOf(*r))
}

func (c *Controller) DeleteRule(g *gin.Context) {
	if err := c.Store.DeleteRule(g, middleware.UserID(g), g.Param("id")); err != nil {
		fail(g, err)
		return
	}
	g.Status(http.StatusNoContent)
}
