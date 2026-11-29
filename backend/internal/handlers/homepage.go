package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/maritocodes/Eneba-clone/backend/internal/models"
)

type HomepageHandler struct {
	db *pgxpool.Pool
}

func NewHomepageHandler(db *pgxpool.Pool) *HomepageHandler {
	return &HomepageHandler{db: db}
}

type carouselConfig struct {
	Source      string `json:"source"`
	Platform    string `json:"platform"`
	Limit       int    `json:"limit"`
	ViewAllHref string `json:"viewAllHref"`
}

func (h *HomepageHandler) Get(w http.ResponseWriter, r *http.Request) {
	rows, err := h.db.Query(
		r.Context(),
		`SELECT id::text, type, title, subtitle, config
		 FROM homepage_blocks
		 WHERE is_active = true
		 ORDER BY sort_order ASC`,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load homepage blocks")
		return
	}
	defer rows.Close()

	type rawBlock struct {
		id       string
		bType    string
		title    string
		subtitle *string
		config   []byte
	}

	var rawBlocks []rawBlock
	for rows.Next() {
		var rb rawBlock
		if err := rows.Scan(&rb.id, &rb.bType, &rb.title, &rb.subtitle, &rb.config); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read homepage block")
			return
		}
		rawBlocks = append(rawBlocks, rb)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate homepage blocks")
		return
	}

	blocks := make([]models.HomepageBlock, 0, len(rawBlocks))
	for _, rb := range rawBlocks {
		switch rb.bType {
		case "banner":
			var data models.BannerData
			if err := json.Unmarshal(rb.config, &data); err != nil {
				writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Invalid banner block config")
				return
			}
			blocks = append(blocks, models.HomepageBlock{
				ID:       rb.id,
				Type:     rb.bType,
				Title:    rb.title,
				Subtitle: rb.subtitle,
				Data:     data,
			})

		case "product_carousel":
			var cfg carouselConfig
			if err := json.Unmarshal(rb.config, &cfg); err != nil {
				writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Invalid carousel block config")
				return
			}
			if cfg.Limit <= 0 || cfg.Limit > 20 {
				cfg.Limit = 15
			}
			products, err := h.resolveCarouselProducts(r.Context(), cfg)
			if err != nil {
				writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to resolve carousel products")
				return
			}
			blocks = append(blocks, models.HomepageBlock{
				ID:       rb.id,
				Type:     rb.bType,
				Title:    rb.title,
				Subtitle: rb.subtitle,
				Data: models.ProductCarouselData{
					ViewAllHref: cfg.ViewAllHref,
					Products:    products,
				},
			})
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{"blocks": blocks})
}

func (h *HomepageHandler) resolveCarouselProducts(ctx context.Context, cfg carouselConfig) ([]models.ProductCard, error) {
	whereClause := ""
	orderBy := "p.sales_count DESC, p.name ASC"
	var args []any

	switch cfg.Source {
	case "best_sellers":
		orderBy = "p.sales_count DESC, p.name ASC"
	case "top_deals":
		whereClause = "WHERE p.promo_price_cents IS NOT NULL AND p.promo_price_cents < pp.lowest_price_cents"
		orderBy = "((pp.lowest_price_cents - p.promo_price_cents)::float / pp.lowest_price_cents) DESC, p.sales_count DESC"
	case "new_releases":
		orderBy = "p.release_date DESC, p.sales_count DESC"
	case "platform":
		whereClause = "WHERE p.platform = $1"
		args = append(args, cfg.Platform)
		orderBy = "p.sales_count DESC, p.name ASC"
	}

	limitIdx := len(args) + 1
	args = append(args, cfg.Limit)

	query := fmt.Sprintf(`
		WITH product_pricing AS (
			SELECT
				product_id,
				MIN(price_cents) AS lowest_price_cents,
				COUNT(*)::int AS offers_count
			FROM offers
			WHERE is_active = true
			GROUP BY product_id
		)
		SELECT
			p.id::text, p.slug, p.name, p.category, p.platform, p.region, p.genre,
			p.image_url, pp.lowest_price_cents, p.original_price_cents, p.promo_price_cents,
			pp.offers_count, p.sales_count, p.release_date
		FROM products p
		INNER JOIN product_pricing pp ON pp.product_id = p.id
		%s
		ORDER BY %s
		LIMIT $%d
	`, whereClause, orderBy, limitIdx)

	rows, err := h.db.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	products := make([]models.ProductCard, 0)
	for rows.Next() {
		card, err := scanProductCard(rows)
		if err != nil {
			return nil, err
		}
		products = append(products, card)
	}
	return products, rows.Err()
}
