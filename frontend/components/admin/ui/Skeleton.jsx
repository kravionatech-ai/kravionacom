"use client";

export function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`motion-safe:animate-pulse rounded-[6px] bg-[#E8ECEA] ${className}`}
    />
  );
}

export function MetricStripSkeleton({ count = 4 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading metrics"
      className={`grid grid-cols-1 divide-y divide-[#E4E7E5] rounded-xl border border-[#E4E7E5] bg-white sm:divide-y-0 sm:divide-x ${count === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}
    >
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="space-y-2.5 p-4">
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-7 w-20" />
          <SkeletonBlock className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, columns = 5 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading table"
      className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white"
    >
      <div className="border-b border-[#E4E7E5] bg-[#F7F8F7] px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <SkeletonBlock className="h-4 w-36" />
          <SkeletonBlock className="h-4 w-24" />
        </div>
      </div>
      <div className="divide-y divide-[#E4E7E5]">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid items-center gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, colIndex) => (
              <SkeletonBlock
                key={colIndex}
                className={colIndex === 0 ? "h-4 w-3/4" : "h-3.5 w-2/3"}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}