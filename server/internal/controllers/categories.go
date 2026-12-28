package controllers

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

type categoryBody struct {
	Name *string `json:"name"`
	Kind string  `json:"kind"` // only read when creating: a category never changes kind
	Icon *string `json:"icon"`
}

// failCategory adds the two answers only categories have to the shared ones.
func failCategory(g *gin.Context, err error) {
	switch {
	case errors.Is(err, models.ErrDuplicateName):
		g.JSON(http.StatusConflict, views.ErrorBody{Error: "duplicate_name", Message: "มีหมวดชื่อนี้อยู่แล้ว"})
	case errors.Is(err, models.ErrCategoryInUse):
		g.JSON(http.StatusConflict, views.ErrorBody{Error: "in_use", Message: "หมวดนี้ยังมีรายการอยู่ เลือกหมวดที่จะย้ายไปก่อนนะ"})
	default:
		fail(g, err)
	}
}

func (c *Controller) Categories(g *gin.Context) {
	cs, err := c.Store.ListCategories(g, middleware.UserID(g))
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, gin.H{"items": views.Categories(cs)})
}

func (c *Controller) CreateCategory(g *gin.Context) {
	var b categoryBody
	if g.ShouldBindJSON(&b) != nil || b.Name == nil || b.Icon == nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	cat, err := c.Store.CreateCategory(g, middleware.UserID(g), models.CategoryInput{Name: *b.Name, Kind: b.Kind, Icon: *b.Icon})
	if err != nil {
		failCategory(g, err)
		return
	}
	g.JSON(http.StatusCreated, views.CategoryFullOf(*cat))
}

func (c *Controller) UpdateCategory(g *gin.Context) {
	var b categoryBody
	if g.ShouldBindJSON(&b) != nil {
		bad(g, "ข้อมูลไม่ถูกต้อง")
		return
	}
	cat, err := c.Store.UpdateCategory(g, middleware.UserID(g), g.Param("id"), models.CategoryPatch{Name: b.Name, Icon: b.Icon})
	if err != nil {
		failCategory(g, err)
		return
	}
	g.JSON(http.StatusOK, views.CategoryFullOf(*cat))
}

func (c *Controller) ResetCategory(g *gin.Context) {
	cat, err := c.Store.ResetCategory(g, middleware.UserID(g), g.Param("id"))
	if err != nil {
		failCategory(g, err)
		return
	}
	g.JSON(http.StatusOK, views.CategoryFullOf(*cat))
}

func (c *Controller) DeleteCategory(g *gin.Context) {
	if err := c.Store.DeleteCategory(g, middleware.UserID(g), g.Param("id"), g.Query("moveTo")); err != nil {
		failCategory(g, err)
		return
	}
	g.Status(http.StatusNoContent)
}
