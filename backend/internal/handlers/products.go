package handlers

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/maritocodes/Eneba-clone/backend/internal/models"
)

type ProductHandler struct {
	db *pgxpool.Pool
}

func NewProductHandler(db *pgxpool.Pool) *ProductHandler {
	return &ProductHandler{db: db}
}

func (h *ProductHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()

	searchTerm := strings.TrimSpace(q.Get("q"))
	categories := parseCSV(q.Get("category"))
	platforms := parseCSV(q.Get("platform"))
	regions := parseCSV(q.Get("region"))
	genres := parseCSV(q.Get("genre"))

	sortParam := q.Get("sort")
	if sortParam == "" {
		sortParam = "popular"
	}
	orderBy, ok := sortOrderClause(sortParam)
	if !ok {
		writeValidationError(w, "Invalid sort parameter", map[string]string{
			"sort": "must be one of popular, price_asc, price_desc, release_date_desc, release_date_asc, name_asc, name_desc",
		})
		return
	}

	page, err := parsePositiveInt(q.Get("page"), 1)
	if err != nil {
		writeValidationError(w, "Invalid page parameter", map[string]string{"page": "must be a positive integer"})
		return
	}

	limit, err := parsePositiveInt(q.Get("limit"), 20)
	if err != nil || limit > 50 {
		writeValidationError(w, "Invalid limit parameter", map[string]string{"limit": "must be between 1 and 50"})
		return
	}

	minPrice, err := parseOptionalInt(q.Get("min_price_cents"))
	if err != nil {
		writeValidationError(w, "Invalid min_price_cents", map[string]string{"min_price_cents": "must be a non-negative integer"})
		return
	}

	maxPrice, err := parseOptionalInt(q.Get("max_price_cents"))
	if err != nil {
		writeValidationError(w, "Invalid max_price_cents", map[string]string{"max_price_cents": "must be a non-negative integer"})
		return
	}

	var conditions []string
	var args []any
	argIdx := 1

	if searchTerm != "" {
		likeIdx := argIdx
		args = append(args, "%"+searchTerm+"%")
		argIdx++

		trgmIdx := argIdx
		args = append(args, searchTerm)
		argIdx++

		conditions = append(conditions, fmt.Sprintf("(p.name ILIKE $%d OR word_similarity($%d, p.name) >= 0.3)", likeIdx, trgmIdx))
	}

	if len(categories) > 0 {
		conditions = append(conditions, fmt.Sprintf("p.category = ANY($%d::text[])", argIdx))
		args = append(args, categories)
		argIdx++
	}

	if len(platforms) > 0 {
		conditions = append(conditions, fmt.Sprintf("p.platform = ANY($%d::text[])", argIdx))
		args = append(args, platforms)
		argIdx++
	}

	if len(regions) > 0 {
		conditions = append(conditions, fmt.Sprintf("p.region = ANY($%d::text[])", argIdx))
		args = append(args, regions)
		argIdx++
	}

	if len(genres) > 0 {
		conditions = append(conditions, fmt.Sprintf("p.genre = ANY($%d::text[])", argIdx))
		args = append(args, genres)
		argIdx++
	}

	if minPrice != nil {
		conditions = append(conditions, fmt.Sprintf("pp.lowest_price_cents >= $%d", argIdx))
		args = append(args, *minPrice)
		argIdx++
	}

	if maxPrice != nil {
		conditions = append(conditions, fmt.Sprintf("pp.lowest_price_cents <= $%d", argIdx))
		args = append(args, *maxPrice)
		argIdx++
	}

	whereClause := ""
	if len(conditions) > 0 {
		whereClause = "WHERE " + strings.Join(conditions, " AND ")
	}

	const pricingCTE = `
	WITH product_pricing AS (
		SELECT DISTINCT ON (product_id)
			product_id,
			id::text AS cheapest_offer_id,
			price_cents AS lowest_price_cents,
			COUNT(*) OVER (PARTITION BY product_id)::int AS offers_count
		FROM offers
		WHERE is_active = true
		ORDER BY product_id, price_cents ASC, seller_rating DESC, id ASC
	)
`

	// Total count for pagination
	countQuery := pricingCTE + fmt.Sprintf(`
		SELECT COUNT(*)::int
		FROM products p
		INNER JOIN product_pricing pp ON pp.product_id = p.id
		%s
	`, whereClause)

	var totalItems int
	if err := h.db.QueryRow(r.Context(), countQuery, args...).Scan(&totalItems); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to count products")
		return
	}

	// Paginated items
	offset := (page - 1) * limit
	limitIdx := argIdx
	offsetIdx := argIdx + 1
	listArgs := append(args, limit, offset)

	listQuery := pricingCTE + fmt.Sprintf(`
		SELECT
			p.id::text, p.slug, p.name, p.category, p.platform, p.region, p.genre,
			p.image_url, pp.lowest_price_cents, p.original_price_cents, p.promo_price_cents,
			pp.offers_count, p.sales_count, p.release_date
		FROM products p
		INNER JOIN product_pricing pp ON pp.product_id = p.id
		%s
		ORDER BY %s
		LIMIT $%d OFFSET $%d
	`, whereClause, orderBy, limitIdx, offsetIdx)

	rows, err := h.db.Query(r.Context(), listQuery, listArgs...)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to fetch products")
		return
	}
	defer rows.Close()

	items := make([]models.ProductCard, 0)
	for rows.Next() {
		card, err := scanProductCard(rows)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read product")
			return
		}
		items = append(items, card)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate products")
		return
	}

	totalPages := 0
	if totalItems > 0 {
		totalPages = (totalItems + limit - 1) / limit
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"items": items,
		"pagination": models.Pagination{
			Page:       page,
			Limit:      limit,
			TotalItems: totalItems,
			TotalPages: totalPages,
		},
	})
}

func (h *ProductHandler) Filters(w http.ResponseWriter, r *http.Request) {
	searchTerm := strings.TrimSpace(r.URL.Query().Get("q"))

	var args []any
	whereClause := ""
	if searchTerm != "" {
		args = append(args, "%"+searchTerm+"%", searchTerm)
		whereClause = "WHERE (p.name ILIKE $1 OR word_similarity($2, p.name) >= 0.3)"
	}

	baseCTE := fmt.Sprintf(`
		WITH matched_products AS (
			SELECT
				p.category,
				p.platform,
				p.region,
				p.genre,
				pp.lowest_price_cents
			FROM products p
			INNER JOIN (
				SELECT product_id, MIN(price_cents) AS lowest_price_cents
				FROM offers
				WHERE is_active = true
				GROUP BY product_id
			) pp ON pp.product_id = p.id
			%s
		)
	`, whereClause)

	categories, err := h.queryFacets(r, baseCTE+`SELECT category, COUNT(*)::int FROM matched_products GROUP BY category ORDER BY count DESC, category ASC`, args...)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load category filters")
		return
	}

	platforms, err := h.queryFacets(r, baseCTE+`SELECT platform, COUNT(*)::int FROM matched_products GROUP BY platform ORDER BY count DESC, platform ASC`, args...)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load platform filters")
		return
	}

	regions, err := h.queryFacets(r, baseCTE+`SELECT region, COUNT(*)::int FROM matched_products GROUP BY region ORDER BY count DESC, region ASC`, args...)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load region filters")
		return
	}

	genres, err := h.queryFacets(r, baseCTE+`SELECT genre, COUNT(*)::int FROM matched_products GROUP BY genre ORDER BY count DESC, genre ASC`, args...)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load genre filters")
		return
	}

	var priceRange models.PriceRange
	err = h.db.QueryRow(
		r.Context(),
		baseCTE+`SELECT COALESCE(MIN(lowest_price_cents), 0), COALESCE(MAX(lowest_price_cents), 0) FROM matched_products`,
		args...,
	).Scan(&priceRange.MinCents, &priceRange.MaxCents)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load price range")
		return
	}

	writeJSON(w, http.StatusOK, models.ProductFiltersResponse{
		Categories: categories,
		Platforms:  platforms,
		Regions:    regions,
		Genres:     genres,
		PriceRange: priceRange,
	})
}

func (h *ProductHandler) GetBySlug(w http.ResponseWriter, r *http.Request) {
	slug := strings.TrimSpace(chi.URLParam(r, "slug"))
	if slug == "" {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Product not found")
		return
	}

	var detail models.ProductDetail
	var releaseDate time.Time
	err := h.db.QueryRow(
		r.Context(),
		`SELECT
			p.id::text, p.slug, p.name, p.category, p.description, p.platform, p.region, p.genre,
			p.image_url, COALESCE(MIN(o.price_cents), 0), p.original_price_cents, p.promo_price_cents,
			COUNT(o.id)::int, p.sales_count, p.release_date
		FROM products p
		LEFT JOIN offers o ON o.product_id = p.id AND o.is_active = true
		WHERE p.slug = $1
		GROUP BY p.id`,
		slug,
	).Scan(
		&detail.ID,
		&detail.Slug,
		&detail.Name,
		&detail.Category,
		&detail.Description,
		&detail.Platform,
		&detail.Region,
		&detail.Genre,
		&detail.ImageURL,
		&detail.LowestPriceCents,
		&detail.OriginalPriceCents,
		&detail.PromoPriceCents,
		&detail.OffersCount,
		&detail.SalesCount,
		&releaseDate,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Product not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load product")
		return
	}

	detail.ReleaseDate = releaseDate.Format("2006-01-02")
	detail.DiscountPercent = computeDiscountPercent(detail.OriginalPriceCents, detail.LowestPriceCents)

	rows, err := h.db.Query(
		r.Context(),
		`SELECT id::text, product_id::text, seller_name, seller_rating::float8, price_cents
		 FROM offers
		 WHERE product_id = $1::uuid AND is_active = true
		 ORDER BY price_cents ASC, seller_rating DESC`,
		detail.ID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load offers")
		return
	}
	defer rows.Close()

	offers := make([]models.Offer, 0)
	for rows.Next() {
		var o models.Offer
		if err := rows.Scan(&o.ID, &o.ProductID, &o.SellerName, &o.SellerRating, &o.PriceCents); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read offer")
			return
		}
		offers = append(offers, o)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate offers")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"product": detail,
		"offers":  offers,
	})
}

func (h *ProductHandler) HydrateOffers(w http.ResponseWriter, r *http.Request) {
	rawIDs := parseCSV(r.URL.Query().Get("ids"))
	if len(rawIDs) == 0 {
		writeJSON(w, http.StatusOK, map[string]any{"offers": []models.HydratedOffer{}})
		return
	}
	if len(rawIDs) > 50 {
		writeValidationError(w, "Too many offer IDs requested", map[string]string{"ids": "maximum 50 IDs allowed"})
		return
	}

	for _, id := range rawIDs {
		if _, err := uuid.Parse(id); err != nil {
			writeValidationError(w, "Invalid offer ID format", map[string]string{"ids": "all IDs must be valid UUIDs"})
			return
		}
	}

	rows, err := h.db.Query(
		r.Context(),
		`SELECT
			o.id::text, o.seller_name, o.seller_rating::float8, o.price_cents,
			p.id::text, p.slug, p.name, p.platform, p.region, p.image_url
		FROM offers o
		INNER JOIN products p ON p.id = o.product_id
		WHERE o.id = ANY($1::uuid[]) AND o.is_active = true`,
		rawIDs,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to hydrate offers")
		return
	}
	defer rows.Close()

	offers := make([]models.HydratedOffer, 0)
	for rows.Next() {
		var item models.HydratedOffer
		if err := rows.Scan(
			&item.OfferID,
			&item.SellerName,
			&item.SellerRating,
			&item.UnitPriceCents,
			&item.Product.ID,
			&item.Product.Slug,
			&item.Product.Name,
			&item.Product.Platform,
			&item.Product.Region,
			&item.Product.ImageURL,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read hydrated offer")
			return
		}
		offers = append(offers, item)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate hydrated offers")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"offers": offers})
}

func (h *ProductHandler) queryFacets(r *http.Request, query string, args ...any) ([]models.Facet, error) {
	rows, err := h.db.Query(r.Context(), query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	facets := make([]models.Facet, 0)
	for rows.Next() {
		var f models.Facet
		if err := rows.Scan(&f.Value, &f.Count); err != nil {
			return nil, err
		}
		facets = append(facets, f)
	}
	return facets, rows.Err()
}

func scanProductCard(rows pgx.Rows) (models.ProductCard, error) {
	var c models.ProductCard
	var releaseDate time.Time
	err := rows.Scan(
		&c.ID,
		&c.Slug,
		&c.Name,
		&c.Category,
		&c.Platform,
		&c.Region,
		&c.Genre,
		&c.ImageURL,
		&c.LowestPriceCents,
		&c.OriginalPriceCents,
		&c.PromoPriceCents,
		&c.OffersCount,
		&c.SalesCount,
		&releaseDate,
	)
	if err != nil {
		return c, err
	}
	c.ReleaseDate = releaseDate.Format("2006-01-02")
	c.DiscountPercent = computeDiscountPercent(c.OriginalPriceCents, c.LowestPriceCents)
	return c, nil
}

func sortOrderClause(sort string) (string, bool) {
	switch sort {
	case "popular":
		return "p.sales_count DESC, p.name ASC", true
	case "price_asc":
		return "pp.lowest_price_cents ASC, p.sales_count DESC", true
	case "price_desc":
		return "pp.lowest_price_cents DESC, p.sales_count DESC", true
	case "release_date_desc":
		return "p.release_date DESC, p.sales_count DESC", true
	case "release_date_asc":
		return "p.release_date ASC, p.sales_count DESC", true
	case "name_asc":
		return "p.name ASC", true
	case "name_desc":
		return "p.name DESC", true
	default:
		return "", false
	}
}

func parseCSV(raw string) []string {
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

func parsePositiveInt(raw string, fallback int) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	val, err := strconv.Atoi(raw)
	if err != nil || val < 1 {
		return 0, errors.New("invalid positive int")
	}
	return val, nil
}

func parseOptionalInt(raw string) (*int, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}
	val, err := strconv.Atoi(raw)
	if err != nil || val < 0 {
		return nil, errors.New("invalid non-negative int")
	}
	return &val, nil
}
