/**
 * Editorial loading skeletons matching the layout of Featured Card, Grid Card,
 * and Single Essay Reader to prevent layout shift while API requests resolve.
 */

export function FeaturedBlogSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-card">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="aspect-[16/10] animate-pulse bg-surface-subtle lg:col-span-7 lg:aspect-auto lg:min-h-[320px]" />
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-4">
            <div className="h-3 w-24 animate-pulse rounded bg-surface-subtle" />
            <div className="h-8 w-5/6 animate-pulse rounded bg-surface-subtle" />
            <div className="h-8 w-2/3 animate-pulse rounded bg-surface-subtle" />
            <div className="space-y-2 pt-2">
              <div className="h-4 w-full animate-pulse rounded bg-surface-subtle" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-surface-subtle" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface-subtle" />
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3 border-t border-hairline pt-5">
            <div className="h-9 w-9 animate-pulse rounded-full bg-surface-subtle" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-28 animate-pulse rounded bg-surface-subtle" />
              <div className="h-3 w-36 animate-pulse rounded bg-surface-subtle" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-card">
      <div className="aspect-[16/10] w-full animate-pulse bg-surface-subtle" />
      <div className="flex flex-1 flex-col justify-between p-6">
        <div className="space-y-3">
          <div className="h-6 w-4/5 animate-pulse rounded bg-surface-subtle" />
          <div className="h-6 w-3/5 animate-pulse rounded bg-surface-subtle" />
          <div className="space-y-2 pt-1">
            <div className="h-3.5 w-full animate-pulse rounded bg-surface-subtle" />
            <div className="h-3.5 w-11/12 animate-pulse rounded bg-surface-subtle" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-subtle" />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3 border-t border-hairline pt-4">
          <div className="h-8 w-8 animate-pulse rounded-full bg-surface-subtle" />
          <div className="space-y-1.5">
            <div className="h-3 w-24 animate-pulse rounded bg-surface-subtle" />
            <div className="h-2.5 w-32 animate-pulse rounded bg-surface-subtle" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function BlogDetailSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 animate-pulse">
      <div className="h-4 w-32 rounded bg-surface-subtle" />

      <div className="space-y-4">
        <div className="h-10 w-11/12 rounded bg-surface-subtle sm:h-12" />
        <div className="h-10 w-3/4 rounded bg-surface-subtle sm:h-12" />
      </div>

      <div className="flex items-center gap-3 border-y border-hairline py-4">
        <div className="h-10 w-10 rounded-full bg-surface-subtle" />
        <div className="space-y-2">
          <div className="h-4 w-36 rounded bg-surface-subtle" />
          <div className="h-3 w-44 rounded bg-surface-subtle" />
        </div>
      </div>

      <div className="aspect-[16/9] w-full rounded-2xl bg-surface-subtle" />

      <div className="space-y-4 pt-2">
        <div className="h-4 w-full rounded bg-surface-subtle" />
        <div className="h-4 w-full rounded bg-surface-subtle" />
        <div className="h-4 w-11/12 rounded bg-surface-subtle" />
        <div className="h-4 w-full rounded bg-surface-subtle" />
        <div className="h-4 w-4/5 rounded bg-surface-subtle" />
      </div>
    </div>
  );
}
