package controllers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

type accountBody struct {
	Name *string `json:"name"`
	Tone *string `json:"tone"`
	OpeningBalance *float64 `json:"openingBalance"`
}

func (c *Controller) ListAccounts(g *gin.Context) {
	items, err := c.Store.ListAccounts(g, middleware.UserID(g))
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, gin.H{"items": views.Accounts(items)})
}

func (c *Controller) CreateAccount(g *gin.Context) {
	var b accountBody
	if g.ShouldBindJSON(&b) != nil || b.Name == nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	in := models.AccountInput{Name: *b.Name, Tone: "yellow"}
	if b.OpeningBalance != nil {
		in.OpeningBalance = toSatang(*b.OpeningBalance)
	}
	if b.Tone != nil {
		in.Tone = *b.Tone
	}
	a, err := c.Store.CreateAccount(g, middleware.UserID(g), in)
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusCreated, views.AccountFullOf(*a))
}

func (c *Controller) UpdateAccount(g *gin.Context) {
	var b accountBody
	if g.ShouldBindJSON(&b) != nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	patch := models.AccountPatch{Name: b.Name, Tone: b.Tone}
	if b.OpeningBalance != nil {
		v := toSatang(*b.OpeningBalance)
		patch.OpeningBalance = &v
	}
	a, err := c.Store.UpdateAccount(g, middleware.UserID(g), g.Param("id"), patch)
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, views.AccountFullOf(*a))
}

func (c *Controller) DeleteAccount(g *gin.Context) {
	if err := c.Store.DeleteAccount(g, middleware.UserID(g), g.Param("id")); err != nil {
		fail(g, err)
		return
	}
	g.Status(http.StatusNoContent)
}
