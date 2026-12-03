/**
 * Reusable editorial Like button for essays and comments.
 *
 * When `onCountClick` is provided, renders two sibling buttons inside one pill:
 * - Heart button toggles like/unlike (`onToggle`)
 * - Count button opens the likers modal (`onCountClick`) without toggling like state
 */
export default function LikeButton({
  liked = false,
  count = 0,
  pending = false,
  onToggle,
  onCountClick,
  size = "md",
  ariaLabel,
  countAriaLabel,
  className = "",
}) {
  const iconSizes = {
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
  };

  const heartIcon = (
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
  );

  const toneClasses = liked
    ? "border-amber-300 bg-accent-soft text-accent"
    : "border-hairline-strong bg-surface text-ink-muted";

  if (typeof onCountClick === "function") {
    const paddingToggle = size === "sm" ? "pl-2.5 pr-1.5 py-1" : "pl-3 pr-2 py-1.5";
    const paddingCount = size === "sm" ? "pl-1.5 pr-2.5 py-1" : "pl-2 pr-3 py-1.5";

    return (
      <div
        className={`inline-flex items-center overflow-hidden rounded-full border text-xs font-medium transition-colors ${toneClasses} ${className}`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle?.(e);
          }}
          disabled={pending}
          aria-pressed={liked}
          aria-label={ariaLabel || (liked ? "Unlike" : "Like")}
          className={`inline-flex items-center transition cursor-pointer disabled:cursor-wait disabled:opacity-70 ${paddingToggle} ${
            liked ? "hover:bg-amber-100" : "hover:bg-surface-subtle hover:text-ink"
          }`}
        >
          {heartIcon}
        </button>

        <span
          aria-hidden="true"
          className={`h-3 w-px ${liked ? "bg-amber-300" : "bg-hairline-strong"}`}
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCountClick();
          }}
          aria-label={
            countAriaLabel ||
            `View ${count} ${count === 1 ? "person who liked this" : "people who liked this"}`
          }
          title="View who liked this"
          className={`tabular-nums transition cursor-pointer ${paddingCount} ${
            liked
              ? "hover:bg-amber-100 hover:underline"
              : "hover:bg-surface-subtle hover:text-ink hover:underline"
          }`}
        >
          {count}
        </button>
      </div>
    );
  }

  const singleSizes = {
    sm: "px-2.5 py-1 text-xs gap-1.5",
    md: "px-3.5 py-1.5 text-xs gap-2",
  };

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={
        ariaLabel ||
        `${liked ? "Unlike" : "Like"} (${count} ${count === 1 ? "like" : "likes"})`
      }
      className={`inline-flex items-center rounded-full border font-medium transition-all duration-150 cursor-pointer disabled:cursor-wait disabled:opacity-75 ${
        singleSizes[size] || singleSizes.md
      } ${
        liked
          ? "border-amber-300 bg-accent-soft text-accent hover:bg-amber-100"
          : "border-hairline-strong bg-surface text-ink-muted hover:border-ink/40 hover:text-ink"
      } ${className}`}
    >
      {heartIcon}
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
