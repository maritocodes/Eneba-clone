import { useEffect, useState } from "react";
import FilterCollapsable from "../molecules/FilterCollapsable";
import type { FilterFacet, ProductFiltersResponse } from "../../types/api";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8080/api/v1";

interface FilterMenuProps {
  searchQuery?: string;
  selectedPlatforms?: string[];
  selectedGenres?: string[];
  selectedRegions?: string[];
  onChangeFilters?: (filters: {
    platforms: string[];
    genres: string[];
    regions: string[];
  }) => void;
}

const toggleValue = (list: string[], value: string): string[] =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

const FilterMenu = ({
  searchQuery = "",
  selectedPlatforms,
  selectedGenres,
  selectedRegions,
  onChangeFilters,
}: FilterMenuProps) => {
  const [platforms, setPlatforms] = useState<FilterFacet[]>([]);
  const [genres, setGenres] = useState<FilterFacet[]>([]);
  const [regions, setRegions] = useState<FilterFacet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [internalPlatforms, setInternalPlatforms] = useState<string[]>([]);
  const [internalGenres, setInternalGenres] = useState<string[]>([]);
  const [internalRegions, setInternalRegions] = useState<string[]>([]);

  const activePlatforms = selectedPlatforms ?? internalPlatforms;
  const activeGenres = selectedGenres ?? internalGenres;
  const activeRegions = selectedRegions ?? internalRegions;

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

  const handleToggle = (
    group: "platforms" | "genres" | "regions",
    value: string,
  ) => {
    const nextPlatforms =
      group === "platforms"
        ? toggleValue(activePlatforms, value)
        : activePlatforms;
    const nextGenres =
      group === "genres" ? toggleValue(activeGenres, value) : activeGenres;
    const nextRegions =
      group === "regions" ? toggleValue(activeRegions, value) : activeRegions;

    if (!selectedPlatforms) setInternalPlatforms(nextPlatforms);
    if (!selectedGenres) setInternalGenres(nextGenres);
    if (!selectedRegions) setInternalRegions(nextRegions);

    onChangeFilters?.({
      platforms: nextPlatforms,
      genres: nextGenres,
      regions: nextRegions,
    });
  };

  const renderCheckboxList = (
    items: FilterFacet[],
    selected: string[],
    group: "platforms" | "genres" | "regions",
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
                <span>{item.value}</span>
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
      <form className="relative" action="">
        <FilterCollapsable title="Price range (EUR)">
          <div className="inline-flex items-center w-full gap-2">
            <input
              type="text"
              inputMode="numeric"
              onInput={(event) => {
                event.currentTarget.value = event.currentTarget.value.replace(
                  /[^0-9]/g,
                  "",
                );
              }}
              className="font-semibold px-5 min-h-10 shadow-input bg-black/20 w-full text-white/80"
            />
            <span className="font-extrabold">-</span>
            <input
              type="text"
              inputMode="numeric"
              onInput={(event) => {
                event.currentTarget.value = event.currentTarget.value.replace(
                  /[^0-9]/g,
                  "",
                );
              }}
              className="font-semibold px-5 min-h-10 shadow-input bg-black/20 w-full text-white/80"
            />
          </div>
        </FilterCollapsable>

        <FilterCollapsable title="Country">
          <input
            type="text"
            className="font-semibold px-5 min-h-10 shadow-input bg-black/20 w-full text-white/80"
          />
        </FilterCollapsable>

        <FilterCollapsable title="Platforms">
          {renderCheckboxList(platforms, activePlatforms, "platforms")}
        </FilterCollapsable>

        <FilterCollapsable title="Genres">
          {renderCheckboxList(genres, activeGenres, "genres")}
        </FilterCollapsable>

        <FilterCollapsable title="Regions">
          {renderCheckboxList(regions, activeRegions, "regions")}
        </FilterCollapsable>
      </form>
    </aside>
  );
};

export default FilterMenu;
