import { Link, useLocation } from "react-router-dom";

/**
 * Lightweight inline editorial prompt shown when a logged-out visitor clicks
 * a protected engagement action (Like, Add a comment, or Reply).
 * Preserves `state={{ from: location }}` so signing in or creating an account
 * returns the visitor right back to the essay or feed they were reading.
 */
export default function SignInPrompt({
  message = "Sign in to continue.",
  notice = "Sign in to like essays, post comments, and join the conversation.",
  compact = false,
  onDismiss,
  className = "",
}) {
  const location = useLocation();
  const authState = { from: location, notice };

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-hairline bg-paper text-ink-muted animate-editorial-in ${
        compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-xs sm:text-sm"
      } ${className}`}
    >
      <p className="leading-relaxed">{message}</p>

      <div className="flex shrink-0 items-center gap-2.5">
        <Link
          to="/login"
          state={authState}
          className="font-semibold text-accent underline decoration-accent/40 underline-offset-4 transition hover:text-accent-hover hover:decoration-accent"
        >
          Sign in
        </Link>
        <span aria-hidden="true" className="text-hairline-strong">
          ·
        </span>
        <Link
          to="/signup"
          state={authState}
          className="font-medium text-ink transition hover:text-accent hover:underline"
        >
          Join Folio
        </Link>
        {typeof onDismiss === "function" && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss sign-in prompt"
            className="ml-0.5 rounded p-0.5 text-ink-faint transition hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
