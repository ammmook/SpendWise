package controllers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

type txBody struct {
	CategoryID  string  `json:"categoryId"`
	Kind        string  `json:"kind"`
	Amount      float64 `json:"amount"`
	Title       string  `json:"title"`
	TaxWithheld float64 `json:"taxWithheld"`
	Date        string  `json:"date"`
	AccountID   string  `json:"accountId"`
}

func (b txBody) input() (models.TransactionInput, error) {
	d, err := parseDate(b.Date)
	return models.TransactionInput{
		CategoryID: b.CategoryID, Kind: b.Kind, Amount: toSatang(b.Amount),
		Title: b.Title, TaxWithheld: toSatang(b.TaxWithheld), Date: d, AccountID: b.AccountID,
	}, err
}

func (c *Controller) ListTransactions(g *gin.Context) {
	y, m, err := parseMonth(g.Query("month"), c.today())
	if err != nil {
		bad(g, "เดือนไม่ถูกต้อง (ใช้รูปแบบ YYYY-MM)")
		return
	}
	from, to := models.MonthRange(y, m)
	kind := g.Query("kind")
	if kind != "" && kind != models.KindExpense && kind != models.KindIncome {
		bad(g, "ประเภทไม่ถูกต้อง")
		return
	}
	items, err := c.Store.ListTransactions(g, middleware.UserID(g), models.TxFilter{
		From: from, To: to, Kind: kind, CategoryID: g.Query("category"), Query: g.Query("q"),
	})
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, gin.H{"items": views.Transactions(items)})
}

func (c *Controller) CreateTransaction(g *gin.Context) {
	var b txBody
	if g.ShouldBindJSON(&b) != nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	in, err := b.input()
	if err != nil {
		bad(g, "วันที่ไม่ถูกต้อง")
		return
	}
	t, err := c.Store.CreateTransaction(g, middleware.UserID(g), in)
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusCreated, views.TransactionOf(*t))
}

func (c *Controller) UpdateTransaction(g *gin.Context) {
	var b txBody
	if g.ShouldBindJSON(&b) != nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	in, err := b.input()
	if err != nil {
		bad(g, "วันที่ไม่ถูกต้อง")
		return
	}
	t, err := c.Store.UpdateTransaction(g, middleware.UserID(g), g.Param("id"), in)
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, views.TransactionOf(*t))
}

func (c *Controller) DeleteTransaction(g *gin.Context) {
	if err := c.Store.DeleteTransaction(g, middleware.UserID(g), g.Param("id")); err != nil {
		fail(g, err)
		return
	}
	g.Status(http.StatusNoContent)
}
