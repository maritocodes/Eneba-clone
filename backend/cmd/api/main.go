package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/joho/godotenv"

	"github.com/maritocodes/Eneba-clone/backend/internal/auth"
	"github.com/maritocodes/Eneba-clone/backend/internal/db"
	"github.com/maritocodes/Eneba-clone/backend/internal/handlers"
)

func main() {
	_ = godotenv.Load()

	port := getEnv("PORT", "8080")
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL must be set")
	}
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET must be set")
	}
	corsOrigins := splitOrigins(getEnv("CORS_ORIGIN", "http://localhost:5173"))

	ctx := context.Background()
	pool, err := db.NewPool(ctx, databaseURL)
	if err != nil {
		log.Fatalf("database init failed: %v", err)
	}
	defer pool.Close()

	authSvc := auth.NewService(jwtSecret)
	healthHandler := handlers.NewHealthHandler(pool)
	authHandler := handlers.NewAuthHandler(pool, authSvc)
	productHandler := handlers.NewProductHandler(pool)
	homepageHandler := handlers.NewHomepageHandler(pool)
	cartHandler := handlers.NewCartHandler(pool)
	checkoutHandler := handlers.NewCheckoutHandler(pool)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(30 * time.Second))
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   corsOrigins,
		AllowedMethods:   []string{"GET", "POST", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: false,
		MaxAge:           300,
	}))

	r.Route("/api/v1", func(r chi.Router) {
		r.Get("/health", healthHandler.Check)

		// Public auth
		r.Post("/auth/register", authHandler.Register)
		r.Post("/auth/login", authHandler.Login)

		// Public homepage & catalog
		r.Get("/homepage", homepageHandler.Get)
		r.Get("/products", productHandler.List)
		r.Get("/products/filters", productHandler.Filters)
		r.Get("/products/{slug}", productHandler.GetBySlug)
		r.Get("/offers", productHandler.HydrateOffers)

		// Protected routes
		r.Group(func(r chi.Router) {
			r.Use(authSvc.RequireAuth)

			r.Get("/auth/me", authHandler.Me)

			r.Get("/cart", cartHandler.Get)
			r.Post("/cart/items", cartHandler.AddItem)
			r.Patch("/cart/items/{offerId}", cartHandler.UpdateItem)
			r.Delete("/cart/items/{offerId}", cartHandler.RemoveItem)
			r.Post("/cart/merge", cartHandler.Merge)

			r.Post("/checkout", checkoutHandler.Checkout)
			r.Get("/orders", checkoutHandler.ListOrders)
			r.Get("/orders/{id}", checkoutHandler.GetOrder)
		})
	})

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      r,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Printf("API server listening on :%s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server failed: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func splitOrigins(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}