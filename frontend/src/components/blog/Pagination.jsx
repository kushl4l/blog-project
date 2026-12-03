/**
 * Editorial Pagination Bar synced with `page` and `limit` query parameters.
 */
function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = [1];

  if (currentPage > 3) {
    pages.push("ellipsis-left");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis-right");
  }

  pages.push(totalPages);
  return pages;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalBlogs,
  limit,
  onPageChange,
  onLimitChange,
}) {
  if (totalBlogs === 0) return null;

  const startItem = (currentPage - 1) * limit + 1;
  const endItem = Math.min(currentPage * limit, totalBlogs);
  const pageItems = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        <p>
          Showing <span className="font-semibold text-ink">{startItem}</span>–
          <span className="font-semibold text-ink">{endItem}</span> of{" "}
          <span className="font-semibold text-ink">{totalBlogs}</span>{" "}
          {totalBlogs === 1 ? "essay" : "essays"}
        </p>

        <label className="inline-flex items-center gap-2">
          <span className="text-ink-faint">Per page</span>
          <select
            aria-label="Essays per page"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="rounded-lg border border-hairline-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink focus:border-ink focus:outline-none"
          >
            <option value={6}>6</option>
            <option value={9}>9</option>
            <option value={12}>12</option>
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            Previous
          </button>

          {pageItems.map((item) => {
            if (typeof item === "string") {
              return (
                <span key={item} className="px-2 text-xs text-ink-faint">
                  …
                </span>
              );
            }

            const isCurrent = item === currentPage;
            return (
              <button
                key={item}
                type="button"
                aria-current={isCurrent ? "page" : undefined}
                onClick={() => onPageChange(item)}
                className={`min-w-8 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  isCurrent
                    ? "bg-ink text-paper"
                    : "border border-transparent text-ink-muted hover:border-hairline hover:bg-surface hover:text-ink"
                }`}
              >
                {item}
              </button>
            );
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
