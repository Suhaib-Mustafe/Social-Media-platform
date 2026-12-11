import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-3.5 w-full", className)} aria-hidden="true" />;
}

export function PostSkeleton({ withMedia = false }: { withMedia?: boolean }) {
  return (
    <article className="surface p-4 sm:p-5" aria-hidden="true">
      <div className="flex items-center gap-3">
        <div className="skeleton h-11 w-11 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-[92%]" />
        <Skeleton className="h-3.5 w-[68%]" />
      </div>
      {withMedia && <div className="skeleton mt-4 h-56 w-full rounded-xl" />}
      <div className="mt-4 flex gap-5 border-t border-line pt-3">
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-4 w-14" />
      </div>
    </article>
  );
}

export function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-label="Loading feed">
      {Array.from({ length: count }).map((_, index) => (
        <PostSkeleton key={index} withMedia={index === 0} />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="surface p-4" aria-hidden="true">
      <div className="flex items-center gap-3">
        <div className="skeleton h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="w-1/2" />
          <Skeleton className="w-1/3" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-label="Loading list">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-xl p-3">
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="w-2/5" />
            <Skeleton className="w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
