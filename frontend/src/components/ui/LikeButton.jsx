/**
 * Reusable editorial Like button for essays and comments.
 *
 * Displays active liked state, live count, accessible `aria-pressed`,
 * and disabled protection while an optimistic request is in flight.
 */
export default function LikeButton({
  liked = false,
  count = 0,
  pending = false,
  onToggle,
  size = "md",
  ariaLabel,
  className = "",
}) {
  const sizes = {
    sm: "px-2.5 py-1 text-xs gap-1.5",
    md: "px-3.5 py-1.5 text-xs gap-2",
  };

  const iconSizes = {
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
  };

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={
        ariaLabel || `${liked ? "Unlike" : "Like"} (${count} ${count === 1 ? "like" : "likes"})`
      }
      className={`inline-flex items-center rounded-full border font-medium transition-all duration-150 cursor-pointer disabled:cursor-wait disabled:opacity-75 ${
        sizes[size] || sizes.md
      } ${
        liked
          ? "border-amber-300 bg-accent-soft text-accent hover:bg-amber-100"
          : "border-hairline-strong bg-surface text-ink-muted hover:border-ink/40 hover:text-ink"
      } ${className}`}
    >
      <svg
        aria-hidden="true"
        className={`${iconSizes[size] || iconSizes.md} transition-transform ${
          liked ? "scale-105" : ""
        }`}
        viewBox="0 0 24 24"
        fill={liked ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={liked ? "1.5" : "1.8"}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
        />
      </svg>
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
