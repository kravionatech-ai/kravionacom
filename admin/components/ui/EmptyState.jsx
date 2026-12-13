"use client";

import { AlertCircle, FolderOpen, RefreshCw } from "lucide-react";

export default function EmptyState({
  icon: Icon = FolderOpen,
  title = "No items found",
  description = "There is nothing to display here yet.",
  action = null,
  compact = false,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "px-4 py-8" : "px-6 py-12"
      } ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E4E7E5] bg-[#F7F8F7] text-[#5C6865]">
        <Icon size={18} strokeWidth={1.75} />
      </div>
      <h3 className="mt-3 text-[14px] font-semibold text-[#17211F]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-[13px] leading-5 text-[#5C6865]">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message = "Unable to load data from the server.",
  onRetry,
  retrying = false,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-6 py-10 text-center ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#FECACA] bg-white text-[#B91C1C]">
        <AlertCircle size={18} strokeWidth={1.75} />
      </div>
      <h3 className="mt-3 text-[14px] font-semibold text-[#17211F]">{title}</h3>
      <p className="mt-1 max-w-md text-[13px] leading-5 text-[#5C6865]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={14} className={retrying ? "animate-spin" : ""} />
          Retry
        </button>
      )}
    </div>
  );
}