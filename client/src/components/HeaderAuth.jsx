import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import Login from "./Login";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#3e9d24]";

function Avatar({ user, className = "h-8 w-8" }) {
  const [failed, setFailed] = useState(false);
  const initial = (user.name || user.email || "?")
    .trim()
    .charAt(0)
    .toUpperCase();

  if (!user.image_url || failed) {
    return (
      <span
        className={`${className} shrink-0 rounded-full bg-yellow-400 text-stone-950 font-bold flex items-center justify-center text-xs sm:text-sm ring-1 ring-black/10`}
        aria-hidden="true"
      >
        {initial}
      </span>
    );
  }

  return (
    <img
      src={user.image_url}
      alt=""
      onError={() => setFailed(true)}
      className={`${className} shrink-0 rounded-full object-cover bg-white ring-1 ring-white/30`}
    />
  );
}

export default function HeaderAuth() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (loading) {
    return (
      <div className="h-9 w-9 sm:w-24 animate-pulse rounded-full bg-white/15" />
    );
  }

  if (!user) return <Login />;

  const isAdmin = user.role === "admin";
  const canLogout = typeof logout === "function";

  const handleLogout = async () => {
    setOpen(false);
    try {
      await logout();
    } finally {
      navigate("/");
    }
  };

  // If not admin and no logout handler exists, render a static pill—no dead dropdown
  if (!isAdmin && !canLogout) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-black/15 border border-white/15 py-1 pl-1 pr-3">
        <Avatar user={user} />
        <span className="hidden sm:block max-w-[7.5rem] truncate text-xs sm:text-sm font-medium text-white">
          {user.name}
        </span>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1.5">
      

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account options for ${user.name || "your account"}`}
        className={`flex items-center gap-2 rounded-full bg-black/15 hover:bg-black/25 border border-white/15 p-1 sm:pr-2.5 transition-colors ${focusRing}`}
      >
        <Avatar user={user} />
        <span className="hidden sm:block max-w-[7rem] truncate text-xs sm:text-sm font-medium text-white">
          {user.name}
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`hidden sm:block w-3.5 h-3.5 text-white/75 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-56 origin-top-right rounded-2xl bg-white text-stone-800 shadow-xl border border-stone-200/80 overflow-hidden z-50"
        >
          <div className="px-3.5 py-2.5 bg-stone-50/80 border-b border-stone-100">
            <p className="truncate text-sm font-semibold text-stone-900">
              {user.name}
            </p>
            {user.email && (
              <p className="truncate text-xs text-stone-500">{user.email}</p>
            )}
          </div>

          <div className="p-1.5 flex flex-col gap-0.5">
            {isAdmin && (
              <Link
                to="/admin"
                role="menuitem"
                className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-[#2d7a1a] hover:bg-emerald-50 transition-colors"
              >
                <span>Admin panel</span>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Staff
                </span>
              </Link>
            )}

            {canLogout && (
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full text-left rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
              >
                Log out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
