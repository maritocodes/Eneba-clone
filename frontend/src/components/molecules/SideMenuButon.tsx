import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BurgerIcon from "../../assets/burger.svg?react"
import Logo from "../atoms/Logo";

interface NavCategoryItem {
  label: string;
  description?: string;
  to: string;
}

const CATALOG_LINKS: NavCategoryItem[] = [
  {
    label: "All offers",
    to: "/store",
  },
  {
    label: "Games",
    to: "/store?category=game",
  },
  {
    label: "DLCs",
    to: "/store?category=dlc",
  },
  {
    label: "Gift cards",
    to: "/store?category=gift_card",
  },
  {
    label: "Top-ups & subscriptions",
    to: "/store?category=top_up",
  },
  {
    label: "Best sellers",
    to: "/store?sort=popular",
  },
];

const SideMenuButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  // Close the drawer automatically whenever the route/query changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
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

  const handleNavigate = (to: string) => {
    setIsOpen(false);
    navigate(to);
  };

  const currentFullUrl = `${pathname}${search}`;

  return (
    <div ref={containerRef} className="relative h-full flex items-center">
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-60 bg-black/50 transition-opacity duration-150 ease-in-out"
        />
      )}

      <button onClick={() => setIsOpen(true)} className="cursor-pointer inline-flex gap-2.5 items-center">
        <BurgerIcon />
        Categories
      </button>

      <aside
        aria-label="Catalog menu"
        aria-hidden={!isOpen}
        className="fixed top-0 left-0 h-full w-100 max-w-[85vw] z-70 bg-main flex flex-col"
        style={{
          filter: "drop-shadow(6px 0 18px rgba(0, 0, 0, 0.35))",
          transform: isOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 250ms",
          pointerEvents: isOpen ? "auto" : "none",
        }}
      >
          <div className="flex items-center justify-between h-13.75 pl-5 pr-3 py-8 border-b border-b-black/20 shrink-0">
            <Logo className="w-25" />
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close menu"
              className="px-2 py-1 text-white text-xl hover:text-action-hover hover:cursor-pointer"
            >
              ✕
            </button>
          </div>

          <nav className="py-3 px-2 overflow-y-auto flex-1">
            <ul className="flex flex-col gap-1 text-sm">
              {CATALOG_LINKS.map((item) => {
                return (
                  <li key={item.to}>
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.to)}
                      className="w-full text-lg text-left px-3 py-1 rounded-xs flex flex-col gap-0.5 cursor-pointer transition-colors text-white/90 hover:text-action-hover"
                    >
                      <span className="">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
      </aside>
    </div>
  );
};

export default SideMenuButton;
