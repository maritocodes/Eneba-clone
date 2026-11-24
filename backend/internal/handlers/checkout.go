package handlers

import (
	"crypto/rand"
	"errors"
	"io"
	"math/big"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/maritocodes/Eneba-clone/backend/internal/auth"
	"github.com/maritocodes/Eneba-clone/backend/internal/models"
)

// Unambiguous uppercase alphanumeric characters (excludes 0/O and 1/I)
const keyAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

type CheckoutHandler struct {
	db *pgxpool.Pool
}

func NewCheckoutHandler(db *pgxpool.Pool) *CheckoutHandler {
	return &CheckoutHandler{db: db}
}

type checkoutRequest struct {
	PaymentMethod string `json:"paymentMethod"`
}

func (h *CheckoutHandler) Checkout(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	// Request body is optional for simulated checkout
	var req checkoutRequest
	if err := decodeJSON(r, &req); err != nil && !errors.Is(err, io.EOF) {
		writeValidationError(w, "Invalid JSON payload", nil)
		return
	}
	if req.PaymentMethod != "" && req.PaymentMethod != "simulated" {
		writeValidationError(w, "Unsupported payment method", map[string]string{
			"paymentMethod": "only 'simulated' is supported",
		})
		return
	}

	ctx := r.Context()
	tx, err := h.db.Begin(ctx)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to start checkout transaction")
		return
	}
	defer tx.Rollback(ctx)

	type checkoutCartRow struct {
		offerID    string
		quantity   int
		sellerName string
		priceCents int
		isActive   bool
		productID  string
		slug       string
		name       string
		platform   string
		region     string
		imageURL   string
	}

	rows, err := tx.Query(
		ctx,
		`SELECT
			ci.offer_id::text, ci.quantity, o.seller_name, o.price_cents, o.is_active,
			p.id::text, p.slug, p.name, p.platform, p.region, p.image_url
		FROM cart_items ci
		INNER JOIN offers o ON o.id = ci.offer_id
		INNER JOIN products p ON p.id = o.product_id
		WHERE ci.user_id = $1::uuid
		ORDER BY ci.created_at ASC
		FOR UPDATE OF ci`,
		userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read cart for checkout")
		return
	}

	var cartRows []checkoutCartRow
	for rows.Next() {
		var row checkoutCartRow
		if err := rows.Scan(
			&row.offerID,
			&row.quantity,
			&row.sellerName,
			&row.priceCents,
			&row.isActive,
			&row.productID,
			&row.slug,
			&row.name,
			&row.platform,
			&row.region,
			&row.imageURL,
		); err != nil {
			rows.Close()
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to scan cart item")
			return
		}
		cartRows = append(cartRows, row)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate cart items")
		return
	}

	if len(cartRows) == 0 {
		writeError(w, http.StatusBadRequest, "CART_EMPTY", "Cannot checkout with an empty cart")
		return
	}

	totalPriceCents := 0
	salesByProduct := make(map[string]int)
	for _, row := range cartRows {
		if !row.isActive {
			writeError(w, http.StatusConflict, "OFFER_UNAVAILABLE", "One or more offers in your cart are no longer available")
			return
		}
		totalPriceCents += row.priceCents * row.quantity
		salesByProduct[row.productID] += row.quantity
	}

	order := models.OrderDetail{
		TotalPriceCents: totalPriceCents,
		Status:          "completed",
		Items:           make([]models.OrderItem, 0),
	}

	err = tx.QueryRow(
		ctx,
		`INSERT INTO orders (user_id, total_price_cents, status)
		 VALUES ($1::uuid, $2, 'completed')
		 RETURNING id::text, created_at`,
		userID, totalPriceCents,
	).Scan(&order.ID, &order.CreatedAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to create order")
		return
	}

	// Expand quantity into 1 row = 1 generated digital key
	for _, row := range cartRows {
		for range row.quantity {
			key, err := generateDigitalKey()
			if err != nil {
				writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to generate digital key")
				return
			}

			var itemID string
			err = tx.QueryRow(
				ctx,
				`INSERT INTO order_items (order_id, product_id, offer_id, seller_name, unit_price_cents, digital_key)
				 VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6)
				 RETURNING id::text`,
				order.ID, row.productID, row.offerID, row.sellerName, row.priceCents, key,
			).Scan(&itemID)
			if err != nil {
				writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to record order item")
				return
			}

			order.Items = append(order.Items, models.OrderItem{
				ID:             itemID,
				ProductID:      row.productID,
				ProductSlug:    row.slug,
				ProductName:    row.name,
				Platform:       row.platform,
				Region:         row.region,
				ImageURL:       row.imageURL,
				SellerName:     row.sellerName,
				UnitPriceCents: row.priceCents,
				DigitalKey:     key,
			})
		}
	}

	for productID, qty := range salesByProduct {
		if _, err := tx.Exec(
			ctx,
			`UPDATE products SET sales_count = sales_count + $1 WHERE id = $2::uuid`,
			qty, productID,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to update product sales count")
			return
		}
	}

	if _, err := tx.Exec(ctx, `DELETE FROM cart_items WHERE user_id = $1::uuid`, userID); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to clear cart")
		return
	}

	if err := tx.Commit(ctx); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to commit checkout")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{"order": order})
}

func (h *CheckoutHandler) ListOrders(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	rows, err := h.db.Query(
		r.Context(),
		`SELECT id::text, total_price_cents, status, created_at
		 FROM orders
		 WHERE user_id = $1::uuid
		 ORDER BY created_at DESC`,
		userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load orders")
		return
	}
	defer rows.Close()

	orders := make([]models.OrderDetail, 0)
	orderIndex := make(map[string]int)
	orderIDs := make([]string, 0)

	for rows.Next() {
		var o models.OrderDetail
		if err := rows.Scan(&o.ID, &o.TotalPriceCents, &o.Status, &o.CreatedAt); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read order")
			return
		}
		o.Items = make([]models.OrderItem, 0)
		orderIndex[o.ID] = len(orders)
		orderIDs = append(orderIDs, o.ID)
		orders = append(orders, o)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate orders")
		return
	}

	if len(orderIDs) == 0 {
		writeJSON(w, http.StatusOK, map[string]any{"orders": orders})
		return
	}

	itemRows, err := h.db.Query(
		r.Context(),
		`SELECT
			oi.order_id::text, oi.id::text, oi.product_id::text, p.slug, p.name,
			p.platform, p.region, p.image_url, oi.seller_name, oi.unit_price_cents, oi.digital_key
		FROM order_items oi
		INNER JOIN products p ON p.id = oi.product_id
		WHERE oi.order_id = ANY($1::uuid[])
		ORDER BY oi.id ASC`,
		orderIDs,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load order items")
		return
	}
	defer itemRows.Close()

	for itemRows.Next() {
		var orderID string
		var item models.OrderItem
		if err := itemRows.Scan(
			&orderID,
			&item.ID,
			&item.ProductID,
			&item.ProductSlug,
			&item.ProductName,
			&item.Platform,
			&item.Region,
			&item.ImageURL,
			&item.SellerName,
			&item.UnitPriceCents,
			&item.DigitalKey,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read order item")
			return
		}
		if idx, exists := orderIndex[orderID]; exists {
			orders[idx].Items = append(orders[idx].Items, item)
		}
	}
	if err := itemRows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate order items")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"orders": orders})
}

func (h *CheckoutHandler) GetOrder(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	orderID := strings.TrimSpace(chi.URLParam(r, "id"))
	if _, err := uuid.Parse(orderID); err != nil {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Order not found")
		return
	}

	var order models.OrderDetail
	err := h.db.QueryRow(
		r.Context(),
		`SELECT id::text, total_price_cents, status, created_at
		 FROM orders
		 WHERE id = $1::uuid AND user_id = $2::uuid`,
		orderID, userID,
	).Scan(&order.ID, &order.TotalPriceCents, &order.Status, &order.CreatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Order not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load order")
		return
	}

	order.Items = make([]models.OrderItem, 0)
	rows, err := h.db.Query(
		r.Context(),
		`SELECT
			oi.id::text, oi.product_id::text, p.slug, p.name, p.platform, p.region,
			p.image_url, oi.seller_name, oi.unit_price_cents, oi.digital_key
		FROM order_items oi
		INNER JOIN products p ON p.id = oi.product_id
		WHERE oi.order_id = $1::uuid
		ORDER BY oi.id ASC`,
		order.ID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load order items")
		return
	}
	defer rows.Close()

	for rows.Next() {
		var item models.OrderItem
		if err := rows.Scan(
			&item.ID,
			&item.ProductID,
			&item.ProductSlug,
			&item.ProductName,
			&item.Platform,
			&item.Region,
			&item.ImageURL,
			&item.SellerName,
			&item.UnitPriceCents,
			&item.DigitalKey,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to read order item")
			return
		}
		order.Items = append(order.Items, item)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to iterate order items")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"order": order})
}

func generateDigitalKey() (string, error) {
	const groups = 4
	const groupLen = 4
	maxIdx := big.NewInt(int64(len(keyAlphabet)))

	var b strings.Builder
	b.Grow(groups*groupLen + (groups - 1))

	for g := range groups {
		if g > 0 {
			b.WriteByte('-')
		}
		for range groupLen {
			n, err := rand.Int(rand.Reader, maxIdx)
			if err != nil {
				return "", err
			}
			b.WriteByte(keyAlphabet[n.Int64()])
		}
	}
	return b.String(), nil
}