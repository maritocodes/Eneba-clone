import { useSearchParams } from "react-router-dom";
import FilterPill from "../atoms/FilterPill";

interface ActiveFilterItem {
  key: string;
  filterLabel: string;
  valueLabel: string;
  onRemove: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  game: "Games",
  dlc: "DLCs",
  gift_card: "Gift cards",
};

const FILTER_KEYS_TO_CLEAR = [
  "q",
  "category",
  "platform",
  "region",
  "genre",
  "min_price_cents",
  "max_price_cents",
  "page",
];

const parseCsv = (raw: string | null): string[] =>
  raw
    ? raw
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

const formatEurWholeOrDecimal = (centsStr: string): string => {
  const cents = Number(centsStr);
  if (!Number.isFinite(cents) || cents <= 0) return centsStr;
  const eur = cents / 100;
  return Number.isInteger(eur) ? `€${eur}` : `€${eur.toFixed(2)}`;
};

const ActiveFiltersBar = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const updateParams = (updater: (next: URLSearchParams) => void) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      updater(next);
      next.delete("page");
      return next;
    });
  };

  const removeCsvValue = (
    paramKey: "category" | "platform" | "region" | "genre",
    target: string,
  ) => {
    updateParams((next) => {
      const remaining = parseCsv(next.get(paramKey)).filter(
        (item) => item !== target,
      );
      if (remaining.length > 0) {
        next.set(paramKey, remaining.join(","));
      } else {
        next.delete(paramKey);
      }
    });
  };

  const items: ActiveFilterItem[] = [];

  const searchQuery = (searchParams.get("q") ?? "").trim();
  if (searchQuery) {
    items.push({
      key: `q-${searchQuery}`,
      filterLabel: "Text",
      valueLabel: searchQuery,
      onRemove: () => updateParams((next) => next.delete("q")),
    });
  }

  const minPrice = searchParams.get("min_price_cents");
  if (minPrice && Number(minPrice) > 0) {
    items.push({
      key: `min-${minPrice}`,
      filterLabel: "Min price",
      valueLabel: formatEurWholeOrDecimal(minPrice),
      onRemove: () => updateParams((next) => next.delete("min_price_cents")),
    });
  }

  const maxPrice = searchParams.get("max_price_cents");
  if (maxPrice && Number(maxPrice) > 0) {
    items.push({
      key: `max-${maxPrice}`,
      filterLabel: "Max price",
      valueLabel: formatEurWholeOrDecimal(maxPrice),
      onRemove: () => updateParams((next) => next.delete("max_price_cents")),
    });
  }

  for (const cat of parseCsv(searchParams.get("category"))) {
    items.push({
      key: `category-${cat}`,
      filterLabel: "Product type",
      valueLabel: CATEGORY_LABELS[cat] ?? cat,
      onRemove: () => removeCsvValue("category", cat),
    });
  }

  for (const region of parseCsv(searchParams.get("region"))) {
    items.push({
      key: `region-${region}`,
      filterLabel: "Region",
      valueLabel: region,
      onRemove: () => removeCsvValue("region", region),
    });
  }

  for (const platform of parseCsv(searchParams.get("platform"))) {
    items.push({
      key: `platform-${platform}`,
      filterLabel: "Platform",
      valueLabel: platform,
      onRemove: () => removeCsvValue("platform", platform),
    });
  }

  for (const genre of parseCsv(searchParams.get("genre"))) {
    items.push({
      key: `genre-${genre}`,
      filterLabel: "Genre",
      valueLabel: genre,
      onRemove: () => removeCsvValue("genre", genre),
    });
  }

  if (items.length === 0) {
    return null;
  }

  const handleClearAll = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const key of FILTER_KEYS_TO_CLEAR) {
        next.delete(key);
      }
      return next;
    });
  };

  return (
    <div className="flex flex-wrap items-center justify-left gap-3 mb-4">
      <div className="flex flex-wrap items-center gap-2">
        {items.map((item) => (
          <FilterPill
            key={item.key}
            filterLabel={item.filterLabel}
            valueLabel={item.valueLabel}
            onRemove={item.onRemove}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={handleClearAll}
        className=" text-action hover:text-action-hover cursor-pointer shrink-0"
      >
        Clear all
      </button>
    </div>
  );
};

export default ActiveFiltersBar;