"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import EmptyState, { ErrorState } from "./EmptyState";
import { TableSkeleton } from "./Skeleton";

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  return [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);
}

export default function DataTable({
  columns = [],
  rows = [],
  getRowId = (row) => row._id || row.id,
  loading = false,
  error = "",
  onRetry,
  emptyProps,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  bulkActions = null,
  pagination = null,
  stickyFirst = true,
  stickyLast = true,
  maxHeightClass = "max-h-[calc(100dvh-280px)]",
  onRowClick,
  className = "",
}) {
  const selectedSet = new Set(selectedIds);
  const allVisibleIds = rows.map((row) => getRowId(row)).filter(Boolean);
  const allSelected =
    allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedSet.has(id));
  const someSelected =
    allVisibleIds.some((id) => selectedSet.has(id)) && !allSelected;

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedIds.filter((id) => !allVisibleIds.includes(id)));
    } else {
      const merged = new Set([...selectedIds, ...allVisibleIds]);
      onSelectionChange([...merged]);
    }
  };

  const toggleOne = (id) => {
    if (!onSelectionChange) return;
    if (selectedSet.has(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  if (loading && rows.length === 0) {
    return <TableSkeleton rows={6} columns={Math.min(columns.length || 5, 6)} />;
  }

  if (error && rows.length === 0) {
    return (
      <ErrorState
        title="Unable to load records"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (!loading && rows.length === 0) {
    return (
      <div className="rounded-[8px] border border-[#E4E7E5] bg-white">
        <EmptyState {...emptyProps} />
      </div>
    );
  }

  const totalPages = Math.max(Number(pagination?.totalPages) || 0, 0);
  const currentPage = Number(pagination?.page) || 1;
  const limit = Number(pagination?.limit) || 20;
  const total = Number(pagination?.total) || 0;
  const firstItem = total ? (currentPage - 1) * limit + 1 : 0;
  const lastItem = Math.min(currentPage * limit, total);
  const pages = totalPages > 1 ? getPageNumbers(currentPage, totalPages) : [];

  return (
    <>
      <div
        className={`relative flex flex-col overflow-clip rounded-[8px] border border-[#E4E7E5] bg-white ${className}`}
      >
        <div className={`relative overflow-auto ${maxHeightClass}`}>
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 bg-[#F7F8F7]">
              <tr className="border-b border-[#E4E7E5]">
                {selectable && (
                  <th className="sticky left-0 z-20 w-10 bg-[#F7F8F7] px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all visible rows"
                      checked={allSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = someSelected;
                      }}
                      onChange={toggleAll}
                      className="h-4 w-4 cursor-pointer rounded-[4px] border-[#CFD5D2] accent-[#0F5E63]"
                    />
                  </th>
                )}
                {columns.map((column, colIndex) => {
                  const isFirst = colIndex === 0 && stickyFirst;
                  const isLast = colIndex === columns.length - 1 && stickyLast;
                  const leftOffset = selectable ? "left-10" : "left-0";
                  const alignClass =
                    column.align === "right"
                      ? "text-right"
                      : column.align === "center"
                        ? "text-center"
                        : "text-left";

                  return (
                    <th
                      key={column.key}
                      style={column.width ? { minWidth: column.width } : undefined}
                      className={`whitespace-nowrap px-3.5 py-2.5 text-[12px] font-medium text-[#5C6865] ${alignClass} ${
                        isFirst
                          ? `sticky ${leftOffset} z-20 bg-[#F7F8F7] shadow-[inset_-1px_0_0_#E4E7E5]`
                          : isLast
                            ? "sticky right-0 z-20 bg-[#F7F8F7] shadow-[inset_1px_0_0_#E4E7E5]"
                            : ""
                      } ${column.headerClassName || ""}`}
                    >
                      {column.label}
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E4E7E5] bg-white">
              {rows.map((row, rowIndex) => {
                const rowId = getRowId(row);
                const isSelected = selectedSet.has(rowId);
                const rowBg = isSelected
                  ? "bg-[#EBF4F4]"
                  : "bg-white group-hover:bg-[#F7F8F7]";

                return (
                  <tr
                    key={rowId || rowIndex}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`group transition-colors ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${isSelected ? "bg-[#EBF4F4]" : "hover:bg-[#F7F8F7]"}`}
                  >
                    {selectable && (
                      <td
                        onClick={(event) => event.stopPropagation()}
                        className={`sticky left-0 z-[5] w-10 px-3 py-2.5 text-center ${rowBg}`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select row ${rowIndex + 1}`}
                          checked={isSelected}
                          onChange={() => toggleOne(rowId)}
                          className="h-4 w-4 cursor-pointer rounded-[4px] border-[#CFD5D2] accent-[#0F5E63]"
                        />
                      </td>
                    )}
                    {columns.map((column, colIndex) => {
                      const isFirst = colIndex === 0 && stickyFirst;
                      const isLast = colIndex === columns.length - 1 && stickyLast;
                      const leftOffset = selectable ? "left-10" : "left-0";
                      const alignClass =
                        column.align === "right"
                          ? "text-right"
                          : column.align === "center"
                            ? "text-center"
                            : "text-left";

                      return (
                        <td
                          key={column.key}
                          className={`px-3.5 py-2.5 align-middle text-[#17211F] ${alignClass} ${
                            isFirst
                              ? `sticky ${leftOffset} z-[5] ${rowBg} shadow-[inset_-1px_0_0_#E4E7E5]`
                              : isLast
                                ? `sticky right-0 z-[5] ${rowBg} shadow-[inset_1px_0_0_#E4E7E5]`
                                : ""
                          } ${column.cellClassName || ""}`}
                        >
                          {column.render ? column.render(row, rowIndex) : row[column.key]}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {pagination && (total > 0 || totalPages > 1) && (
          <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-[#E4E7E5] bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="tabular-nums text-[12px] text-[#5C6865]">
              Showing <span className="font-medium text-[#17211F]">{firstItem}–{lastItem}</span> of{" "}
              <span className="font-medium text-[#17211F]">{total}</span>{" "}
              {pagination.itemLabel || "items"}
            </p>

            {totalPages > 1 && (
              <nav
                className="flex flex-wrap items-center gap-1"
                aria-label={`${pagination.itemLabel || "Table"} pagination`}
              >
                <button
                  type="button"
                  onClick={() => pagination.onPageChange?.(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-white px-2 text-[12px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft size={13} />
                  Previous
                </button>

                {pages.map((pageNumber, index) => {
                  const prev = pages[index - 1];
                  const showGap = prev && pageNumber - prev > 1;
                  return (
                    <span key={pageNumber} className="contents">
                      {showGap && (
                        <span className="px-1 text-[12px] text-[#76827F]">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => pagination.onPageChange?.(pageNumber)}
                        aria-current={pageNumber === currentPage ? "page" : undefined}
                        className={`tabular-nums h-7 min-w-7 rounded-[6px] border px-2 text-[12px] font-medium transition-colors ${
                          pageNumber === currentPage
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
                  onClick={() => pagination.onPageChange?.(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-white px-2 text-[12px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Next
                  <ChevronRight size={13} />
                </button>
              </nav>
            )}
          </div>
        )}
      </div>

      {selectable && selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-[8px] border border-[#2C3A37] bg-[#17211F] px-4 py-2.5 text-white shadow-lg"
        >
          <span className="tabular-nums text-[13px] font-medium">
            {selectedIds.length} selected
          </span>
          <div className="h-4 w-px bg-white/20" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-2">{bulkActions}</div>
          <button
            type="button"
            onClick={() => onSelectionChange?.([])}
            aria-label="Clear selection"
            className="ml-1 inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#CFD5D2] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={13} />
            Clear
          </button>
        </div>
      )}
    </>
  );
}