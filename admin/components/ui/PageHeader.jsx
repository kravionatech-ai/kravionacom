"use client";

export default function PageHeader({
  title,
  description,
  meta,
  actions,
  toolbar,
  sticky = true,
  className = "",
}) {
  return (
    <div
      className={`${
        sticky ? "sticky top-14 z-30" : ""
      } border-b border-[#E5E9F0] bg-[#F2F5F9]/95 backdrop-blur-xs ${className}`}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[18px] font-semibold tracking-[-0.01em] text-[#17211F]">
                {title}
              </h1>
              {meta && <div className="flex items-center gap-1.5">{meta}</div>}
            </div>
            {description && (
              <p className="mt-0.5 truncate text-[13px] text-[#5C6865]">
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>

        {toolbar && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E7E5] pt-3">
            {toolbar}
          </div>
        )}
      </div>
    </div>
  );
}