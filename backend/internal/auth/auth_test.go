package auth

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestPasswordHashAndCheck(t *testing.T) {
	svc := NewService("test-secret-key-at-least-32-chars")

	hash, err := svc.HashPassword("supersecret123")
	if err != nil {
		t.Fatalf("unexpected hash error: %v", err)
	}
	if hash == "" || hash == "supersecret123" {
		t.Fatal("expected bcrypt hash distinct from plaintext password")
	}

	if !svc.CheckPassword(hash, "supersecret123") {
		t.Fatal("expected valid password to match hash")
	}
	if svc.CheckPassword(hash, "wrongpassword") {
		t.Fatal("expected wrong password not to match hash")
	}
}

func TestTokenAndMiddleware(t *testing.T) {
	svc := NewService("test-secret-key-at-least-32-chars")

	token, err := svc.GenerateToken("user-123")
	if err != nil {
		t.Fatalf("unexpected token error: %v", err)
	}

	userID, err := svc.ParseToken(token)
	if err != nil {
		t.Fatalf("unexpected parse error: %v", err)
	}
	if userID != "user-123" {
		t.Fatalf("expected user-123, got %s", userID)
	}

	// Wrong secret must fail
	otherSvc := NewService("different-secret-key-at-least-32-chars")
	if _, err := otherSvc.ParseToken(token); err == nil {
		t.Fatal("expected token signed with different secret to fail")
	}

	// Protected handler middleware check
	protected := svc.RequireAuth(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ctxUserID, ok := UserIDFromContext(r.Context())
		if !ok || ctxUserID != "user-123" {
			t.Fatalf("expected user-123 in context, got %q (ok=%v)", ctxUserID, ok)
		}
		w.WriteHeader(http.StatusOK)
	}))

	// Missing header -> 401
	reqMissing := httptest.NewRequest(http.MethodGet, "/protected", nil)
	recMissing := httptest.NewRecorder()
	protected.ServeHTTP(recMissing, reqMissing)
	if recMissing.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for missing token, got %d", recMissing.Code)
	}

	// Valid Bearer header -> 200
	reqValid := httptest.NewRequest(http.MethodGet, "/protected", nil)
	reqValid.Header.Set("Authorization", "Bearer "+token)
	recValid := httptest.NewRecorder()
	protected.ServeHTTP(recValid, reqValid)
	if recValid.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid token, got %d", recValid.Code)
	}
}