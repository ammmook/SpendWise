// Package routes wires URLs to controllers.
package routes

import (
	"net/http"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"

	"mukky/server/internal/config"
	"mukky/server/internal/controllers"
	"mukky/server/internal/middleware"
)

func Setup(cfg config.Config, ctl *controllers.Controller) (*gin.Engine, error) {
	if !cfg.IsDev() {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Recovery(), gin.Logger())
	r.Use(cors.New(cors.Config{
		AllowOrigins:  cfg.AllowedOrigins,
		AllowMethods:  []string{"GET", "POST", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:  []string{"Authorization", "Content-Type"},
		ExposeHeaders: []string{"Content-Disposition"},
	}))
	r.GET("/healthz", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"ok": true}) })

	auth, err := middleware.Auth(cfg)
	if err != nil {
		return nil, err
	}
	// no request body may be bigger than 64 KB (the largest real one, a chat request, is about 25 KB)
	capBody := func(c *gin.Context) { c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 64<<10) }
	api := r.Group("/api/v1", auth, capBody)
	api.GET("/me", ctl.Me)
	api.PATCH("/me", ctl.UpdateMe)
	api.GET("/categories", ctl.Categories)
	api.POST("/categories", ctl.CreateCategory)
	api.PATCH("/categories/:id", ctl.UpdateCategory)
	api.POST("/categories/:id/reset", ctl.ResetCategory)
	api.DELETE("/categories/:id", ctl.DeleteCategory) // ?moveTo=<id> when it still has entries
	api.GET("/accounts", ctl.ListAccounts)
	api.POST("/accounts", ctl.CreateAccount)
	api.PATCH("/accounts/:id", ctl.UpdateAccount)
	api.DELETE("/accounts/:id", ctl.DeleteAccount)
	api.GET("/transfers", ctl.ListTransfers)
	api.POST("/transfers", ctl.CreateTransfer)
	api.DELETE("/transfers/:id", ctl.DeleteTransfer)
	api.GET("/recurring", ctl.ListRules)
	api.POST("/recurring", ctl.CreateRule)
	api.PATCH("/recurring/:id", ctl.UpdateRule)
	api.DELETE("/recurring/:id", ctl.DeleteRule)
	api.GET("/transactions", ctl.ListTransactions)
	api.POST("/transactions", ctl.CreateTransaction)
	api.PATCH("/transactions/:id", ctl.UpdateTransaction)
	api.DELETE("/transactions/:id", ctl.DeleteTransaction)
	api.GET("/days/:date", ctl.Day)
	api.GET("/summary", ctl.Summary)
	api.GET("/export", ctl.Export)
	// AI chat: stateless. The free AI quota is shared by everyone, so one user gets 20 messages a minute and 100 a day.
	api.POST("/chat", middleware.RateLimit(20, time.Minute, time.Now), middleware.RateLimit(100, 24*time.Hour, time.Now), ctl.Chat)
	return r, nil
}
