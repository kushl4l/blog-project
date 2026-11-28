import { Link } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";

/**
 * Milestone 1 Authenticated Home Shell.
 *
 * Only rendered after `ProtectedRoute` verifies an active HTTP-only cookie
 * session via `GET /user/me`. In Milestone 2, this page will render the live
 * editorial blog feed (`GET /blog`) with search and pagination.
 */
export default function HomePage() {
  const { user, logout } = useAuth();

  return (
    <PageContainer className="animate-editorial-in">
      {/* Editorial Masthead Intro */}
      <section className="border-b border-hairline pb-8">
        <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
          Authenticated Member Workspace · Milestone 1
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-medium tracking-tight text-ink sm:text-5xl">
          Welcome to Folio, {user?.fullName}.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
          Your HTTP-only cookie session is active and hydrated via{" "}
          <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">
            GET /user/me
          </code>
          . Refresh the page to confirm your session persists across browser reloads.
        </p>
      </section>

      {/* Hydrated Session Card & Quick Navigation */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-hairline bg-surface p-6 shadow-card lg:col-span-5">
          <div className="flex items-center gap-4">
            <Avatar
              name={user?.fullName || "User"}
              imageUrl={user?.profileImageURL}
              size="lg"
            />
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-accent uppercase">
                {user?.role || "user"}
              </span>
              <h2 className="mt-1 truncate font-serif text-2xl font-medium text-ink">
                {user?.fullName}
              </h2>
              <p className="truncate text-sm text-ink-muted">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-hairline pt-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-faint">Hydrated User ID</dt>
              <dd className="truncate font-mono text-xs text-ink">{user?._id}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-faint">Session Storage</dt>
              <dd className="text-xs font-medium text-success">HTTP-only Cookie</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/profile">
              <Button variant="secondary" size="sm">
                View Profile Shell
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={logout}>
              Sign out
            </Button>
          </div>
        </div>

        {/* Upcoming Milestones Overview */}
        <div className="rounded-2xl border border-hairline bg-surface p-6 shadow-card lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium text-ink">
            Editorial Platform Roadmap
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Foundation, design system, routing, and authentication are wired up. The
            remaining modules will be integrated cleanly over the next milestones:
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              to="/create"
              className="group rounded-xl border border-hairline bg-paper p-4 transition hover:border-hairline-strong hover:bg-surface-subtle"
            >
              <p className="text-xs font-semibold text-accent uppercase">Milestone 2</p>
              <p className="mt-1 font-medium text-ink group-hover:underline">
                Feed, Search, Pagination &amp; Reader
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                Connects GET /blog and GET /blog/:id with sanitized author data.
              </p>
            </Link>

            <Link
              to="/my-blogs"
              className="group rounded-xl border border-hairline bg-paper p-4 transition hover:border-hairline-strong hover:bg-surface-subtle"
            >
              <p className="text-xs font-semibold text-accent uppercase">Milestone 3</p>
              <p className="mt-1 font-medium text-ink group-hover:underline">
                Create, Edit &amp; Delete Blogs
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                Multipart FormData Cloudinary cover uploads &amp; author ownership checks.
              </p>
            </Link>

            <Link
              to="/profile"
              className="group rounded-xl border border-hairline bg-paper p-4 transition hover:border-hairline-strong hover:bg-surface-subtle sm:col-span-2"
            >
              <p className="text-xs font-semibold text-accent uppercase">Milestone 4</p>
              <p className="mt-1 font-medium text-ink group-hover:underline">
                Likes, Nested Comments &amp; Profile Activity
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                Blog/comment likes, multi-level replies tree, and My Comments overview.
              </p>
            </Link>
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
