"use client";

import NextImage from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Loader2, Search, UploadCloud, X } from "lucide-react";
import { apiRequest, apiUrl } from "@/components/admin/api";

export default function MediaPicker({ open, onClose, onSelect, title = "Select image" }) {
  const inputRef = useRef(null);
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiRequest("/media/me?limit=48");
      setItems((response.data || []).filter((item) => item.mediaType === "image"));
    } catch (loadError) {
      setError(loadError.message || "Media library could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(loadMedia, 0);
    return () => window.clearTimeout(timer);
  }, [open, loadMedia]);

  const uploadLocalImage = useCallback(
    (file) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setError("Please choose an image file.");
        return;
      }

      setUploading(true);
      setError("");
      const formData = new FormData();
      formData.append("file", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", apiUrl("/media/upload"));
      xhr.withCredentials = true;
      xhr.onload = async () => {
        setUploading(false);
        try {
          const response = JSON.parse(xhr.responseText || "{}");
          const uploaded = response?.data?.[0];
          if (xhr.status >= 200 && xhr.status < 300 && uploaded?.fileUrl) {
            onSelect(uploaded);
            onClose();
            return;
          }
          setError(response?.message || "Image upload failed.");
        } catch {
          setError("Image upload failed.");
        }
      };
      xhr.onerror = () => {
        setUploading(false);
        setError("Network error while uploading the image.");
      };
      xhr.send(formData);
    },
    [onClose, onSelect],
  );

  if (!open) return null;

  const normalizedQuery = query.trim().toLowerCase();
  const visibleItems = items.filter((item) =>
    `${item.originalName} ${item.altText || ""}`.toLowerCase().includes(normalizedQuery),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-[#17211F]/40 p-0 sm:items-center sm:justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[8px] border border-[#E4E7E5] bg-white shadow-lg sm:max-h-[80dvh] sm:rounded-[8px]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-[14px] font-semibold text-[#17211F]">{title}</h2>
            <p className="text-[12px] text-[#5C6865]">
              Choose from the library or upload from your device.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1.5 text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F]"
            aria-label="Close media picker"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col gap-2.5 border-b border-[#E4E7E5] bg-[#F7F8F7] p-3.5 sm:flex-row sm:items-center sm:px-5">
          <label className="relative flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search uploaded images..."
              className="h-8 w-full rounded-[6px] border border-[#E4E7E5] bg-white pl-8 pr-3 text-[13px] text-[#17211F] focus:border-[#0F5E63] focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E] disabled:opacity-60"
          >
            <UploadCloud size={14} />
            <span>{uploading ? "Uploading…" : "Upload image"}</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              uploadLocalImage(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>

        <div className="min-h-48 overflow-y-auto p-4 sm:p-5">
          {error && (
            <p className="mb-4 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-[13px] text-[#B91C1C]">
              {error}
            </p>
          )}
          {loading ? (
            <div className="flex h-48 items-center justify-center text-[13px] text-[#5C6865]">
              <Loader2 className="mr-2 animate-spin text-[#0F5E63]" size={16} />
              Loading images…
            </div>
          ) : visibleItems.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {visibleItems.map((item) => (
                <button
                  type="button"
                  key={item._id}
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group relative overflow-hidden rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] text-left transition-colors hover:border-[#0F5E63]"
                >
                  <NextImage width={320} height={180} unoptimized
                    src={item.fileUrl}
                    alt={item.altText || item.originalName}
                    className="aspect-video w-full object-cover"
                  />
                  <span className="block truncate bg-white p-2 text-[12px] font-medium text-[#17211F]">
                    {item.originalName}
                  </span>
                  <span className="absolute right-2 top-2 rounded-full bg-white p-1 text-[#0F5E63] opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                    <Check size={13} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center text-center text-[#5C6865]">
              <ImagePlus size={22} />
              <p className="mt-2 text-[13px] font-medium text-[#17211F]">No images found</p>
              <p className="text-[12px]">Upload an image from your device to use it here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}