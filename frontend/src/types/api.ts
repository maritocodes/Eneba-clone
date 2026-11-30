import type { Platform } from "../constants/platforms";

export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  category: string;
  platform: Platform | (string & {});
  region: string;
  genre: string;
  imageUrl: string;
  cheapestOfferId: string | null;
  lowestPriceCents: number;
  originalPriceCents: number | null;
  discountPercent: number | null;
  offersCount: number;
  salesCount: number;
  releaseDate: string;
  promoPriceCents: number | null;
}

export interface ProductDetail extends ProductCardData {
  description: string;
}

export interface Offer {
  id: string;
  productId: string;
  sellerName: string;
  sellerRating: number;
  priceCents: number;
}

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  platform: Platform | (string & {});
  region: string;
  imageUrl: string;
}

export interface HydratedOffer {
  offerId: string;
  sellerName: string;
  sellerRating: number;
  unitPriceCents: number;
  product: ProductSummary;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface BannerBlockData {
  imageUrl: string;
  ctaText: string;
  ctaHref: string;
}

export interface ProductCarouselBlockData {
  viewAllHref: string;
  products: ProductCardData[];
}

export type HomepageBlock =
  | {
      id: string;
      type: "banner";
      title: string;
      subtitle: string | null;
      data: BannerBlockData;
    }
  | {
      id: string;
      type: "product_carousel";
      title: string;
      subtitle: string | null;
      data: ProductCarouselBlockData;
    };

export interface HomepageResponse {
  blocks: HomepageBlock[];
}

export interface FilterFacet {
  value: string;
  count: number;
}

export interface ProductFiltersResponse {
  categories: FilterFacet[];
  platforms: FilterFacet[];
  regions: FilterFacet[];
  genres: FilterFacet[];
  priceRange: PriceRange;
}

export interface PriceRange {
  minCents: number;
  maxCents: number;
}

export interface CartItem {
  offerId: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  sellerName: string;
  sellerRating: number;
  product: ProductSummary;
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  totalPriceCents: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  platform: Platform | (string & {});
  region: string;
  imageUrl: string;
  sellerName: string;
  unitPriceCents: number;
  digitalKey: string;
}

export interface OrderDetail {
  id: string;
  totalPriceCents: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}