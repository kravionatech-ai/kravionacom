"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";

export default function ConfirmDialog({
  open,
  title = "Confirm action",
  description = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDanger = variant === "danger";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => !loading && onCancel?.()}
    >
      <div
        className="w-full max-w-md rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E7E5] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {isDanger && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]">
                <AlertTriangle size={16} />
              </span>
            )}
            <h2
              id="confirm-dialog-title"
              className="text-[15px] font-semibold text-[#17211F]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-[6px] p-1 text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F] disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-[13px] leading-5 text-[#5C6865]">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E4E7E5] bg-[#F7F8F7] px-5 py-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="inline-flex h-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F2F4F3] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] px-3.5 text-[13px] font-medium text-white transition-colors disabled:opacity-60 ${
              isDanger
                ? "bg-[#B91C1C] hover:bg-[#991B1B]"
                : "bg-[#0F5E63] hover:bg-[#0B4A4E]"
            }`}
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}