package models

import "time"

type User struct {
	ID        string    `json:"id"`
	Username  string    `json:"username"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"createdAt"`
}

type ProductCard struct {
	ID                 string  `json:"id"`
	Slug               string  `json:"slug"`
	Name               string  `json:"name"`
	Category           string  `json:"category"`
	Platform           string  `json:"platform"`
	Region             string  `json:"region"`
	Genre              string  `json:"genre"`
	ImageURL           string  `json:"imageUrl"`
	CheapestOfferID    *string `json:"cheapestOfferId,omitempty"`
	LowestPriceCents   int     `json:"lowestPriceCents"`
	OriginalPriceCents *int    `json:"originalPriceCents"`
	PromoPriceCents    *int    `json:"promoPriceCents"`
	DiscountPercent    *int    `json:"discountPercent"`
	OffersCount        int     `json:"offersCount"`
	SalesCount         int     `json:"salesCount"`
	ReleaseDate        string  `json:"releaseDate"`
}

type ProductDetail struct {
	ProductCard
	Description string `json:"description"`
}

type Offer struct {
	ID           string  `json:"id"`
	ProductID    string  `json:"productId"`
	SellerName   string  `json:"sellerName"`
	SellerRating float64 `json:"sellerRating"`
	PriceCents   int     `json:"priceCents"`
}

type ProductSummary struct {
	ID       string `json:"id"`
	Slug     string `json:"slug"`
	Name     string `json:"name"`
	Platform string `json:"platform"`
	Region   string `json:"region"`
	ImageURL string `json:"imageUrl"`
}

type HydratedOffer struct {
	OfferID        string         `json:"offerId"`
	SellerName     string         `json:"sellerName"`
	SellerRating   float64        `json:"sellerRating"`
	UnitPriceCents int            `json:"unitPriceCents"`
	Product        ProductSummary `json:"product"`
}

type Pagination struct {
	Page       int `json:"page"`
	Limit      int `json:"limit"`
	TotalItems int `json:"totalItems"`
	TotalPages int `json:"totalPages"`
}

type Facet struct {
	Value string `json:"value"`
	Count int    `json:"count"`
}

type PriceRange struct {
	MinCents int `json:"minCents"`
	MaxCents int `json:"maxCents"`
}

type ProductFiltersResponse struct {
	Categories []Facet    `json:"categories"`
	Platforms  []Facet    `json:"platforms"`
	Regions    []Facet    `json:"regions"`
	Genres     []Facet    `json:"genres"`
	PriceRange PriceRange `json:"priceRange"`
}

type HomepageBlock struct {
	ID       string  `json:"id"`
	Type     string  `json:"type"`
	Title    string  `json:"title"`
	Subtitle *string `json:"subtitle"`
	Data     any     `json:"data"`
}

type BannerData struct {
	ImageURL string `json:"imageUrl"`
	CTAText  string `json:"ctaText"`
	CTAHref  string `json:"ctaHref"`
}

type ProductCarouselData struct {
	ViewAllHref string        `json:"viewAllHref"`
	Products    []ProductCard `json:"products"`
}

type CartItem struct {
	OfferID        string         `json:"offerId"`
	Quantity       int            `json:"quantity"`
	UnitPriceCents int            `json:"unitPriceCents"`
	LineTotalCents int            `json:"lineTotalCents"`
	SellerName     string         `json:"sellerName"`
	SellerRating   float64        `json:"sellerRating"`
	Product        ProductSummary `json:"product"`
}

type Cart struct {
	Items           []CartItem `json:"items"`
	ItemCount       int        `json:"itemCount"`
	TotalPriceCents int        `json:"totalPriceCents"`
}

type OrderItem struct {
	ID             string `json:"id"`
	ProductID      string `json:"productId"`
	ProductSlug    string `json:"productSlug"`
	ProductName    string `json:"productName"`
	Platform       string `json:"platform"`
	Region         string `json:"region"`
	ImageURL       string `json:"imageUrl"`
	SellerName     string `json:"sellerName"`
	UnitPriceCents int    `json:"unitPriceCents"`
	DigitalKey     string `json:"digitalKey"`
}

type OrderDetail struct {
	ID              string      `json:"id"`
	TotalPriceCents int         `json:"totalPriceCents"`
	Status          string      `json:"status"`
	CreatedAt       time.Time   `json:"createdAt"`
	Items           []OrderItem `json:"items"`
}
