package handlers

import (
	"context"
	"errors"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/maritocodes/Eneba-clone/backend/internal/auth"
	"github.com/maritocodes/Eneba-clone/backend/internal/models"
)

const maxItemQuantity = 10

type CartHandler struct {
	db *pgxpool.Pool
}

func NewCartHandler(db *pgxpool.Pool) *CartHandler {
	return &CartHandler{db: db}
}

type addCartItemRequest struct {
	OfferID  string `json:"offerId"`
	Quantity int    `json:"quantity"`
}

type updateCartItemRequest struct {
	Quantity int `json:"quantity"`
}

type mergeCartRequest struct {
	Items []addCartItemRequest `json:"items"`
}

func (h *CartHandler) Get(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	cart, err := h.loadCart(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load cart")
		return
	}

	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) AddItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	var req addCartItemRequest
	if err := decodeJSON(r, &req); err != nil {
		writeValidationError(w, "Invalid JSON payload", nil)
		return
	}

	fields := make(map[string]string)
	if _, err := uuid.Parse(req.OfferID); err != nil {
		fields["offerId"] = "must be a valid UUID"
	}
	if req.Quantity < 1 || req.Quantity > maxItemQuantity {
		fields["quantity"] = "must be between 1 and 10"
	}
	if len(fields) > 0 {
		writeValidationError(w, "Validation failed", fields)
		return
	}

	var isActive bool
	err := h.db.QueryRow(
		r.Context(),
		`SELECT is_active FROM offers WHERE id = $1::uuid`,
		req.OfferID,
	).Scan(&isActive)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Offer not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to verify offer")
		return
	}
	if !isActive {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Offer is no longer active")
		return
	}

	_, err = h.db.Exec(
		r.Context(),
		`INSERT INTO cart_items (user_id, offer_id, quantity)
		 VALUES ($1::uuid, $2::uuid, $3)
		 ON CONFLICT (user_id, offer_id)
		 DO UPDATE SET
			quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $4),
			updated_at = now()`,
		userID, req.OfferID, req.Quantity, maxItemQuantity,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to add item to cart")
		return
	}

	cart, err := h.loadCart(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load cart")
		return
	}

	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) UpdateItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	offerID := chi.URLParam(r, "offerId")
	if _, err := uuid.Parse(offerID); err != nil {
		writeValidationError(w, "Invalid offerId", map[string]string{"offerId": "must be a valid UUID"})
		return
	}

	var req updateCartItemRequest
	if err := decodeJSON(r, &req); err != nil {
		writeValidationError(w, "Invalid JSON payload", nil)
		return
	}
	if req.Quantity < 0 || req.Quantity > maxItemQuantity {
		writeValidationError(w, "Validation failed", map[string]string{"quantity": "must be between 0 and 10"})
		return
	}

	if req.Quantity == 0 {
		tag, err := h.db.Exec(
			r.Context(),
			`DELETE FROM cart_items WHERE user_id = $1::uuid AND offer_id = $2::uuid`,
			userID, offerID,
		)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to remove cart item")
			return
		}
		if tag.RowsAffected() == 0 {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Item not found in cart")
			return
		}
	} else {
		tag, err := h.db.Exec(
			r.Context(),
			`UPDATE cart_items
			 SET quantity = $3, updated_at = now()
			 WHERE user_id = $1::uuid AND offer_id = $2::uuid`,
			userID, offerID, req.Quantity,
		)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to update cart item")
			return
		}
		if tag.RowsAffected() == 0 {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Item not found in cart")
			return
		}
	}

	cart, err := h.loadCart(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load cart")
		return
	}

	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) RemoveItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	offerID := chi.URLParam(r, "offerId")
	if _, err := uuid.Parse(offerID); err != nil {
		writeValidationError(w, "Invalid offerId", map[string]string{"offerId": "must be a valid UUID"})
		return
	}

	_, err := h.db.Exec(
		r.Context(),
		`DELETE FROM cart_items WHERE user_id = $1::uuid AND offer_id = $2::uuid`,
		userID, offerID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to remove cart item")
		return
	}

	cart, err := h.loadCart(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load cart")
		return
	}

	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) Merge(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}

	var req mergeCartRequest
	if err := decodeJSON(r, &req); err != nil {
		writeValidationError(w, "Invalid JSON payload", nil)
		return
	}

	if len(req.Items) > 50 {
		writeValidationError(w, "Too many items to merge", map[string]string{"items": "maximum 50 items allowed"})
		return
	}

	tx, err := h.db.Begin(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to start cart merge")
		return
	}
	defer tx.Rollback(r.Context())

	for _, item := range req.Items {
		if _, err := uuid.Parse(item.OfferID); err != nil {
			continue
		}
		if item.Quantity < 1 {
			continue
		}
		qty := item.Quantity
		if qty > maxItemQuantity {
			qty = maxItemQuantity
		}

		// Silently skips non-existent or inactive offers so login never breaks
		_, err := tx.Exec(
			r.Context(),
			`INSERT INTO cart_items (user_id, offer_id, quantity)
			 SELECT $1::uuid, o.id, $3
			 FROM offers o
			 WHERE o.id = $2::uuid AND o.is_active = true
			 ON CONFLICT (user_id, offer_id)
			 DO UPDATE SET
				quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $4),
				updated_at = now()`,
			userID, item.OfferID, qty, maxItemQuantity,
		)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to merge cart items")
			return
		}
	}

	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to commit cart merge")
		return
	}

	cart, err := h.loadCart(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load cart")
		return
	}

	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) loadCart(ctx context.Context, userID string) (models.Cart, error) {
	rows, err := h.db.Query(
		ctx,
		`SELECT
			ci.offer_id::text, ci.quantity, o.price_cents, o.seller_name, o.seller_rating::float8,
			p.id::text, p.slug, p.name, p.platform, p.region, p.image_url
		FROM cart_items ci
		INNER JOIN offers o ON o.id = ci.offer_id
		INNER JOIN products p ON p.id = o.product_id
		WHERE ci.user_id = $1::uuid
		ORDER BY ci.created_at ASC`,
		userID,
	)
	if err != nil {
		return models.Cart{}, err
	}
	defer rows.Close()

	cart := models.Cart{
		Items: make([]models.CartItem, 0),
	}

	for rows.Next() {
		var item models.CartItem
		if err := rows.Scan(
			&item.OfferID,
			&item.Quantity,
			&item.UnitPriceCents,
			&item.SellerName,
			&item.SellerRating,
			&item.Product.ID,
			&item.Product.Slug,
			&item.Product.Name,
			&item.Product.Platform,
			&item.Product.Region,
			&item.Product.ImageURL,
		); err != nil {
			return models.Cart{}, err
		}

		item.LineTotalCents = item.UnitPriceCents * item.Quantity
		cart.ItemCount += item.Quantity
		cart.TotalPriceCents += item.LineTotalCents
		cart.Items = append(cart.Items, item)
	}

	if err := rows.Err(); err != nil {
		return models.Cart{}, err
	}

	return cart, nil
}