/**
 * Reusable empty-state callout for feeds, search results, and author lists.
 */
export default function EmptyState({
  title,
  description,
  action = null,
  icon = null,
  className = "",
}) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-hairline-strong bg-surface px-6 py-12 text-center shadow-card ${className}`}
    >
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
          {icon}
        </div>
      )}
      <h2 className="font-serif text-2xl font-medium text-ink">{title}</h2>
      {description && (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
