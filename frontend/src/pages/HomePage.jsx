import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { getAllBlogs } from "../api/blog.api";
import BlogCard from "../components/blog/BlogCard";
import Pagination from "../components/blog/Pagination";
import SearchBar from "../components/blog/SearchBar";
import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ErrorBanner from "../components/ui/ErrorBanner";
import LikersModal from "../components/ui/LikersModal";
import { BlogCardSkeleton, FeaturedBlogSkeleton } from "../components/ui/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../utils/error";

const ALLOWED_LIMITS = [6, 9, 12];

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Public Editorial Feed (`GET /blog`).
 *
 * Accessible without authentication so visitors can read, search, filter by author,
 * and paginate through published essays. Syncs `page`, `limit`, `search`, and `author`
 * with URL query parameters so shared links and Back/Forward navigation preserve state.
 */
export default function HomePage() {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePositiveInt(searchParams.get("page"), 1);
  const rawLimit = parsePositiveInt(searchParams.get("limit"), 6);
  const limit = ALLOWED_LIMITS.includes(rawLimit) ? rawLimit : 6;
  const searchParam = searchParams.get("search") || "";
  const authorParam = searchParams.get("author") || "";

  const [searchInput, setSearchInput] = useState(searchParam);
  const debouncedSearch = useDebounce(searchInput, 350);

  // Remembers friendly author display names across card/reader clicks.
  const [authorNamesById, setAuthorNamesById] = useState(() => {
    const initial = {};
    if (authorParam && location.state?.authorName) {
      initial[authorParam] = location.state.authorName;
    }
    return initial;
  });

  const [feedState, setFeedState] = useState({
    blogs: [],
    currentPage: page,
    totalPages: 0,
    totalBlogs: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);
  const [blogForLikers, setBlogForLikers] = useState(null);

  // Keep input synced when URL search param changes externally (e.g. browser Back button).
  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  // Capture passed author name when arriving from BlogDetailPage.
  useEffect(() => {
    if (authorParam && location.state?.authorName) {
      setAuthorNamesById((prev) => ({
        ...prev,
        [authorParam]: location.state.authorName,
      }));
    }
  }, [authorParam, location.state]);

  const updateParams = useCallback(
    (updates) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);

        Object.entries(updates).forEach(([key, value]) => {
          if (value === undefined || value === null || value === "") {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        });

        return next;
      });
    },
    [setSearchParams]
  );

  // Push debounced search text into URL params once typing settles.
  useEffect(() => {
    if (debouncedSearch !== searchInput) return;

    const trimmed = debouncedSearch.trim();
    if (trimmed !== searchParam) {
      updateParams({ search: trimmed, page: 1 });
    }
  }, [debouncedSearch, searchInput, searchParam, updateParams]);

  // Fetch paginated blogs whenever query parameters change.
  useEffect(() => {
    let isCancelled = false;

    async function fetchFeed() {
      setLoading(true);
      setError("");

      try {
        const result = await getAllBlogs({
          page,
          limit,
          search: searchParam,
          author: authorParam,
        });

        if (isCancelled) return;

        setFeedState({
          blogs: result.blogs,
          currentPage: result.currentPage,
          totalPages: result.totalPages,
          totalBlogs: result.totalBlogs,
        });

        // Cache author full names from populated feed items for filter chips.
        setAuthorNamesById((prev) => {
          const next = { ...prev };
          let changed = false;

          result.blogs.forEach((blog) => {
            const id = blog.createdBy?._id;
            const fullName = blog.createdBy?.fullName;
            if (id && fullName && next[id] !== fullName) {
              next[id] = fullName;
              changed = true;
            }
          });

          return changed ? next : prev;
        });
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load essays right now."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchFeed();

    return () => {
      isCancelled = true;
    };
  }, [page, limit, searchParam, authorParam, retryTick]);

  const activeAuthorName = useMemo(() => {
    if (!authorParam) return "";
    if (user?._id && authorParam === user._id) return user.fullName;
    return authorNamesById[authorParam] || "Selected Author";
  }, [authorParam, authorNamesById, user]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed !== searchParam) {
      updateParams({ search: trimmed, page: 1 });
    }
  }

  function handleClearSearch() {
    setSearchInput("");
    if (searchParam) {
      updateParams({ search: "", page: 1 });
    }
  }

  function handleAuthorSelect(authorId, authorName) {
    if (!authorId) return;
    if (authorName) {
      setAuthorNamesById((prev) => ({ ...prev, [authorId]: authorName }));
    }
    updateParams({ author: authorId, page: 1 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleToggleMyEssays() {
    if (!user?._id) return;
    if (authorParam === user._id) {
      updateParams({ author: "", page: 1 });
    } else {
      updateParams({ author: user._id, page: 1 });
    }
  }

  function handleClearAuthor() {
    updateParams({ author: "", page: 1 });
  }

  function handleResetAllFilters() {
    setSearchInput("");
    updateParams({ search: "", author: "", page: 1 });
  }

  function handlePageChange(nextPage) {
    updateParams({ page: nextPage });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLimitChange(nextLimit) {
    updateParams({ limit: nextLimit, page: 1 });
  }

  function handleBlogLikesUpdated(blogId, nextLikes) {
    setFeedState((prev) => ({
      ...prev,
      blogs: prev.blogs.map((item) =>
        item._id === blogId ? { ...item, likes: nextLikes } : item
      ),
    }));
  }

  const hasActiveFilter = Boolean(searchParam || authorParam);
  const showFeaturedLead =
    page === 1 && !hasActiveFilter && feedState.blogs.length > 0;

  const featuredBlog = showFeaturedLead ? feedState.blogs[0] : null;
  const gridBlogs = showFeaturedLead ? feedState.blogs.slice(1) : feedState.blogs;

  return (
    <PageContainer className="animate-editorial-in">
      {/* Editorial Feed Header */}
      <section className="border-b border-hairline pb-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
              Folio · Editorial Dispatch
            </p>
            <h1 className="mt-2 font-serif text-4xl leading-tight font-medium tracking-tight text-ink sm:text-5xl">
              {authorParam ? `Essays by ${activeAuthorName}` : "Latest Essays"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
              {authorParam
                ? "Browsing published pieces from this writer. Clear the filter anytime to return to the full journal."
                : "Thoughtful long-form writing, engineering notes, and visual stories from the Folio community."}
            </p>
          </div>

          {!loading && !error && (
            <p className="shrink-0 text-xs font-medium text-ink-faint">
              {feedState.totalBlogs}{" "}
              {feedState.totalBlogs === 1 ? "published essay" : "published essays"}
            </p>
          )}
        </div>

        {/* Search & Author Filter Controls */}
        <div className="mt-6">
          <SearchBar
            searchInput={searchInput}
            onSearchInputChange={setSearchInput}
            onSearchSubmit={handleSearchSubmit}
            onClearSearch={handleClearSearch}
            activeAuthorId={authorParam}
            activeAuthorName={activeAuthorName}
            currentUserId={user?._id}
            onToggleMyEssays={handleToggleMyEssays}
            onClearAuthor={handleClearAuthor}
          />
        </div>
      </section>

      {/* Main Content States */}
      <section className="mt-8">
        {loading ? (
          <div className="space-y-8" aria-busy="true" aria-label="Loading essays">
            {page === 1 && !hasActiveFilter && <FeaturedBlogSkeleton />}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: page === 1 && !hasActiveFilter ? 3 : 6 }).map(
                (_, index) => (
                  <BlogCardSkeleton key={index} />
                )
              )}
            </div>
          </div>
        ) : error ? (
          <div className="space-y-4">
            <ErrorBanner message={error} />
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                onClick={() => setRetryTick((prev) => prev + 1)}
              >
                Try again
              </Button>
              {hasActiveFilter && (
                <Button variant="ghost" onClick={handleResetAllFilters}>
                  Reset search &amp; filters
                </Button>
              )}
            </div>
          </div>
        ) : feedState.blogs.length === 0 ? (
          <EmptyState
            title={
              hasActiveFilter
                ? "No matching essays found"
                : page > 1
                ? "Nothing on this page"
                : "No essays published yet"
            }
            description={
              hasActiveFilter
                ? "Try adjusting your search keywords or clearing the active author filter."
                : page > 1
                ? "You navigated past the available pages. Return to page 1 to browse published essays."
                : "The editorial feed is quiet right now. Once essays are published, they will appear here."
            }
            icon={
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
            }
            action={
              hasActiveFilter ? (
                <Button variant="secondary" onClick={handleResetAllFilters}>
                  Clear all filters
                </Button>
              ) : page > 1 ? (
                <Button variant="secondary" onClick={() => handlePageChange(1)}>
                  Go to Page 1
                </Button>
              ) : user?._id ? (
                <Link to="/create">
                  <Button>Write the First Essay</Button>
                </Link>
              ) : (
                <Link to="/login" state={{ from: { pathname: "/create" } }}>
                  <Button>Sign in to Write</Button>
                </Link>
              )
            }
          />
        ) : (
          <div className="space-y-8">
            {featuredBlog && (
              <BlogCard
                blog={featuredBlog}
                variant="featured"
                onAuthorSelect={handleAuthorSelect}
                onLikesUpdated={handleBlogLikesUpdated}
                onOpenLikes={setBlogForLikers}
              />
            )}

            {gridBlogs.length > 0 && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {gridBlogs.map((blog) => (
                  <BlogCard
                    key={blog._id}
                    blog={blog}
                    onAuthorSelect={handleAuthorSelect}
                    onLikesUpdated={handleBlogLikesUpdated}
                    onOpenLikes={setBlogForLikers}
                  />
                ))}
              </div>
            )}

            <Pagination
              currentPage={feedState.currentPage}
              totalPages={feedState.totalPages}
              totalBlogs={feedState.totalBlogs}
              limit={limit}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
            />
          </div>
        )}
      </section>

      <LikersModal
        isOpen={Boolean(blogForLikers)}
        targetType="blog"
        targetId={blogForLikers?._id}
        title="People who appreciated this essay"
        subtitle={blogForLikers?.title || ""}
        onClose={() => setBlogForLikers(null)}
      />
    </PageContainer>
  );
}
