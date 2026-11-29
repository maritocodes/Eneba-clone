import type { Platform } from "../constants/platforms";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  platform: Platform | (string & {});
  region: string;
  genre: string;
  imageUrl: string;
  lowestPriceCents: number;
  originalPriceCents: number | null;
  discountPercent: number | null;
  offersCount: number;
  salesCount: number;
  releaseDate: string;
  promoPriceCents: number;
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
  priceRange?: {
    minCents: number;
    maxCents: number;
  };
}