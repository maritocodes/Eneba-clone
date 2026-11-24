package handlers

import (
	"encoding/json"
	"math"
	"net/http"
)

type apiErrorBody struct {
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

type apiErrorEnvelope struct {
	Error apiErrorBody `json:"error"`
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, apiErrorEnvelope{
		Error: apiErrorBody{
			Code:    code,
			Message: message,
		},
	})
}

func writeValidationError(w http.ResponseWriter, message string, fields map[string]string) {
	writeJSON(w, http.StatusBadRequest, apiErrorEnvelope{
		Error: apiErrorBody{
			Code:    "VALIDATION_ERROR",
			Message: message,
			Fields:  fields,
		},
	})
}

func decodeJSON(r *http.Request, dst any) error {
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	return dec.Decode(dst)
}

func computeDiscountPercent(originalPriceCents *int, lowestPriceCents int) *int {
	if originalPriceCents == nil || *originalPriceCents <= lowestPriceCents || *originalPriceCents <= 0 {
		return nil
	}
	pct := int(math.Round(float64(*originalPriceCents-lowestPriceCents) * 100.0 / float64(*originalPriceCents)))
	if pct <= 0 {
		return nil
	}
	return &pct
}