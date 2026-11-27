package handlers

import (
	"regexp"
	"testing"
)

func TestComputeDiscountPercent(t *testing.T) {
	orig5999 := 5999
	orig3000 := 3000
	orig2000 := 2000

	if got := computeDiscountPercent(nil, 3299); got != nil {
		t.Fatalf("expected nil when originalPriceCents is nil, got %d", *got)
	}
	if got := computeDiscountPercent(&orig2000, 3299); got != nil {
		t.Fatalf("expected nil when originalPriceCents < lowestPriceCents, got %d", *got)
	}
	if got := computeDiscountPercent(&orig3000, 3000); got != nil {
		t.Fatalf("expected nil when no discount exists, got %d", *got)
	}

	// (5999 - 3299) / 5999 = 2700 / 5999 = 45.0075% -> 45
	got := computeDiscountPercent(&orig5999, 3299)
	if got == nil || *got != 45 {
		t.Fatalf("expected 45%% discount, got %v", got)
	}
}

func TestGenerateDigitalKey(t *testing.T) {
	pattern := regexp.MustCompile(`^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}(-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}){3}$`)
	seen := make(map[string]struct{}, 50)

	for range 50 {
		key, err := generateDigitalKey()
		if err != nil {
			t.Fatalf("unexpected key generation error: %v", err)
		}
		if !pattern.MatchString(key) {
			t.Fatalf("key %q does not match expected XXXX-XXXX-XXXX-XXXX format", key)
		}
		seen[key] = struct{}{}
	}

	if len(seen) != 50 {
		t.Fatalf("expected 50 unique keys, got %d", len(seen))
	}
}