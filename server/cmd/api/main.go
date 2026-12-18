package main

import (
	"context"
	"flag"
	"log"

	"mukky/server/internal/ai"
	"mukky/server/internal/config"
	"mukky/server/internal/controllers"
	"mukky/server/internal/database"
	"mukky/server/internal/models"
	"mukky/server/internal/routes"
)

func main() {
	migrate := flag.Bool("migrate", false, "apply SQL migrations and exit")
	flag.Parse()

	cfg := config.Load()
	ctx := context.Background()
	pool, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer pool.Close()

	if *migrate {
		if err := database.Migrate(ctx, pool); err != nil {
			log.Fatal(err)
		}
		log.Println("migrations applied")
		return
	}

	// migrations are safe to re-run, so a deploy never meets an old schema
	if err := database.Migrate(ctx, pool); err != nil {
		log.Fatal(err)
	}

	ctl := controllers.New(models.NewStore(pool))
	switch {
	case cfg.AIProvider == "echo" && cfg.IsDev():
		ctl.AI = ai.Echo{}
	case cfg.AIProvider == "gemini" && cfg.GeminiAPIKey != "":
		ctl.AI = ai.NewGemini(cfg.GeminiAPIKey, cfg.AIModel)
		log.Printf("chat: Gemini (%s)", cfg.AIModel)
	case cfg.AIProvider == "":
		log.Println("chat: AI_PROVIDER not set, /chat answers 503")
	case cfg.AIProvider == "gemini":
		log.Println("chat: GEMINI_API_KEY is empty, /chat answers 503")
	default:
		log.Printf("chat: AI provider %q is not available, /chat answers 503", cfg.AIProvider)
	}
	r, err := routes.Setup(cfg, ctl)
	if err != nil {
		log.Fatalf("routes: %v", err)
	}
	log.Printf("Mukky Money API listening on :%s (%s)", cfg.Port, cfg.Env)
	log.Fatal(r.Run(":" + cfg.Port))
}
