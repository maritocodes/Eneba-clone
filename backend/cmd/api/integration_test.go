package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"

	"github.com/maritocodes/Eneba-clone/backend/internal/auth"
	"github.com/maritocodes/Eneba-clone/backend/internal/db"
	"github.com/maritocodes/Eneba-clone/backend/internal/handlers"
	"github.com/maritocodes/Eneba-clone/backend/internal/models"
)

func setupTestRouter(t *testing.T) (*chi.Mux, *pgxpool.Pool) {
	t.Helper()

	// Support running `go test ./...` from either /backend or repo root
	_ = godotenv.Load(".env")
	_ = godotenv.Load(filepath.Join("..", "..", "backend", ".env"))

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		t.Skip("DATABASE_URL not set; skipping PostgreSQL integration tests")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := db.NewPool(ctx, dbURL)
	if err != nil {
		t.Fatalf("failed to connect to test database: %v", err)
	}
	t.Cleanup(pool.Close)

	authSvc := auth.NewService("integration-test-jwt-secret")
	healthHandler := handlers.NewHealthHandler(pool)
	authHandler := handlers.NewAuthHandler(pool, authSvc)
	productHandler := handlers.NewProductHandler(pool)
	homepageHandler := handlers.NewHomepageHandler(pool)
	cartHandler := handlers.NewCartHandler(pool)
	checkoutHandler := handlers.NewCheckoutHandler(pool)

	r := chi.NewRouter()
	r.Use(middleware.Recoverer)

	r.Route("/api/v1", func(r chi.Router) {
		r.Get("/health", healthHandler.Check)
		r.Post("/auth/register", authHandler.Register)
		r.Post("/auth/login", authHandler.Login)
		r.Get("/homepage", homepageHandler.Get)
		r.Get("/products", productHandler.List)
		r.Get("/products/filters", productHandler.Filters)
		r.Get("/products/{slug}", productHandler.GetBySlug)
		r.Get("/offers", productHandler.HydrateOffers)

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

	return r, pool
}

func TestTypoSearchFiltersAndProductDetail(t *testing.T) {
	router, _ := setupTestRouter(t)

	// 1. Typo-tolerant search for Elden Ring
	reqSearch := httptest.NewRequest(http.MethodGet, "/api/v1/products?q=eldn+rng", nil)
	recSearch := httptest.NewRecorder()
	router.ServeHTTP(recSearch, reqSearch)
	if recSearch.Code != http.StatusOK {
		t.Fatalf("expected 200 on search, got %d: %s", recSearch.Code, recSearch.Body.String())
	}

	var searchResp struct {
		Items []models.ProductCard `json:"items"`
	}
	if err := json.Unmarshal(recSearch.Body.Bytes(), &searchResp); err != nil {
		t.Fatalf("decode search response: %v", err)
	}
	if len(searchResp.Items) == 0 || searchResp.Items[0].Slug != "elden-ring-steam-global" {
		t.Fatalf("expected elden-ring-steam-global in typo search results, got %+v", searchResp.Items)
	}

	// 2. Filter by Steam + price range
	reqFilter := httptest.NewRequest(http.MethodGet, "/api/v1/products?platform=Steam&min_price_cents=1000&max_price_cents=4000&sort=price_asc", nil)
	recFilter := httptest.NewRecorder()
	router.ServeHTTP(recFilter, reqFilter)
	if recFilter.Code != http.StatusOK {
		t.Fatalf("expected 200 on filtered list, got %d", recFilter.Code)
	}

	var filterResp struct {
		Items []models.ProductCard `json:"items"`
	}
	if err := json.Unmarshal(recFilter.Body.Bytes(), &filterResp); err != nil {
		t.Fatalf("decode filter response: %v", err)
	}
	for i, item := range filterResp.Items {
		if item.Platform != "Steam" {
			t.Fatalf("expected Steam platform, got %s", item.Platform)
		}
		if item.LowestPriceCents < 1000 || item.LowestPriceCents > 4000 {
			t.Fatalf("price %d out of range [1000, 4000]", item.LowestPriceCents)
		}
		if i > 0 && item.LowestPriceCents < filterResp.Items[i-1].LowestPriceCents {
			t.Fatal("expected items sorted by price_asc")
		}
	}

	// 3. Product detail excludes inactive offers (Elden Ring has a 100-cent inactive offer)
	reqDetail := httptest.NewRequest(http.MethodGet, "/api/v1/products/elden-ring-steam-global", nil)
	recDetail := httptest.NewRecorder()
	router.ServeHTTP(recDetail, reqDetail)
	if recDetail.Code != http.StatusOK {
		t.Fatalf("expected 200 on product detail, got %d", recDetail.Code)
	}

	var detailResp struct {
		Product models.ProductDetail `json:"product"`
		Offers  []models.Offer       `json:"offers"`
	}
	if err := json.Unmarshal(recDetail.Body.Bytes(), &detailResp); err != nil {
		t.Fatalf("decode product detail: %v", err)
	}
	if len(detailResp.Offers) == 0 {
		t.Fatal("expected active offers for Elden Ring")
	}
	for _, o := range detailResp.Offers {
		if o.PriceCents == 100 {
			t.Fatal("inactive 100-cent offer leaked into active offers")
		}
	}
}

func TestAuthMergeAndAtomicCheckout(t *testing.T) {
	router, pool := setupTestRouter(t)

	testEmail := fmt.Sprintf("test_%d@example.com", time.Now().UnixNano())
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_, _ = pool.Exec(ctx, `DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE user_id IN (SELECT id FROM users WHERE email = $1))`, testEmail)
		_, _ = pool.Exec(ctx, `DELETE FROM orders WHERE user_id IN (SELECT id FROM users WHERE email = $1)`, testEmail)
		_, _ = pool.Exec(ctx, `DELETE FROM cart_items WHERE user_id IN (SELECT id FROM users WHERE email = $1)`, testEmail)
		_, _ = pool.Exec(ctx, `DELETE FROM users WHERE email = $1`, testEmail)
	})

	// Pick an active offer ID from DB
	var offerID string
	var offerPrice int
	err := pool.QueryRow(
		context.Background(),
		`SELECT id::text, price_cents FROM offers WHERE is_active = true ORDER BY price_cents ASC LIMIT 1`,
	).Scan(&offerID, &offerPrice)
	if err != nil {
		t.Fatalf("fetch active offer: %v", err)
	}

	// 1. Register user
	regBody, _ := json.Marshal(map[string]string{
		"username": "test_runner",
		"email":    testEmail,
		"password": "password123",
	})
	reqReg := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewReader(regBody))
	reqReg.Header.Set("Content-Type", "application/json")
	recReg := httptest.NewRecorder()
	router.ServeHTTP(recReg, reqReg)
	if recReg.Code != http.StatusCreated {
		t.Fatalf("expected 201 on register, got %d: %s", recReg.Code, recReg.Body.String())
	}

	var authResp struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal(recReg.Body.Bytes(), &authResp); err != nil || authResp.Token == "" {
		t.Fatalf("expected token in register response, got %s", recReg.Body.String())
	}

	// 2. Merge guest cart (qty = 2)
	mergeBody, _ := json.Marshal(map[string]any{
		"items": []map[string]any{
			{"offerId": offerID, "quantity": 2},
		},
	})
	reqMerge := httptest.NewRequest(http.MethodPost, "/api/v1/cart/merge", bytes.NewReader(mergeBody))
	reqMerge.Header.Set("Authorization", "Bearer "+authResp.Token)
	reqMerge.Header.Set("Content-Type", "application/json")
	recMerge := httptest.NewRecorder()
	router.ServeHTTP(recMerge, reqMerge)
	if recMerge.Code != http.StatusOK {
		t.Fatalf("expected 200 on cart merge, got %d: %s", recMerge.Code, recMerge.Body.String())
	}

	var cartResp models.Cart
	if err := json.Unmarshal(recMerge.Body.Bytes(), &cartResp); err != nil {
		t.Fatalf("decode cart: %v", err)
	}
	if cartResp.TotalPriceCents != offerPrice*2 || cartResp.ItemCount != 2 {
		t.Fatalf("expected total=%d count=2, got total=%d count=%d", offerPrice*2, cartResp.TotalPriceCents, cartResp.ItemCount)
	}

	// 3. Checkout -> 201 with 2 individual digital keys
	reqCheckout := httptest.NewRequest(http.MethodPost, "/api/v1/checkout", bytes.NewReader([]byte(`{"paymentMethod":"simulated"}`)))
	reqCheckout.Header.Set("Authorization", "Bearer "+authResp.Token)
	reqCheckout.Header.Set("Content-Type", "application/json")
	recCheckout := httptest.NewRecorder()
	router.ServeHTTP(recCheckout, reqCheckout)
	if recCheckout.Code != http.StatusCreated {
		t.Fatalf("expected 201 on checkout, got %d: %s", recCheckout.Code, recCheckout.Body.String())
	}

	var checkoutResp struct {
		Order models.OrderDetail `json:"order"`
	}
	if err := json.Unmarshal(recCheckout.Body.Bytes(), &checkoutResp); err != nil {
		t.Fatalf("decode checkout response: %v", err)
	}
	if checkoutResp.Order.TotalPriceCents != offerPrice*2 {
		t.Fatalf("expected order total %d, got %d", offerPrice*2, checkoutResp.Order.TotalPriceCents)
	}
	if len(checkoutResp.Order.Items) != 2 {
		t.Fatalf("expected 2 order_item rows (1 per key), got %d", len(checkoutResp.Order.Items))
	}
	if checkoutResp.Order.Items[0].DigitalKey == checkoutResp.Order.Items[1].DigitalKey {
		t.Fatal("expected distinct digital keys for each item")
	}

	// 4. Cart is now empty
	reqCart := httptest.NewRequest(http.MethodGet, "/api/v1/cart", nil)
	reqCart.Header.Set("Authorization", "Bearer "+authResp.Token)
	recCart := httptest.NewRecorder()
	router.ServeHTTP(recCart, reqCart)
	if recCart.Code != http.StatusOK {
		t.Fatalf("expected 200 on get cart, got %d", recCart.Code)
	}

	var postCart models.Cart
	if err := json.Unmarshal(recCart.Body.Bytes(), &postCart); err != nil {
		t.Fatalf("decode post-checkout cart: %v", err)
	}
	if postCart.ItemCount != 0 || len(postCart.Items) != 0 {
		t.Fatalf("expected empty cart after checkout, got %+v", postCart)
	}
}

func TestDBConstraintsSalesCountAndOrderIsolation(t *testing.T) {
	router, pool := setupTestRouter(t)
	ctx := context.Background()

	userAEmail := fmt.Sprintf("user_a_%d@example.com", time.Now().UnixNano())
	userBEmail := fmt.Sprintf("user_b_%d@example.com", time.Now().UnixNano())

	t.Cleanup(func() {
		cleanupCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		for _, email := range []string{userAEmail, userBEmail} {
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE user_id IN (SELECT id FROM users WHERE email = $1))`, email)
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM orders WHERE user_id IN (SELECT id FROM users WHERE email = $1)`, email)
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM cart_items WHERE user_id IN (SELECT id FROM users WHERE email = $1)`, email)
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM users WHERE email = $1`, email)
		}
	})

	register := func(username, email string) (int, string) {
		body, _ := json.Marshal(map[string]string{
			"username": username,
			"email":    email,
			"password": "password123",
		})
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		var resp struct {
			Token string `json:"token"`
		}
		_ = json.Unmarshal(rec.Body.Bytes(), &resp)
		return rec.Code, resp.Token
	}

	codeA, tokenA := register("user_a", userAEmail)
	if codeA != http.StatusCreated || tokenA == "" {
		t.Fatalf("expected 201 registering user A, got %d", codeA)
	}

	// 1. Unique email constraint -> 409 EMAIL_TAKEN
	dupCode, _ := register("user_a_dup", userAEmail)
	if dupCode != http.StatusConflict {
		t.Fatalf("expected 409 on duplicate email, got %d", dupCode)
	}

	// Grab a product + active offer and record baseline sales_count
	var productID, offerID string
	var initialSales int
	err := pool.QueryRow(ctx, `
		SELECT p.id::text, p.sales_count, o.id::text
		FROM products p
		INNER JOIN offers o ON o.product_id = p.id AND o.is_active = true
		WHERE p.slug = 'elden-ring-steam-global'
		ORDER BY o.price_cents ASC
		LIMIT 1
	`).Scan(&productID, &initialSales, &offerID)
	if err != nil {
		t.Fatalf("fetch elden ring product/offer: %v", err)
	}

	// Reset sales_count in cleanup so repeated runs stay predictable
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `UPDATE products SET sales_count = $1 WHERE id = $2::uuid`, initialSales, productID)
	})

	// 2. Add 2 items, update to 3, then checkout -> sales_count increases by 3
	addBody, _ := json.Marshal(map[string]any{"offerId": offerID, "quantity": 2})
	reqAdd := httptest.NewRequest(http.MethodPost, "/api/v1/cart/items", bytes.NewReader(addBody))
	reqAdd.Header.Set("Authorization", "Bearer "+tokenA)
	reqAdd.Header.Set("Content-Type", "application/json")
	recAdd := httptest.NewRecorder()
	router.ServeHTTP(recAdd, reqAdd)
	if recAdd.Code != http.StatusOK {
		t.Fatalf("expected 200 adding item, got %d: %s", recAdd.Code, recAdd.Body.String())
	}

	patchBody, _ := json.Marshal(map[string]any{"quantity": 3})
	reqPatch := httptest.NewRequest(http.MethodPatch, "/api/v1/cart/items/"+offerID, bytes.NewReader(patchBody))
	reqPatch.Header.Set("Authorization", "Bearer "+tokenA)
	reqPatch.Header.Set("Content-Type", "application/json")
	recPatch := httptest.NewRecorder()
	router.ServeHTTP(recPatch, reqPatch)
	if recPatch.Code != http.StatusOK {
		t.Fatalf("expected 200 updating quantity, got %d: %s", recPatch.Code, recPatch.Body.String())
	}

	reqCheckout := httptest.NewRequest(http.MethodPost, "/api/v1/checkout", bytes.NewReader([]byte(`{"paymentMethod":"simulated"}`)))
	reqCheckout.Header.Set("Authorization", "Bearer "+tokenA)
	reqCheckout.Header.Set("Content-Type", "application/json")
	recCheckout := httptest.NewRecorder()
	router.ServeHTTP(recCheckout, reqCheckout)
	if recCheckout.Code != http.StatusCreated {
		t.Fatalf("expected 201 on checkout, got %d: %s", recCheckout.Code, recCheckout.Body.String())
	}

	var checkoutResp struct {
		Order models.OrderDetail `json:"order"`
	}
	_ = json.Unmarshal(recCheckout.Body.Bytes(), &checkoutResp)

	var updatedSales int
	if err := pool.QueryRow(ctx, `SELECT sales_count FROM products WHERE id = $1::uuid`, productID).Scan(&updatedSales); err != nil {
		t.Fatalf("query updated sales_count: %v", err)
	}
	if updatedSales != initialSales+3 {
		t.Fatalf("expected sales_count=%d after buying 3 keys, got %d", initialSales+3, updatedSales)
	}

	// 3. Order ownership check: User B cannot read User A's order
	codeB, tokenB := register("user_b", userBEmail)
	if codeB != http.StatusCreated || tokenB == "" {
		t.Fatalf("expected 201 registering user B, got %d", codeB)
	}

	reqOtherOrder := httptest.NewRequest(http.MethodGet, "/api/v1/orders/"+checkoutResp.Order.ID, nil)
	reqOtherOrder.Header.Set("Authorization", "Bearer "+tokenB)
	recOtherOrder := httptest.NewRecorder()
	router.ServeHTTP(recOtherOrder, reqOtherOrder)
	if recOtherOrder.Code != http.StatusNotFound {
		t.Fatalf("expected 404 when user B requests user A's order, got %d", recOtherOrder.Code)
	}
}
