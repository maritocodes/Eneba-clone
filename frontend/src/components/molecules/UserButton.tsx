import { useEffect, useRef, useState } from "react";
import type { AuthUser } from "../../contexts/AuthContext";
import { Link } from "react-router-dom";

import UserIcon from "../../assets/user.svg?react";
import LogoutIcon from "../../assets/logout.svg?react";
import OrdersIcon from "../../assets/orders.svg?react";
import StoreIcon from "../../assets/store.svg?react";

type UserButtonVariant = "store" | "account";

interface UserButtonProps {
  user: AuthUser;
  logout: () => void;
  variant?: UserButtonVariant;
}

const UserButton = ({ user, logout, variant }: UserButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={containerRef} className="flex items-center relative self-stretch">
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-60 bg-black/50 transition-opacity duration-150 ease-in-out"
        />
      )}

      <button
        onClick={() => setIsOpen(true)}
        className={`${variant === "account" ? "inline-flex gap-5 items-center" : ""} bg-none border-none p-2.5 transition-all duration-150 ease-in-out cursor-pointer`}
      >
        {variant === "account" ? <span className="font-extrabold text-sm">{user.email}</span> : null}
        <img
          className="size-8 rounded-full border border-[#c5b1f1] object-cover"
          src="/pfp.svg"
          alt={user.username}
        />
      </button>

      {isOpen && (
        <div className="absolute top-20 right-0 max-w-340 z-70">
          <div
            className={`${variant === "account" ? "bg-white" : "bg-main-bright"}`}
          >
            <svg
              viewBox="0 0 16 12"
              aria-hidden="true"
              className={`${variant === "account" ? "text-white" : "text-main-bright"} w-6 scale-x-300 scale-y-200 h-2 absolute -top-2  right-4`}
            >
              <path fill="currentColor" d="M8 0L16 12H0L8 0Z" />
            </svg>
            <ul className="py-2.5 text-sm">
              <li>
                <Link
                  className={`${variant === "account" ? "hover:bg-black/10 text-black/60" : "hover:bg-black/40 text-white"} py-2.5 px-5`}
                  to="/account"
                  style={{
                    display: "grid",
                    gridTemplateAreas: '"img name" "img email"',
                    gridTemplateColumns: "auto 1fr",
                    columnGap: "10px",
                  }}
                >
                  <div className="[grid-area:img] size-8">
                    <img
                      className="size-8 rounded-full border border-[#c5b1f1] object-cover"
                      src="/pfp.svg"
                      alt={user.username}
                    />
                  </div>
                  <div className={`${variant === "account" ? "text-main-dark" : "text-white/60"} [grid-area:name] text-sm  text-ellipsis font-extrabold`}>
                    {user.username}
                  </div>
                  <div className={`${variant === "account" ? "text-black/60" : "text-white/60"} [grid-area:email] text-sm  text-ellipsis `}>
                    {user.email}
                  </div>
                </Link>
              </li>

              <li>
                <hr className="my-1 mx-5 border-b border-b-white/10" />
              </li>

              {variant === "store" ? (
                <>
                  <li>
                    <Link
                      className="inline-flex gap-1.5 w-full py-2.5 px-5 items-center cursor-pointer hover:bg-black/40  text-white"
                      to="/account"
                    >
                      <UserIcon className="w-5 max-h-5 -translate-x-1 text-white" />
                      <span>My account</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex gap-2.5 w-full py-2.5 px-5 items-center cursor-pointer hover:bg-black/40  text-white"
                      to={"/account/orders"}
                    >
                      <OrdersIcon className="max-w-5 max-h-5 text-white" />
                      <span>Orders</span>
                    </Link>
                  </li>
                </>
              ) : (
                <li>
                  <Link to={"/"} className="inline-flex gap-2.5 w-full py-2.5 px-5 items-center cursor-pointer hover:bg-black/10  text-black/60">
                    <StoreIcon className="max-w-5 max-h-5" />
                    <span>Back to store</span>
                  </Link>
                </li>
              )}

              <li>
                <button
                  className={`${variant === "account" ? "hover:bg-black/10 text-black/60" : "hover:bg-black/40 text-white"} inline-flex gap-2.5 w-full py-2.5 px-5 items-center cursor-pointer`}
                  onClick={logout}
                >
                  <LogoutIcon className="max-w-5 max-h-5" />
                  <span>Logout</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserButton;
