import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import Avatar from "../ui/Avatar";
import PageContainer from "./PageContainer";

/**
 * Sticky editorial masthead navigation bar.
 * Shown across public reading pages and authenticated studio routes;
 * renders Sign in / Join Folio actions for logged-out visitors and the
 * member menu + Write Essay action when signed in.
 */
export default function Navbar() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const dropdownRef = useRef(null);
  const authState = { from: location };

  // Close profile dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
      setMobileOpen(false);
      showToast({ type: "success", message: "Signed out of Folio." });
    } finally {
      setIsLoggingOut(false);
    }
  }

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive ? "text-ink underline decoration-accent decoration-2 underline-offset-8" : "text-ink-muted hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper/90 backdrop-blur-md">
      <PageContainer className="flex h-16 items-center justify-between gap-4">
        {/* Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-tight text-ink"
        >
          <span>Folio</span>
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Editorial Feed
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/my-blogs" className={navLinkClass}>
                My Essays
              </NavLink>
              <NavLink to="/activity" className={navLinkClass}>
                Activity
              </NavLink>
            </>
          )}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div
              aria-hidden="true"
              className="h-8 w-28 animate-pulse rounded-full bg-surface-subtle"
            />
          ) : isAuthenticated ? (
            <>
              <Link
                to="/create"
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-medium tracking-wide text-paper transition hover:bg-zinc-800"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                <span>Write Essay</span>
              </Link>

              {/* Profile Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2.5 rounded-full border border-hairline bg-surface py-1 pl-1.5 pr-3 transition hover:border-hairline-strong"
                >
                  <Avatar
                    name={user?.fullName || "Reader"}
                    imageUrl={user?.profileImageURL}
                    size="sm"
                  />
                  <span className="max-w-[130px] truncate text-xs font-medium text-ink">
                    {user?.fullName || "Account"}
                  </span>
                  <svg
                    className={`h-3.5 w-3.5 text-ink-faint transition-transform ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-hairline bg-surface p-2 shadow-elevated animate-editorial-in"
                  >
                    <div className="border-b border-hairline px-3 py-2.5">
                      <p className="truncate text-sm font-medium text-ink">{user?.fullName}</p>
                      <p className="truncate text-xs text-ink-faint">{user?.email}</p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/activity"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                      >
                        Activity &amp; Comments
                      </Link>
                      <Link
                        to="/my-blogs"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                      >
                        My Essays
                      </Link>
                      <Link
                        to="/create"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                      >
                        Write a New Essay
                      </Link>
                    </div>

                    <div className="border-t border-hairline pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        disabled={isLoggingOut}
                        onClick={handleLogout}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-danger transition hover:bg-danger-soft disabled:opacity-60"
                      >
                        <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                state={authState}
                className="rounded-lg px-3 py-2 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                state={authState}
                className="inline-flex items-center rounded-lg bg-ink px-3.5 py-2 text-xs font-medium tracking-wide text-paper transition hover:bg-zinc-800"
              >
                Join Folio
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-hairline bg-surface p-2 text-ink md:hidden"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </PageContainer>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-hairline bg-surface px-4 py-4 md:hidden animate-editorial-in">
          {isAuthenticated ? (
            <>
              <div className="mb-4 flex items-center gap-3 border-b border-hairline pb-4">
                <Avatar name={user?.fullName || "Reader"} imageUrl={user?.profileImageURL} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{user?.fullName}</p>
                  <p className="truncate text-xs text-ink-faint">{user?.email}</p>
                </div>
              </div>

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-surface-subtle text-ink"
                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                    }`
                  }
                >
                  Editorial Feed
                </NavLink>
                <NavLink
                  to="/create"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-accent-soft text-accent"
                        : "text-accent hover:bg-surface-subtle"
                    }`
                  }
                >
                  Write Essay
                </NavLink>
                <NavLink
                  to="/my-blogs"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-surface-subtle text-ink"
                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                    }`
                  }
                >
                  My Essays
                </NavLink>
                <NavLink
                  to="/activity"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-surface-subtle text-ink"
                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                    }`
                  }
                >
                  Activity
                </NavLink>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="mt-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-60"
                >
                  {isLoggingOut ? "Signing out..." : "Sign out"}
                </button>
              </nav>
            </>
          ) : (
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-surface-subtle text-ink"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  }`
                }
              >
                Editorial Feed
              </NavLink>
              <Link
                to="/login"
                state={authState}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                state={authState}
                onClick={() => setMobileOpen(false)}
                className="mt-1 rounded-lg bg-ink px-3 py-2 text-center text-sm font-medium text-paper"
              >
                Join Folio
              </Link>
            </nav>
          )}
        </div>
      )}
    </header>
  );
}
