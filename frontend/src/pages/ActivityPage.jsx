import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyCommentsRequest } from "../api/comment.api";
import PageContainer from "../components/layout/PageContainer";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ErrorBanner from "../components/ui/ErrorBanner";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/error";
import { formatEditorialDateTime } from "../utils/formatDate";

/**
 * Lightweight Account & Activity Page (`/activity`).
 *
 * Displays the signed-in member's account details, quick navigation to My Essays,
 * and recent comments fetched from `GET /comment/my-comments`.
 * Safely handles orphaned comments whose parent essay was deleted (`comment.blog === null`).
 */
export default function ActivityPage() {
  const { user } = useAuth();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function fetchMyComments() {
      setLoading(true);
      setError("");

      try {
        const result = await getMyCommentsRequest();
        if (isCancelled) return;
        setComments(result.comments);
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load your recent comments."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchMyComments();

    return () => {
      isCancelled = true;
    };
  }, [retryTick]);

  return (
    <PageContainer className="animate-editorial-in">
      {/* Account Summary Header */}
      <section className="rounded-2xl border border-hairline bg-surface p-6 shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Avatar
              name={user?.fullName || "Reader"}
              imageUrl={user?.profileImageURL}
              size="lg"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
                Member Account · {user?.role || "user"}
              </p>
              <h1 className="mt-1 truncate font-serif text-3xl font-medium text-ink sm:text-4xl">
                {user?.fullName}
              </h1>
              <p className="truncate text-sm text-ink-muted">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/my-blogs">
              <Button variant="secondary" size="sm">
                My Essays
              </Button>
            </Link>
            <Link to="/create">
              <Button size="sm">Write Essay</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Comments Activity */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
              Discussion History
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
              My Recent Comments
            </h2>
          </div>

          {!loading && !error && (
            <span className="text-xs font-medium text-ink-faint">
              {comments.length} {comments.length === 1 ? "comment" : "comments"}
            </span>
          )}
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading comment activity">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-hairline bg-surface p-5 shadow-card animate-pulse"
                >
                  <div className="h-3.5 w-48 rounded bg-surface-subtle" />
                  <div className="mt-3 h-4 w-full rounded bg-surface-subtle" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-surface-subtle" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="space-y-4">
              <ErrorBanner message={error} />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRetryTick((prev) => prev + 1)}
              >
                Try again
              </Button>
            </div>
          ) : comments.length === 0 ? (
            <EmptyState
              title="No comments posted yet"
              description="Join the conversation on any essay in the Editorial Feed and your responses will appear here."
              action={
                <Link to="/">
                  <Button variant="secondary">Browse Editorial Feed</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => {
                const timestamp = formatEditorialDateTime(comment.createdAt);
                const likeCount = Array.isArray(comment.likes)
                  ? comment.likes.length
                  : 0;
                const isReply = Boolean(comment.parentComment);

                return (
                  <article
                    key={comment._id}
                    className="rounded-2xl border border-hairline bg-surface p-5 shadow-card transition hover:border-hairline-strong sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-medium text-ink-muted">
                          {isReply ? "Reply" : "Comment"}
                        </span>
                        {timestamp && <span>{timestamp}</span>}
                      </div>

                      <span className="tabular-nums text-ink-faint">
                        {likeCount} {likeCount === 1 ? "like" : "likes"}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink sm:text-[15px]">
                      {comment.content}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3.5 text-xs">
                      {comment.blog?._id ? (
                        <>
                          <div className="min-w-0">
                            <span className="text-ink-faint">On essay: </span>
                            <Link
                              to={`/blogs/${comment.blog._id}`}
                              className="font-serif text-sm font-medium text-ink underline decoration-hairline-strong underline-offset-4 transition hover:text-accent hover:decoration-accent"
                            >
                              {comment.blog.title}
                            </Link>
                          </div>

                          <Link
                            to={`/blogs/${comment.blog._id}`}
                            className="shrink-0 font-medium text-accent transition hover:text-accent-hover"
                          >
                            View discussion →
                          </Link>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-subtle px-2.5 py-1 text-xs text-ink-faint">
                          Original essay deleted — no longer available
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PageContainer>
  );
}
