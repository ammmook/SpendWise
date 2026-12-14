package controllers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

func (c *Controller) Me(g *gin.Context) {
	uid, email := middleware.UserID(g), g.GetString(middleware.CtxEmail)
	if err := c.Store.EnsureProfile(g, uid, email); err != nil {
		fail(g, err)
		return
	}
	// turn due recurring rules into real entries (no cron: this runs when the app is opened)
	if _, err := c.Store.GenerateRecurring(g, uid, c.today()); err != nil {
		fail(g, err)
		return
	}
	p, err := c.Store.GetProfile(g, uid)
	if err != nil {
		fail(g, err)
		return
	}
	y, m, _ := parseMonth("", c.today())
	s, err := c.Store.MonthSummary(g, uid, y, m, c.today())
	if err != nil {
		fail(g, err)
		return
	}
	days := 0
	for _, d := range s.Daily {
		if d.Expense > 0 || d.Income > 0 {
			days++
		}
	}
	g.JSON(http.StatusOK, views.ProfileOf(p, email, &views.Stats{TransactionsThisMonth: s.TransactionCnt, DaysRecorded: days}))
}

type profileBody struct {
	DisplayName   *string  `json:"displayName"`
	MonthlyBudget *float64 `json:"monthlyBudget"`
	ClearBudget   bool     `json:"clearBudget"`
	Salary        *float64 `json:"salary"`
}

func (c *Controller) UpdateMe(g *gin.Context) {
	var b profileBody
	if g.ShouldBindJSON(&b) != nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	patch := models.ProfilePatch{DisplayName: b.DisplayName, ClearBudget: b.ClearBudget}
	if b.MonthlyBudget != nil {
		v := toSatang(*b.MonthlyBudget)
		patch.MonthlyBudget = &v
	}
	if b.Salary != nil {
		v := toSatang(*b.Salary)
		patch.Salary = &v
	}
	uid := middleware.UserID(g)
	p, err := c.Store.UpdateProfile(g, uid, patch)
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, views.ProfileOf(p, g.GetString(middleware.CtxEmail), nil))
}
