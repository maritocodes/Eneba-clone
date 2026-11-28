import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { useNavigate } from "react-router-dom";

const RECENT_SEARCHES_KEY = "eneba_clone_recent_searches_v1";
const MAX_RECENT_SEARCHES = 6;

const TRENDING_SEARCHES = [
  "Elden Ring",
  "Steam",
  "EUROPE",
  "Cyberpunk 2077",
  "PlayStation",
  "EA Sports FC 26",
];

const loadRecentSearches = (): string[] => {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

const saveRecentSearches = (items: string[]) => {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

const Search = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadRecentSearches(),
  );

  // Close dropdown on Escape or outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    const handleMouseDown = (e: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [isOpen]);

  const recordRecentSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    setRecentSearches((prev) => {
      const next = [
        trimmed,
        ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, MAX_RECENT_SEARCHES);
      saveRecentSearches(next);
      return next;
    });
  };

  const handleDeleteRecent = (
    e: MouseEvent<HTMLButtonElement>,
    termToRemove: string,
  ) => {
    // Prevent triggering the parent search item button
    e.stopPropagation();
    e.preventDefault();

    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== termToRemove);
      saveRecentSearches(next);
      return next;
    });
  };

  const executeSearch = (rawTerm: string) => {
    const trimmed = rawTerm.trim();
    setQuery(trimmed);
    setIsOpen(false);

    if (trimmed) {
      recordRecentSearch(trimmed);
      navigate(`/store?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/store");
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleClearInput = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const trimmedQuery = query.trim();

  return (
    <>
      {/* Page-darkening backdrop */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-60 bg-black/50 transition-opacity"
        />
      )}

      {/* Search bar + recommendations panel above backdrop */}
      <div ref={containerRef} className="mr-2.5 flex-[0_1_550px] relative z-70">
        <form onSubmit={handleSubmit} className="w-full relative" role="search">
          <div className="flex w-full">
            <div className="relative flex items-center gap-2.5 w-full pl-4 pr-2 border border-white">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="shrink-0 text-white/80"
                aria-hidden="true"
              >
                <path
                  d="M17 17L22.7499 22.75"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M1 10.25C1 12.7033 1.97455 15.056 3.70926 16.7907C5.44397 18.5254 7.79675 19.5 10.25 19.5C12.7033 19.5 15.056 18.5254 16.7907 16.7907C18.5254 15.056 19.5 12.7033 19.5 10.25C19.5 7.79675 18.5254 5.44397 16.7907 3.70926C15.056 1.97455 12.7033 1 10.25 1C7.79675 1 5.44397 1.97455 3.70926 3.70926C1.97455 5.44397 1 7.79675 1 10.25Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setIsOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!isOpen) setIsOpen(true);
                }}
                placeholder="Search for games, top-ups and more"
                aria-label="Search for games, platforms, and regions"
                className="flex items-center font-extrabold text-lg leading-4 w-full min-h-13.75 bg-transparent text-white placeholder:text-white/60 focus:outline-none"
              />

              {query.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearInput}
                  aria-label="Clear search input"
                  className="px-2 py-1 text-white/70 text-xl hover:text-white hover:cursor-pointer font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Dropdown panel */}
        {isOpen && (
          <div className="absolute left-0 right-0 top-full bg-main text-white pt-4 shadow-2xl z-70">
            {trimmedQuery === "" ? (
              <div className="flex flex-col gap-5">
                {/* Recent searches */}
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="pl-4 text-xs text-white/60">
                        Recent searches
                      </span>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {recentSearches.map((term, index) => (
                        <li
                          key={term}
                          className="flex items-center justify-between rounded hover:bg-black/30"
                        >
                          <button
                            type="button"
                            onClick={() => executeSearch(term)}
                            className={`px-4 hover:bg-black/30 inline-flex gap-3 py-2.5 text-sm text-left ${
                              index > 0 ? "border-t border-white/10" : ""
                            }`}
                          >
                            <svg
                              width="24"
                              height="24"
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              style={{ maxWidth: 16, minWidth: 16, height: "auto" }}
                            >
                              <path
                                d="M9.16299 17.603L12.162 14.603L12.163 9.60303"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              ></path>
                              <path
                                d="M14.158 6.85303L10.158 3.60303L14.658 0.853027"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              ></path>
                              <path
                                d="M3.707 18.5999C4.66653 20.1041 6.01709 21.3191 7.61409 22.1146C9.2111 22.9102 10.9944 23.2564 12.7731 23.1163C14.5518 22.9761 16.2588 22.3548 17.7115 21.319C19.1642 20.2831 20.3078 18.8716 21.0199 17.2357C21.732 15.5998 21.9858 13.801 21.754 12.0319C21.5223 10.2628 20.8137 8.5901 19.7043 7.1928C18.5948 5.79549 17.1262 4.72624 15.4558 4.09951C13.7853 3.47279 11.9758 3.31219 10.221 3.63492"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              ></path>
                              <path
                                d="M6.85199 4.93701C5.6394 5.68685 4.60173 6.68803 3.80899 7.87301"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              ></path>
                              <path
                                d="M2.33601 11.5C2.0839 12.9026 2.12818 14.3425 2.46601 15.727"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              ></path>
                            </svg>
                            {term}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteRecent(e, term)}
                            aria-label={`Delete recent search ${term}`}
                            className="px-2.5 py-2 text-sm text-white/60 hover:text-white hover:cursor-pointer"
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Trending searches */}
                <div>
                  <div className="mb-2">
                    <span className="pl-4 text-xs text-white/60">
                      Trending searches
                    </span>
                  </div>
                  <div className="flex flex-col">
                    {TRENDING_SEARCHES.map((trend, index) => (
                      <button
                        key={trend}
                        type="button"
                        onClick={() => executeSearch(trend)}
                        className={`px-4 hover:bg-black/30 inline-flex gap-3 py-2.5 text-sm text-left ${
                          index > 0 ? "border-t border-white/10" : ""
                        }`}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className=""
                          style={{
                            maxWidth: "16px",
                            minWidth: "16px",
                            height: "auto",
                          }}
                        >
                          <path
                            d="M15.5 8.5V4H11"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          ></path>
                          <path
                            d="M15.5 4L10.2073 9.29267C10.1145 9.38559 10.0042 9.45931 9.88283 9.5096C9.76146 9.5599 9.63138 9.58579 9.5 9.58579C9.36862 9.58579 9.23854 9.5599 9.11717 9.5096C8.9958 9.45931 8.88553 9.38559 8.79267 9.29267L6.70733 7.20733C6.61447 7.11441 6.5042 7.04069 6.38283 6.9904C6.26146 6.9401 6.13138 6.91421 6 6.91421C5.86862 6.91421 5.73854 6.9401 5.61717 6.9904C5.4958 7.04069 5.38553 7.11441 5.29267 7.20733L0.5 12"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          ></path>
                        </svg>
                        {trend}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-white/80 truncate">
                  Search for{" "}
                  <strong className="text-white">
                    &ldquo;{trimmedQuery}&rdquo;
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => executeSearch(trimmedQuery)}
                  className="px-3 py-1.5 text-xs font-extrabold bg-[#63e3c2] text-black hover:cursor-pointer shrink-0"
                >
                  Go to Store
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default Search;
