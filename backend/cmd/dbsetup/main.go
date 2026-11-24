package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
	runSeed := flag.Bool("seed", false, "also run migrations/seed.sql after 001_init.sql")
	flag.Parse()

	_ = godotenv.Load()

	// Prefer DIRECT_DATABASE_URL for DDL/migrations, fall back to DATABASE_URL
	connStr := os.Getenv("DIRECT_DATABASE_URL")
	if connStr == "" {
		connStr = os.Getenv("DATABASE_URL")
	}
	if connStr == "" {
		log.Fatal("DIRECT_DATABASE_URL or DATABASE_URL must be set")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	conn, err := pgx.Connect(ctx, connStr)
	if err != nil {
		log.Fatalf("connect failed: %v", err)
	}
	defer conn.Close(ctx)

	if err := execSQLFile(ctx, conn, "migrations/001_init.sql"); err != nil {
		log.Fatalf("migration failed: %v", err)
	}
	fmt.Println("Applied migrations/001_init.sql")

	if *runSeed {
		if err := execSQLFile(ctx, conn, "migrations/seed.sql"); err != nil {
			log.Fatalf("seed failed: %v", err)
		}
		fmt.Println("Applied migrations/seed.sql")
	}
}

func execSQLFile(ctx context.Context, conn *pgx.Conn, path string) error {
	raw, err := os.ReadFile(path)
	if err != nil {
		return fmt.Errorf("read %s: %w", path, err)
	}
	if _, err := conn.Exec(ctx, string(raw)); err != nil {
		return fmt.Errorf("exec %s: %w", path, err)
	}
	return nil
}