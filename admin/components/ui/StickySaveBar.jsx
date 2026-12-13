"use client";

import { Loader2, Save } from "lucide-react";

export default function StickySaveBar({
  dirty = false,
  saving = false,
  onSave,
  onCancel,
  saveLabel = "Save changes",
  cancelLabel = "Discard",
  dirtyLabel = "Unsaved changes",
  cleanLabel = "All changes saved",
  disabled = false,
  className = "",
}) {
  return (
    <div
      className={`sticky bottom-0 z-20 border-t border-[#E4E7E5] bg-white px-4 py-3 sm:px-6 ${className}`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px]">
          <span
            className={`h-2 w-2 rounded-full ${
              dirty ? "bg-[#D97706]" : "bg-[#16A34A]"
            }`}
            aria-hidden="true"
          />
          <span className={dirty ? "font-medium text-[#9A5209]" : "text-[#5C6865]"}>
            {dirty ? dirtyLabel : cleanLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={saving || !dirty}
              className="inline-flex h-9 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-white px-3.5 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saving || disabled || !dirty}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[6px] border border-[#0F5E63] bg-[#0F5E63] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span>{saving ? "Saving..." : saveLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}