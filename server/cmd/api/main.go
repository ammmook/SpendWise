package main

import (
	"context"
	"flag"
	"log"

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

	r, err := routes.Setup(cfg, controllers.New(models.NewStore(pool)))
	if err != nil {
		log.Fatalf("routes: %v", err)
	}
	log.Printf("Mukky Money API listening on :%s (%s)", cfg.Port, cfg.Env)
	log.Fatal(r.Run(":" + cfg.Port))
}
