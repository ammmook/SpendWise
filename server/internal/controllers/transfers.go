package controllers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

type transferBody struct {
	From   string   `json:"from"`
	To     string   `json:"to"`
	Amount *float64 `json:"amount"`
	Note   string   `json:"note"`
	Date   string   `json:"date"`
}

func (c *Controller) ListTransfers(g *gin.Context) {
	items, err := c.Store.ListTransfers(g, middleware.UserID(g))
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, gin.H{"items": views.Transfers(items)})
}

func (c *Controller) CreateTransfer(g *gin.Context) {
	var b transferBody
	if g.ShouldBindJSON(&b) != nil || b.Amount == nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	d, err := parseDate(b.Date)
	if err != nil {
		bad(g, "วันที่ไม่ถูกต้อง")
		return
	}
	t, err := c.Store.CreateTransfer(g, middleware.UserID(g), models.TransferInput{
		From: b.From, To: b.To, Amount: toSatang(*b.Amount), Note: b.Note, Date: d,
	})
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusCreated, views.TransferOf(*t))
}

func (c *Controller) DeleteTransfer(g *gin.Context) {
	if err := c.Store.DeleteTransfer(g, middleware.UserID(g), g.Param("id")); err != nil {
		fail(g, err)
		return
	}
	g.Status(http.StatusNoContent)
}
