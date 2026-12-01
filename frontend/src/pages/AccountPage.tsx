import { useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import UserIcon from "../assets/user.svg?react";
import OrdersIcon from "../assets/ordersAcc.svg?react";
import { useOrders } from "../hooks/useOrders";
import { formatEur } from "../utils/money";

const AccountPage = () => {
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const isOrdersPage = pathname === "/account/orders";
  const searchQuery = searchParams.get("search") ?? "";
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const { orders, isLoading, error } = useOrders(
    isOrdersPage || isAuthenticated,
  );

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) => order.id.toLowerCase().includes(query));
  }, [orders, searchQuery]);

  const latestPurchases = useMemo(() => {
    const items = orders.flatMap((order) =>
      order.items.map((item) => ({
        ...item,
        orderId: order.id,
        createdAt: order.createdAt,
      })),
    );
    return items.slice(0, 3);
  }, [orders]);

  const handleCopyKey = async (itemId: string, digitalKey: string) => {
    try {
      await navigator.clipboard.writeText(digitalKey);
      setCopiedKeyId(itemId);
      window.setTimeout(() => {
        setCopiedKeyId((prev) => (prev === itemId ? null : prev));
      }, 2000);
    } catch {
      // Ignore if clipboard access is denied
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set("search", value);
        } else {
          next.delete("search");
        }
        return next;
      },
      { replace: true },
    );
  };

  const resetSearch = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("search");
        return next;
      },
      { replace: true },
    );
  };

  const navItemClasses =
    "w-full inline-flex py-4 px-8 gap-4 items-center hover:cursor-pointer hover:bg-main-dark/60 active:bg-main-dark";

  return (
    <>
      <aside className="absolute left-0 top-17.5 h-full w-60 bg-main">
        <Link
          to="/account"
          className={`${navItemClasses} ${!isOrdersPage ? "bg-main-dark" : ""}`}
        >
          <UserIcon />
          My account
        </Link>
        <Link
          to="/account/orders"
          className={`${navItemClasses} ${isOrdersPage ? "bg-main-dark" : ""}`}
        >
          <OrdersIcon />
          My orders
        </Link>
      </aside>

      <div className="ml-58 p-8 text-black">
        {isOrdersPage ? (
          <div>
            <h1 className="uppercase text-main-dark tracking-wider font-semibold mb-8">
              Orders
            </h1>

            <div className="flex w-fit items-center gap-6 mb-6">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by order ID"
                aria-label="Search by order ID"
                className="text-sm border px-4 py-1.5 border-black/30 bg-white"
              />
              <button
                type="button"
                onClick={resetSearch}
                disabled={!searchQuery}
                className="text-main hover:text-main-dark text-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Reset filters
              </button>
            </div>

            {isLoading ? (
              <span className="text-sm text-black/60">Loading orders...</span>
            ) : error ? (
              <span className="text-sm text-red-600">{error}</span>
            ) : filteredOrders.length === 0 ? (
              <span className="text-sm bg-action-hover/20 text-black inline-flex gap-2 py-2 px-4 w-90">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                  className="Gs3tCU RN8wEa text-action-hover"
                  style={{ maxWidth: 16, minWidth: 16, height: "auto" }}
                >
                  <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M12 1C9.08262 1 6.28473 2.15893 4.22183 4.22183C2.15893 6.28473 1 9.08262 1 12C1 14.9174 2.15893 17.7153 4.22183 19.7782C6.28473 21.8411 9.08262 23 12 23C14.9174 23 17.7153 21.8411 19.7782 19.7782C21.8411 17.7153 23 14.9174 23 12C23 9.08262 21.8411 6.28473 19.7782 4.22183C17.7153 2.15893 14.9174 1 12 1ZM5.25892 5.25892C7.04676 3.47107 9.4716 2.46667 12 2.46667C14.5284 2.46667 16.9532 3.47107 18.7411 5.25892C20.5289 7.04676 21.5333 9.4716 21.5333 12C21.5333 14.5284 20.5289 16.9532 18.7411 18.7411C16.9532 20.5289 14.5284 21.5333 12 21.5333C9.4716 21.5333 7.04676 20.5289 5.25892 18.7411C3.47107 16.9532 2.46667 14.5284 2.46667 12C2.46667 9.4716 3.47107 7.04676 5.25892 5.25892ZM12.0005 5.10663C12.4055 5.10663 12.7338 5.43495 12.7338 5.83996V13.3688C12.7338 13.7739 12.4055 14.1022 12.0005 14.1022C11.5954 14.1022 11.2671 13.7739 11.2671 13.3688V5.83996C11.2671 5.43495 11.5954 5.10663 12.0005 5.10663ZM11.3207 15.3837C11.5217 15.2494 11.7581 15.1777 11.9998 15.1777C12.3239 15.1777 12.6348 15.3065 12.864 15.5357C13.0932 15.7649 13.222 16.0758 13.222 16.4C13.222 16.6417 13.1503 16.878 13.016 17.079C12.8817 17.28 12.6908 17.4366 12.4675 17.5291C12.2442 17.6217 11.9984 17.6459 11.7613 17.5987C11.5243 17.5515 11.3065 17.4351 11.1355 17.2642C10.9646 17.0933 10.8482 16.8755 10.801 16.6384C10.7539 16.4013 10.7781 16.1556 10.8706 15.9322C10.9631 15.7089 11.1198 15.518 11.3207 15.3837Z"
                    fill="currentColor"
                  ></path>
                </svg>
                No results found.
              </span>
            ) : (
              <div className="space-y-4 max-w-4xl">
                {filteredOrders.map((order) => (
                  <article
                    key={order.id}
                    className="border border-black/15 bg-white p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3 text-sm">
                      <div className="space-y-0.5">
                        <p className="font-bold">
                          Order ID:{" "}
                          <span className="font-mono select-all">
                            {order.id}
                          </span>
                        </p>
                        <p className="text-xs text-black/60">
                          {new Date(order.createdAt).toLocaleString()} · Status:{" "}
                          <span className="uppercase font-semibold">
                            {order.status}
                          </span>
                        </p>
                      </div>
                      <strong className="text-base">
                        {formatEur(order.totalPriceCents)}
                      </strong>
                    </div>

                    <ul className="divide-y divide-black/10">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="w-11 h-14 object-cover rounded-xs bg-black/10 shrink-0"
                            />
                            <div>
                              <Link
                                to={`/products/${item.productSlug}`}
                                className="font-bold hover:underline"
                              >
                                {item.productName}
                              </Link>
                              <p className="text-xs text-black/60">
                                {item.platform} · {item.region} ·{" "}
                                {item.sellerName} ·{" "}
                                {formatEur(item.unitPriceCents)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <code className="px-2.5 py-1.5 bg-black/5 border border-black/15 font-mono text-xs select-all">
                              {item.digitalKey}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyKey(item.id, item.digitalKey)
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold border border-black/20 hover:bg-black/5 cursor-pointer"
                            >
                              {copiedKeyId === item.id ? "Copied" : "Copy"}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h1 className="uppercase text-main-dark tracking-wider font-semibold mb-8">
              Overview
            </h1>

            <div className="w-full h-full inline-flex gap-4">
              <div className="bg-white shadow-xl w-187.5 h-fit px-8 py-4 relative">
                <h2 className="uppercase text-main-dark tracking-wider font-semibold text-sm! py-4">
                  profile
                </h2>

                <div className="border-b border-b-black/5 w-full absolute left-0 -translate-y-6" />

                <div
                  className=" text-black/60"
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
                      alt={user?.username ?? "Profile"}
                    />
                  </div>
                  <div className="[grid-area:name] text-main-dark text-sm text-ellipsis font-extrabold">
                    {user?.username ??
                      (isAuthLoading ? "Loading..." : "Account")}
                  </div>
                  <div className="[grid-area:email] text-sm text-ellipsis">
                    {user?.email ??
                      (isAuthLoading ? "Loading..." : "Email unavailable")}
                  </div>
                </div>
              </div>
              <div className="bg-white shadow-xl w-120 h-fit px-8 py-4 relative">
                <h2 className="uppercase text-main-dark tracking-wider font-semibold text-sm! py-4">
                  latest purchases
                </h2>

                <div className="border-b border-b-black/5 w-full absolute left-0 -translate-y-6" />

                {isLoading ? (
                  <p className="text-xs text-black/60 py-2">Loading...</p>
                ) : error ? (
                  <p className="text-xs text-red-600 py-2">{error}</p>
                ) : latestPurchases.length === 0 ? (
                  <span className="text-sm bg-action-hover/20 text-black inline-flex gap-2 py-2 px-4 w-90">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      xmlns="http://www.w3.org/2000/svg"
                      className="Gs3tCU RN8wEa text-action-hover"
                      style={{ maxWidth: 16, minWidth: 16, height: "auto" }}
                    >
                      <path
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M12 1C9.08262 1 6.28473 2.15893 4.22183 4.22183C2.15893 6.28473 1 9.08262 1 12C1 14.9174 2.15893 17.7153 4.22183 19.7782C6.28473 21.8411 9.08262 23 12 23C14.9174 23 17.7153 21.8411 19.7782 19.7782C21.8411 17.7153 23 14.9174 23 12C23 9.08262 21.8411 6.28473 19.7782 4.22183C17.7153 2.15893 14.9174 1 12 1ZM5.25892 5.25892C7.04676 3.47107 9.4716 2.46667 12 2.46667C14.5284 2.46667 16.9532 3.47107 18.7411 5.25892C20.5289 7.04676 21.5333 9.4716 21.5333 12C21.5333 14.5284 20.5289 16.9532 18.7411 18.7411C16.9532 20.5289 14.5284 21.5333 12 21.5333C9.4716 21.5333 7.04676 20.5289 5.25892 18.7411C3.47107 16.9532 2.46667 14.5284 2.46667 12C2.46667 9.4716 3.47107 7.04676 5.25892 5.25892ZM12.0005 5.10663C12.4055 5.10663 12.7338 5.43495 12.7338 5.83996V13.3688C12.7338 13.7739 12.4055 14.1022 12.0005 14.1022C11.5954 14.1022 11.2671 13.7739 11.2671 13.3688V5.83996C11.2671 5.43495 11.5954 5.10663 12.0005 5.10663ZM11.3207 15.3837C11.5217 15.2494 11.7581 15.1777 11.9998 15.1777C12.3239 15.1777 12.6348 15.3065 12.864 15.5357C13.0932 15.7649 13.222 16.0758 13.222 16.4C13.222 16.6417 13.1503 16.878 13.016 17.079C12.8817 17.28 12.6908 17.4366 12.4675 17.5291C12.2442 17.6217 11.9984 17.6459 11.7613 17.5987C11.5243 17.5515 11.3065 17.4351 11.1355 17.2642C10.9646 17.0933 10.8482 16.8755 10.801 16.6384C10.7539 16.4013 10.7781 16.1556 10.8706 15.9322C10.9631 15.7089 11.1198 15.518 11.3207 15.3837Z"
                        fill="currentColor"
                      ></path>
                    </svg>
                    No purchases yet.
                  </span>
                ) : (
                  <ul className="divide-y divide-black/10">
                    {latestPurchases.map((item) => (
                      <li
                        key={item.id}
                        className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-8 h-10 object-cover rounded-xs bg-black/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/products/${item.productSlug}`}
                              className="font-bold text-main-dark hover:underline block truncate"
                            >
                              {item.productName}
                            </Link>
                            <span className="text-[11px] text-black/60 block truncate">
                              {item.platform} · {item.region}
                            </span>
                          </div>
                        </div>
                        <strong className="text-xs font-extrabold shrink-0">
                          {formatEur(item.unitPriceCents)}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default AccountPage;
