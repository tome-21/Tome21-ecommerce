import { useState, useEffect } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import HeaderAuth from "./HeaderAuth";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#3e9d24]";

const HIDE_SEARCH_PATHS = ["/cart", "/checkout", "/orders"];

const Icon = ({ children, className = "w-5 h-5" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

const SearchIcon = ({ className }) => (
  <Icon className={className}>
    <path d="M21 21l-5.2-5.2m1.7-4.8a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
  </Icon>
);

function SearchBar({ value, onChange, onSubmit, onClear, className = "" }) {
  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className={`group flex items-center bg-white/95 focus-within:bg-white rounded-full pl-4 pr-1 py-1 shadow-xs border border-white/20 focus-within:ring-2 focus-within:ring-yellow-300 transition-all ${className}`}
    >
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>

      <input
        id="site-search"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search kemis, Tshirt..."
        autoComplete="off"
        enterKeyHint="search"
        className="w-full min-w-0 bg-transparent py-1.5 text-sm text-stone-800 placeholder-stone-400 focus:outline-none"
      />

      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="mr-1 w-6 h-6 shrink-0 flex items-center justify-center rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 text-base leading-none transition-colors"
        >
          ×
        </button>
      )}

      <button
        type="submit"
        aria-label="Search"
        className="h-8 px-3.5 shrink-0 rounded-full bg-yellow-400 hover:bg-yellow-300 active:scale-[0.98] text-stone-950 flex items-center justify-center transition-all cursor-pointer"
      >
        <SearchIcon className="w-4 h-4" />
      </button>
    </form>
  );
}

/**
 * Props
 * - cartCount: optional number. Shows a badge on the cart link when > 0.
 */
export default function Header({ cartCount = 0 }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");
  useEffect(() => {
    setSearchTerm(searchParams.get("q") || "");
  }, [searchParams]);

  const shouldShowSearch = !HIDE_SEARCH_PATHS.includes(location.pathname);
  const onOrders = location.pathname === "/orders";
  const onCart = location.pathname === "/cart";

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;
    navigate(`/products?q=${encodeURIComponent(query)}`);
  };

  const handleClearInput = () => {
    setSearchTerm("");
    if (location.pathname === "/products" && searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      const qs = next.toString();
      navigate(qs ? `/products?${qs}` : "/products");
    }
  };

  const searchProps = {
    value: searchTerm,
    onChange: setSearchTerm,
    onSubmit: handleSearchSubmit,
    onClear: handleClearInput,
  };

  return (
    <header className="sticky top-0 z-50 bg-gradient-to-r from-[#faf7f8] to-[#DE9F45] text-white border-b border-black/10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center gap-3 sm:gap-5">
        {/* Brand Wordmark */}
        <Link
          to="/"
          className={`text-xl sm:text-2xl font-extrabold tracking-tight shrink-0 rounded-lg px-1 py-0.5 flex items-baseline gap-0.5 ${focusRing}`}
          aria-label="Tome21 home"
        >
          <span className="text-amber-700">Tome</span>
          <span className="text-yellow-300">21</span>
        </Link>

        {/* Desktop Pill Search */}
        {shouldShowSearch ? (
          <SearchBar
            {...searchProps}
            className="hidden md:flex flex-1 max-w-xl mx-auto"
          />
        ) : (
          <div className="hidden md:block flex-1" />
        )}

        {/* Primary Actions: Orders, Cart & Auth */}
        <nav
          aria-label="Primary actions"
          className="ml-auto md:ml-0 flex items-center gap-1.5 sm:gap-2 shrink-0"
        >
          <Link
            to="/orders"
            aria-current={onOrders ? "page" : undefined}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${focusRing} ${
              onOrders
                ? "bg-white text-[#2e7c1a] font-semibold shadow-xs"
                : "text-white/95 hover:bg-white/15"
            }`}
          >
            <Icon className="w-4 h-4 sm:w-5 sm:h-5">
              <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </Icon>
            <span className="hidden lg:inline">Orders</span>
          </Link>

          <Link
            to="/cart"
            aria-current={onCart ? "page" : undefined}
            aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${focusRing} ${
              onCart
                ? "bg-white text-[#2e7c1a] font-semibold shadow-xs"
                : "text-white/95 hover:bg-white/15"
            }`}
          >
            <Icon className="w-4 h-4 sm:w-5 sm:h-5">
              <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </Icon>
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span
                aria-hidden="true"
                className="ml-0.5 min-w-[1.15rem] h-[1.15rem] px-1 flex items-center justify-center rounded-full bg-yellow-400 text-stone-950 text-[11px] font-extrabold leading-none"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          <HeaderAuth />
        </nav>
      </div>

      {/* Mobile Pill Search */}
      {shouldShowSearch && (
        <div className="md:hidden px-4 pb-2.5">
          <SearchBar {...searchProps} className="w-full" />
        </div>
      )}
    </header>
  );
}
