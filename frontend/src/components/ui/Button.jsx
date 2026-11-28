/**
 * Reusable Button component adhering to the Folio editorial design system.
 */
export default function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  ...props
}) {
  const baseStyles =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";

  const variants = {
    primary: "bg-ink text-paper hover:bg-zinc-800 active:scale-[0.99]",
    accent: "bg-accent text-white hover:bg-accent-hover active:scale-[0.99]",
    secondary:
      "border border-hairline-strong bg-surface text-ink hover:bg-surface-subtle active:scale-[0.99]",
    ghost: "text-ink-muted hover:bg-surface-subtle hover:text-ink",
    danger: "bg-danger text-white hover:bg-red-800 active:scale-[0.99]",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-5 py-3 text-sm",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${
        sizes[size] || sizes.md
      } ${className}`}
      {...props}
    >
      {loading && (
        <svg
          aria-hidden="true"
          className="h-4 w-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-85"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
          />
        </svg>
      )}
      <span>{children}</span>
    </button>
  );
}
