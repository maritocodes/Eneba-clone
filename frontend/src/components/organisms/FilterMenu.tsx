import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import FilterCollapsable from "../molecules/FilterCollapsable";
import type { FilterFacet, ProductFiltersResponse } from "../../types/api";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8080/api/v1";

const CATEGORY_LABELS: Record<string, string> = {
  game: "Games",
  dlc: "DLCs",
  gift_card: "Gift cards",
};

const parseCsvParam = (raw: string | null): string[] =>
  raw
    ? raw
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

const toggleValue = (list: string[], value: string): string[] =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

const centsToEurInput = (rawCents: string | null): string => {
  if (!rawCents) return "";
  const num = Number(rawCents);
  if (!Number.isFinite(num) || num <= 0) return "";
  return String(Math.floor(num / 100));
};

const FilterMenu = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get("q") ?? "";
  const activeCategories = parseCsvParam(searchParams.get("category"));
  const activePlatforms = parseCsvParam(searchParams.get("platform"));
  const activeGenres = parseCsvParam(searchParams.get("genre"));
  const activeRegions = parseCsvParam(searchParams.get("region"));

  const [minEur, setMinEur] = useState(() =>
    centsToEurInput(searchParams.get("min_price_cents")),
  );
  const [maxEur, setMaxEur] = useState(() =>
    centsToEurInput(searchParams.get("max_price_cents")),
  );

  const [categories, setCategories] = useState<FilterFacet[]>([]);
  const [platforms, setPlatforms] = useState<FilterFacet[]>([]);
  const [genres, setGenres] = useState<FilterFacet[]>([]);
  const [regions, setRegions] = useState<FilterFacet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMinEur(centsToEurInput(searchParams.get("min_price_cents")));
    setMaxEur(centsToEurInput(searchParams.get("max_price_cents")));
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();

    const loadFilters = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const url = new URL(`${API_BASE_URL}/products/filters`);
        if (searchQuery.trim()) {
          url.searchParams.set("q", searchQuery.trim());
        }

        const res = await fetch(url.toString(), { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Failed to load filters (${res.status})`);
        }

        const data: ProductFiltersResponse = await res.json();
        setCategories(data.categories ?? []);
        setPlatforms(data.platforms ?? []);
        setGenres(data.genres ?? []);
        setRegions(data.regions ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message || "Failed to load filters");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadFilters();
    return () => controller.abort();
  }, [searchQuery]);

  const updateArrayParam = (
    key: "category" | "platform" | "genre" | "region",
    nextValues: string[],
  ) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextValues.length > 0) {
        next.set(key, nextValues.join(","));
      } else {
        next.delete(key);
      }
      next.delete("page");
      return next;
    });
  };

  const handleToggle = (
    group: "categories" | "platforms" | "genres" | "regions",
    value: string,
  ) => {
    if (group === "categories") {
      updateArrayParam("category", toggleValue(activeCategories, value));
    } else if (group === "platforms") {
      updateArrayParam("platform", toggleValue(activePlatforms, value));
    } else if (group === "genres") {
      updateArrayParam("genre", toggleValue(activeGenres, value));
    } else {
      updateArrayParam("region", toggleValue(activeRegions, value));
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          const minVal = minEur.trim();
          const maxVal = maxEur.trim();

          if (minVal !== "" && Number(minVal) > 0) {
            next.set("min_price_cents", String(Number(minVal) * 100));
          } else {
            next.delete("min_price_cents");
          }

          if (maxVal !== "" && Number(maxVal) > 0) {
            next.set("max_price_cents", String(Number(maxVal) * 100));
          } else {
            next.delete("max_price_cents");
          }

          if (next.toString() !== prev.toString()) {
            next.delete("page");
            return next;
          }
          return prev;
        },
        { replace: true },
      );
    }, 350);

    return () => window.clearTimeout(timer);
  }, [minEur, maxEur, setSearchParams]);

  const renderCheckboxList = (
    items: FilterFacet[],
    selected: string[],
    group: "categories" | "platforms" | "genres" | "regions",
    formatLabel?: (val: string) => string,
  ) => {
    if (isLoading) {
      return <div>Loading...</div>;
    }
    if (error) {
      return <div>{error}</div>;
    }
    if (items.length === 0) {
      return <div>No options available</div>;
    }

    return (
      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const checked = selected.includes(item.value);
          const label = formatLabel ? formatLabel(item.value) : item.value;
          return (
            <label
              key={item.value}
              className="group flex items-center gap-4 cursor-pointer transition-all duration-150 ease-in-out"
            >
              <span className="relative inline-flex items-center justify-center shrink-0">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleToggle(group, item.value)}
                  className="peer appearance-none h-5 w-5.25 rounded border border-white checked:bg-action checked:border-action cursor-pointer"
                />
                <svg
                  viewBox="0 0 12 10"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute h-3 w-3 text-transparent transition-colors group-hover:text-white/60 peer-checked:text-black peer-checked:group-hover:text-black"
                >
                  <path
                    d="M1.5 5.2L4.3 8L10.5 1.8"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <div className="inline-flex w-full justify-between text-sm">
                <span>{label}</span>
                <span className="text-white/60">{item.count}</span>
              </div>
            </label>
          );
        })}
      </div>
    );
  };

  return (
    <aside>
      <form
        className="relative"
        onSubmit={(e) => e.preventDefault()}
      >
        <FilterCollapsable title="Price range (EUR)">
          <div className="inline-flex items-center w-full gap-2">
            <input
              type="text"
              inputMode="numeric"
              placeholder="Min"
              value={minEur}
              onChange={(event) =>
                setMinEur(event.target.value.replace(/[^0-9]/g, ""))
              }
              className="font-semibold px-5 min-h-10 shadow-input bg-black/20 w-full text-white/80"
            />
            <span className="font-extrabold">-</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Max"
              value={maxEur}
              onChange={(event) =>
                setMaxEur(event.target.value.replace(/[^0-9]/g, ""))
              }
              className="font-semibold px-5 min-h-10 shadow-input bg-black/20 w-full text-white/80"
            />
          </div>
        </FilterCollapsable>

        <FilterCollapsable title="Product type" selected={activeCategories.length}>
          {renderCheckboxList(
            categories,
            activeCategories,
            "categories",
            (val) => CATEGORY_LABELS[val] ?? val,
          )}
        </FilterCollapsable>

        <FilterCollapsable title="Regions" selected={activeRegions.length}>
          {renderCheckboxList(regions, activeRegions, "regions")}
        </FilterCollapsable>

        <FilterCollapsable title="Platforms" selected={activePlatforms.length}>
          {renderCheckboxList(platforms, activePlatforms, "platforms")}
        </FilterCollapsable>

        <FilterCollapsable title="Genres" selected={activeGenres.length}>
          {renderCheckboxList(genres, activeGenres, "genres")}
        </FilterCollapsable>
      </form>
    </aside>
  );
};

export default FilterMenu;