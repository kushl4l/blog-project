/**
 * Editorial monogram avatar.
 * Falls back gracefully to the user's initials when `profileImageURL` is empty.
 */
export default function Avatar({ name = "User", imageUrl = "", size = "md", className = "" }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";

  const sizes = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-lg",
  };

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`rounded-full border border-hairline object-cover ${
          sizes[size] || sizes.md
        } ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-surface-subtle font-serif font-semibold text-ink ${
        sizes[size] || sizes.md
      } ${className}`}
    >
      {initials}
    </span>
  );
}
