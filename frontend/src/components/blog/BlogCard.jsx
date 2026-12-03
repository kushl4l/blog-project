import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toggleBlogLikeRequest } from "../../api/blog.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage } from "../../utils/error";
import {
  createExcerpt,
  estimateReadingTime,
  formatEditorialDate,
} from "../../utils/formatDate";
import Avatar from "../ui/Avatar";
import LikeButton from "../ui/LikeButton";
import SignInPrompt from "../ui/SignInPrompt";

/**
 * Editorial Blog Card supporting two layouts:
 * - `featured`: Wide lead story layout for the newest essay on Page 1.
 * - `default`: Balanced grid card for the main editorial collection.
 */
export default function BlogCard({
  blog,
  variant = "default",
  onAuthorSelect,
  onLikesUpdated,
  onOpenLikes,
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [imageFailed, setImageFailed] = useState(false);
  const [likes, setLikes] = useState(() =>
    Array.isArray(blog?.likes) ? blog.likes : []
  );
  const [likePending, setLikePending] = useState(false);
  const [likePromptOpen, setLikePromptOpen] = useState(false);

  useEffect(() => {
    setLikes(Array.isArray(blog?.likes) ? blog.likes : []);
  }, [blog?.likes]);

  const author = blog?.createdBy;
  const authorName = author?.fullName || "Anonymous Writer";
  const authorId = author?._id || "";
  const formattedDate = formatEditorialDate(blog?.createdAt);
  const readingTime = estimateReadingTime(blog?.body);
  const hasCoverImage = Boolean(blog?.coverImageURL) && !imageFailed;
  const excerpt = createExcerpt(blog?.body, variant === "featured" ? 210 : 140);
  const likedByMe = Boolean(user?._id && likes.includes(user._id));

  function handleAuthorClick() {
    if (authorId && typeof onAuthorSelect === "function") {
      onAuthorSelect(authorId, authorName);
    }
  }

  async function handleToggleLike() {
    if (!user?._id) {
      setLikePromptOpen(true);
      return;
    }

    if (likePending || !blog?._id) return;

    const previousLikes = likes;
    const optimisticLikes = likedByMe
      ? previousLikes.filter((id) => id !== user._id)
      : [...previousLikes, user._id];

    setLikePending(true);
    setLikes(optimisticLikes);

    try {
      const result = await toggleBlogLikeRequest(blog._id);
      const serverLikes = Array.isArray(result.blog?.likes)
        ? result.blog.likes
        : optimisticLikes;
      setLikes(serverLikes);
      onLikesUpdated?.(blog._id, serverLikes);
    } catch (error) {
      setLikes(previousLikes);
      if (error?.response?.status !== 401) {
        showToast({
          type: "error",
          message: getErrorMessage(error, "Could not update like."),
        });
      }
    } finally {
      setLikePending(false);
    }
  }

  const authorMeta = (
    <div>
      <div className="flex items-center justify-between gap-3 border-t border-hairline pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={authorName} imageUrl={author?.profileImageURL} size="sm" />
          <div className="min-w-0">
            {authorId && onAuthorSelect ? (
              <button
                type="button"
                onClick={handleAuthorClick}
                title={`Filter essays by ${authorName}`}
                className="block max-w-full truncate text-left text-xs font-semibold text-ink transition hover:text-accent hover:underline cursor-pointer"
              >
                {authorName}
              </button>
            ) : (
              <p className="truncate text-xs font-semibold text-ink">{authorName}</p>
            )}
            <p className="truncate text-xs text-ink-faint">
              {formattedDate ? `${formattedDate} · ` : ""}
              {readingTime}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <LikeButton
            size="sm"
            liked={likedByMe}
            count={likes.length}
            pending={likePending}
            onToggle={handleToggleLike}
            onCountClick={onOpenLikes ? () => onOpenLikes(blog) : undefined}
            countAriaLabel={`View ${likes.length} ${likes.length === 1 ? "person" : "people"} who appreciated "${blog.title}"`}
          />

          <Link
            to={`/blogs/${blog._id}`}
            className="text-xs font-medium text-accent transition hover:text-accent-hover"
          >
            Read →
          </Link>
        </div>
      </div>

      {!user?._id && likePromptOpen && (
        <SignInPrompt
          compact
          className="mt-3"
          message="Sign in to appreciate this essay."
          notice="Sign in to like essays on Folio."
          onDismiss={() => setLikePromptOpen(false)}
        />
      )}
    </div>
  );

  if (variant === "featured") {
    return (
      <article className="group overflow-hidden rounded-2xl border border-hairline bg-surface shadow-card transition hover:border-hairline-strong">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {hasCoverImage && (
            <Link
              to={`/blogs/${blog._id}`}
              className="relative block aspect-[16/10] overflow-hidden bg-surface-subtle lg:col-span-7 lg:aspect-auto lg:min-h-[340px]"
            >
              <img
                src={blog.coverImageURL}
                alt={blog.title}
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </Link>
          )}

          <div
            className={`flex flex-col justify-between p-6 sm:p-8 lg:p-10 ${
              hasCoverImage ? "lg:col-span-5" : "lg:col-span-12"
            }`}
          >
            <div>
              <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-accent uppercase">
                Latest Dispatch
              </span>

              <Link to={`/blogs/${blog._id}`} className="mt-4 block">
                <h2 className="font-serif text-3xl leading-[1.15] font-medium tracking-tight text-ink transition group-hover:text-accent sm:text-4xl">
                  {blog.title}
                </h2>
              </Link>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
                {excerpt}
              </p>
            </div>

            <div className="mt-8">{authorMeta}</div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong">
      {hasCoverImage ? (
        <Link
          to={`/blogs/${blog._id}`}
          className="block aspect-[16/10] overflow-hidden bg-surface-subtle"
        >
          <img
            src={blog.coverImageURL}
            alt={blog.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>
      ) : (
        <div className="h-1.5 w-full bg-surface-subtle transition-colors group-hover:bg-accent-soft" />
      )}

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <Link to={`/blogs/${blog._id}`} className="block">
            <h2 className="font-serif text-2xl leading-snug font-medium text-ink transition group-hover:text-accent">
              {blog.title}
            </h2>
          </Link>

          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{excerpt}</p>
        </div>

        <div className="mt-6">{authorMeta}</div>
      </div>
    </article>
  );
}
