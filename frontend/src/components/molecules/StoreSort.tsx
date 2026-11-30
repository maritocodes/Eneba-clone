import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Chevron from "../atoms/Chevron";

interface SortOption {
  value: string;
  label: string;
}

const SORT_OPTIONS: SortOption[] = [
  { value: "popular", label: "Popularity" },
  { value: "name_asc", label: "A-Z" },
  { value: "name_desc", label: "Z-A" },
  { value: "price_asc", label: "Price low to high" },
  { value: "price_desc", label: "Price high to low" },
  { value: "release_date_asc", label: "Date oldest-latest" },
  { value: "release_date_desc", label: "Date latest-oldest" },
];

const StoreSort = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentSortValue = searchParams.get("sort") || "popular";
  const activeOption =
    SORT_OPTIONS.find((opt) => opt.value === currentSortValue) ??
    SORT_OPTIONS[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === "popular") {
        next.delete("sort");
      } else {
        next.set("sort", value);
      }
      next.delete("page");
      return next;
    });
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((prev) => !prev)}
        className="text-white font-extrabold hover:text-action-hover inline-flex gap-2 items-center p-2.5 h-full transition-all duration-150 ease-in-out w-fit cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          className="FUwWyC"
          style={{ maxWidth: 20, minWidth: 20, height: "auto" }}
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M187.3 395.31l-79.99 80a16 16 0 0 1-22.62 0l-79.98-80C-5.37 385.24 1.8 368 16 368H64V48a16 16 0 0 1 16-16h32a16 16 0 0 1 16 16v320h47.98c14.25 0 21.37 17.26 11.32 27.31zM240 96h256a16 16 0 0 0 16-16V48a16 16 0 0 0-16-16H240a16 16 0 0 0-16 16v32a16 16 0 0 0 16 16zm-16 112v-32a16 16 0 0 1 16-16h192a16 16 0 0 1 16 16v32a16 16 0 0 1-16 16H240a16 16 0 0 1-16-16zm0 256v-32a16 16 0 0 1 16-16h64a16 16 0 0 1 16 16v32a16 16 0 0 1-16 16h-64a16 16 0 0 1-16-16zm0-128v-32a16 16 0 0 1 16-16h128a16 16 0 0 1 16 16v32a16 16 0 0 1-16 16H240a16 16 0 0 1-16-16z"
          ></path>
        </svg>
        <span className="whitespace-nowrap">{activeOption.label}</span>
        <Chevron chevronUp={!isOpen} />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          className="absolute right-0 top-full mt-1 min-w-48 bg-white text-black shadow-lg z-40"
        >
          <svg viewBox="0 0 16 12" aria-hidden="true" className="w-6 h-2 absolute -top-2 text-white right-2">
            <path fill="currentColor" d="M8 0L16 12H0L8 0Z" />
          </svg>
          {SORT_OPTIONS.map((option) => {
            const isSelected = option.value === activeOption.value;
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => handleSelect(option.value)}
                  className="w-full hover:bg-black/10 hover:text-main-bright text-left px-4 py-2 text-xs cursor-pointer inline-flex items-center justify-between"
                >
                  <span>{option.label}</span>
                  {isSelected && (
                    <svg
                      viewBox="0 0 12 10"
                      fill="none"
                      aria-hidden="true"
                      className="size-4 shrink-0 text-accent"
                    >
                      <path
                        d="M1.5 5.2L4.3 8L10.5 1.8"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default StoreSort;
