"use client";

import EmptyState from "./ui/EmptyState";
import { SkeletonBlock } from "./ui/Skeleton";

export function ContentLoader({ label = "Loading content…" }) {
  return (
    <div
      className="flex min-h-[240px] flex-col items-center justify-center gap-3 p-8 text-center"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="w-full max-w-sm space-y-2.5">
        <SkeletonBlock className="mx-auto h-4 w-40" />
        <SkeletonBlock className="mx-auto h-3 w-56" />
      </div>
      <p className="text-[13px] text-[#5C6865]">{label}</p>
    </div>
  );
}

export { EmptyState };