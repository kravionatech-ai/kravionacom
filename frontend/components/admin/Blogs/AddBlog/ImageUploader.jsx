"use client";

import NextImage from "next/image";
import { useCallback, useRef, useState } from "react";
import { AlertCircle, FolderOpen, Link2, Loader2, RotateCcw, UploadCloud, X } from "lucide-react";
import { apiUrl } from "@/components/admin/api";
import MediaPicker from "@/components/admin/MediaPage/MediaPicker";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function ImageUploader({ value = "", onChange, imageLabel = "Image" }) {
  const inputRef = useRef(null);
  const [lastFile, setLastFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");

  const uploadFile = useCallback((file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be 10MB or smaller.");
      return;
    }

    setLastFile(file);
    setError("");
    setProgress(0);
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiUrl("/media/upload"));
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      setUploading(false);
      try {
        const response = JSON.parse(xhr.responseText || "{}");
        const imageUrl = response?.data?.[0]?.fileUrl;
        if (xhr.status >= 200 && xhr.status < 300 && imageUrl) {
          onChange(imageUrl);
          setProgress(100);
          return;
        }
        setError(response?.message || "Image upload failed. Please try again.");
      } catch {
        setError("Image upload failed. Please try again.");
      }
    };
    xhr.onerror = () => {
      setUploading(false);
      setError("Network error while uploading the image.");
    };
    xhr.send(formData);
  }, [onChange]);

  const chooseFile = (files) => uploadFile(files?.[0]);

  if (value) {
    return (
      <div className="relative overflow-hidden rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7]">
        <NextImage width={800} height={450} unoptimized src={value} alt={`${imageLabel} preview`} className="aspect-video w-full object-cover" />
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-white/95 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
          aria-label={`Remove ${imageLabel.toLowerCase()}`}
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => event.key === "Enter" && inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          chooseFile(event.dataTransfer.files);
        }}
        className={`cursor-pointer rounded-[6px] border border-dashed p-4 text-center transition-colors hover:border-[#0F5E63] hover:bg-[#EBF4F4]/40 ${
          dragging ? "border-[#0F5E63] bg-[#EBF4F4]/60" : "border-[#CFD5D2] bg-[#F7F8F7]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            chooseFile(event.target.files);
            event.target.value = "";
          }}
        />
        {uploading ? (
          <Loader2 className="mx-auto animate-spin text-[#0F5E63]" size={20} />
        ) : (
          <UploadCloud className="mx-auto text-[#0F5E63]" size={20} />
        )}
        <p className="mt-1.5 text-[12px] font-medium text-[#17211F]">
          Drop {imageLabel.toLowerCase()} or click to upload
        </p>
        <p className="mt-0.5 text-[11px] text-[#5C6865]">JPG, PNG, WebP · max 10MB</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 text-[12px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7]"
        >
          <FolderOpen size={13} /> Media library
        </button>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 text-[12px] font-medium text-[#5C6865] transition-colors hover:bg-[#F7F8F7] hover:text-[#17211F]"
        >
          <Link2 size={13} /> Paste URL
        </button>
      </div>

      {showUrlInput && (
        <div className="flex gap-1.5">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://..."
            className="h-8 flex-1 rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 text-[12px] text-[#17211F] outline-none focus:border-[#0F5E63]"
          />
          <button
            type="button"
            onClick={() => {
              if (urlDraft.trim()) {
                onChange(urlDraft.trim());
                setUrlDraft("");
                setShowUrlInput(false);
              }
            }}
            className="h-8 rounded-[6px] bg-[#0F5E63] px-3 text-[12px] font-medium text-white hover:bg-[#0B4A4E]"
          >
            Use
          </button>
        </div>
      )}

      {uploading && (
        <div className="h-1.5 overflow-hidden rounded-full bg-[#E4E7E5]">
          <div className="h-full bg-[#0F5E63] transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-2 text-[12px] text-[#B91C1C]">
          <span className="flex items-center gap-1.5"><AlertCircle size={13} />{error}</span>
          {lastFile && (
            <button type="button" onClick={() => uploadFile(lastFile)} className="inline-flex items-center gap-1 font-medium underline">
              <RotateCcw size={12} /> Retry
            </button>
          )}
        </div>
      )}
      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={`Choose ${imageLabel.toLowerCase()}`}
        onSelect={(media) => onChange(media.fileUrl)}
      />
    </div>
  );
}