"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

const getPages = (currentPage, totalPages) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([
    1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);

  return [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);
};

export default function Pagination({
  page = 1,
  totalPages = 0,
  total = 0,
  limit = 20,
  itemLabel = "items",
  onPageChange,
  className = "",
}) {
  const safeTotalPages = Math.max(Number(totalPages) || 0, 0);
  if (safeTotalPages <= 1) return null;

  const pages = getPages(page, safeTotalPages);
  const firstItem = total ? (page - 1) * limit + 1 : 0;
  const lastItem = Math.min(page * limit, total);

  return (
    <div
      className={`sticky bottom-0 z-20 flex flex-col gap-2 border-t border-[#E4E7E5] bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <p className="tabular-nums text-[12px] text-[#5C6865]">
        Showing <span className="font-medium text-[#17211F]">{firstItem}–{lastItem}</span> of{" "}
        <span className="font-medium text-[#17211F]">{total}</span> {itemLabel}
      </p>

      <nav className="flex flex-wrap items-center gap-1" aria-label={`${itemLabel} pagination`}>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-white px-2 text-[12px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={13} />
          Previous
        </button>

        {pages.map((pageNumber, index) => {
          const previousPage = pages[index - 1];
          const showGap = previousPage && pageNumber - previousPage > 1;

          return (
            <span key={pageNumber} className="contents">
              {showGap ? (
                <span className="px-1 text-[12px] text-[#76827F]">…</span>
              ) : null}
              <button
                type="button"
                onClick={() => onPageChange(pageNumber)}
                aria-current={pageNumber === page ? "page" : undefined}
                className={`tabular-nums h-7 min-w-7 rounded-[6px] border px-2 text-[12px] font-medium transition-colors ${
                  pageNumber === page
                    ? "border-[#0F5E63] bg-[#0F5E63] text-white"
                    : "border-[#E4E7E5] bg-white text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
                }`}
              >
                {pageNumber}
              </button>
            </span>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= safeTotalPages}
          className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-white px-2 text-[12px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight size={13} />
        </button>
      </nav>
    </div>
  );
}