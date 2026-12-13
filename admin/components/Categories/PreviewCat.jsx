"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ErrorState, SkeletonBlock, StatusBadge } from "@/components/ui";

function InfoBlock({ label, value }) {
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C6865]">
        {label}
      </span>
      <div className="min-h-[38px] rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3 py-2 text-[13px] text-[#17211F] break-words whitespace-pre-wrap">
        {value || <span className="text-[#76827F]">—</span>}
      </div>
    </div>
  );
}

export default function PreviewCat({ id, setPreviewCat }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${id}`)
      .then(async (res) => {
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || "Failed to load category.");
        if (active) setData(result.data || result.category || result);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load category.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Category preview"
      onClick={() => setPreviewCat(false)}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#E4E7E5] bg-[#F7F8F7] px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#17211F]">Category Preview</h2>
            <p className="text-[12px] text-[#5C6865]">Read-only details and SEO tags.</p>
          </div>
          <button
            type="button"
            onClick={() => setPreviewCat(false)}
            aria-label="Close"
            className="rounded-[6px] p-1.5 text-[#5C6865] hover:bg-[#E4E7E5]/60 hover:text-[#17211F]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="space-y-3">
              <SkeletonBlock className="h-10 w-full" />
              <SkeletonBlock className="h-24 w-full" />
              <SkeletonBlock className="h-24 w-full" />
            </div>
          ) : error ? (
            <ErrorState title="Could not load category" message={error} />
          ) : data ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <InfoBlock label="Name" value={data.name} />
                <InfoBlock label="Slug" value={data.slug} />
                <div className="sm:col-span-2">
                  <InfoBlock label="Description" value={data.description} />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C6865]">
                    Status
                  </span>
                  <StatusBadge status={data.status} dot />
                </div>
                <InfoBlock label="Content type" value={data.contentType || "all"} />
              </div>
              <div className="grid gap-4 border-t border-[#E4E7E5] pt-4 sm:grid-cols-2">
                <InfoBlock label="Meta title" value={data.metaTitle} />
                <InfoBlock label="Canonical URL" value={data.canonicalUrl} />
                <InfoBlock label="Meta description" value={data.metaDescription} />
                <InfoBlock label="Meta keywords" value={data.metaKeywords} />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}