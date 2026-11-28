/**
 * Editorial Search & Filter Toolbar for the main feed.
 * Supports keyword search (`?search=`) and author filtering (`?author=`).
 */
export default function SearchBar({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  activeAuthorId,
  activeAuthorName,
  currentUserId,
  onToggleMyEssays,
  onClearAuthor,
}) {
  const isFilteringMine = Boolean(currentUserId && activeAuthorId === currentUserId);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={onSearchSubmit} className="relative flex-1">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
              clipRule="evenodd"
            />
          </svg>

          <input
            type="search"
            aria-label="Search essays by title or content"
            placeholder="Search essays by title or keywords..."
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            className="w-full rounded-xl border border-hairline-strong bg-surface py-2.5 pl-10 pr-20 text-sm text-ink placeholder:text-ink-faint/80 transition focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
          />

          {searchInput && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
            >
              Clear
            </button>
          )}
        </form>

        {currentUserId && (
          <button
            type="button"
            onClick={onToggleMyEssays}
            aria-pressed={isFilteringMine}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
              isFilteringMine
                ? "border-ink bg-ink text-paper"
                : "border-hairline-strong bg-surface text-ink hover:bg-surface-subtle"
            }`}
          >
            <span>My Essays Only</span>
          </button>
        )}
      </div>

      {/* Active Author Filter Pill */}
      {activeAuthorId && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-ink-faint">Filtered by author:</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-accent-soft px-3 py-1 font-medium text-accent">
            <span>{activeAuthorName || "Selected Author"}</span>
            <button
              type="button"
              onClick={onClearAuthor}
              aria-label="Clear author filter"
              className="rounded-full p-0.5 transition hover:bg-amber-200/60"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
