import { Link, useLocation } from "react-router-dom";

/**
 * Editorial split-screen layout shared by LoginPage and SignupPage.
 *
 * Links back to the public Editorial Feed (`/`) so visitors can browse essays
 * freely anytime, or sign in / join Folio to write, like, and comment.
 */
export default function AuthEditorialShell({ title, subtitle, children }) {
  const location = useLocation();
  const isLogin = location.pathname === "/login";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Editorial Manifesto & Brand Story */}
        <aside className="flex flex-col justify-between border-b border-hairline px-6 py-8 sm:px-10 lg:col-span-6 lg:border-b-0 lg:border-r lg:py-12">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-serif text-3xl font-semibold tracking-tight text-ink"
            >
              <span>Folio</span>
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
            </Link>

            <div className="mt-10 lg:mt-20">
              <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
                Independent Editorial Journal
              </p>
              <h1 className="mt-4 font-serif text-4xl leading-[1.12] font-medium tracking-tight text-ink sm:text-5xl">
                A quiet room for long-form thinking.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
                Read essays crafted without clutter, publish visual stories backed by
                Cloudinary, and join thoughtful threaded conversations with fellow writers.
              </p>
              <Link
                to="/"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-accent transition hover:text-accent-hover hover:underline"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Browse public essays</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 hidden border-t border-hairline pt-6 lg:block">
            <dl className="grid grid-cols-3 gap-6 text-xs">
              <div>
                <dt className="font-semibold text-ink">Curated Reading</dt>
                <dd className="mt-1 leading-relaxed text-ink-faint">
                  Distraction-free typography built for deep reading.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Visual Essays</dt>
                <dd className="mt-1 leading-relaxed text-ink-faint">
                  Crisp cover photography with dedicated author controls.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Private Sessions</dt>
                <dd className="mt-1 leading-relaxed text-ink-faint">
                  Secured by HTTP-only JWT cookies for safe access.
                </dd>
              </div>
            </dl>
          </div>
        </aside>

        {/* Right Column: Auth Card */}
        <main className="flex items-center justify-center px-6 py-10 sm:px-10 lg:col-span-6 lg:py-12">
          <div className="w-full max-w-md animate-editorial-in">
            {/* Switcher between Sign In and Create Account */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mb-7 grid grid-cols-2 rounded-xl border border-hairline bg-surface-subtle p-1"
            >
              <Link
                to="/login"
                state={location.state}
                role="tab"
                aria-selected={isLogin}
                className={`rounded-lg py-2 text-center text-sm font-medium transition ${
                  isLogin
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                state={location.state}
                role="tab"
                aria-selected={!isLogin}
                className={`rounded-lg py-2 text-center text-sm font-medium transition ${
                  !isLogin
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Create account
              </Link>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-6 shadow-card sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-ink">{title}</h2>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{subtitle}</p>
              )}

              <div className="mt-6">{children}</div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
