"use client";

import { useCallback, useRef, useState } from "react";
import { AlertCircle, FolderOpen, Link2, Loader2, RotateCcw, UploadCloud, X } from "lucide-react";
import { apiUrl } from "@/components/api";
import MediaPicker from "@/components/MediaPage/MediaPicker";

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
      <div className="relative overflow-hidden rounded-xl border border-[#0f5960]/20 bg-[#f8fbfa]">
        <img src={value} alt={`${imageLabel} preview`} className="aspect-video w-full object-cover" />
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-2 rounded-full bg-[#b94b31] p-1.5 text-white shadow-sm transition hover:bg-[#963b25]"
          aria-label={`Remove ${imageLabel.toLowerCase()}`}
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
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
        className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors hover:border-[#0f5960] hover:bg-[#edf5f4]/70 ${
          dragging ? "border-[#0f5960] bg-[#dcebea]/70" : "border-[#0f5960]/25 bg-[#f8fbfa]"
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
          <Loader2 className="mx-auto animate-spin text-[#0f5960]" size={24} />
        ) : (
          <UploadCloud className="mx-auto text-[#0f5960]" size={24} />
        )}
        <p className="mt-2 text-xs font-semibold text-[#123f46]">
          Drop {imageLabel.toLowerCase()} or click to upload
        </p>
        <p className="mt-0.5 text-[11px] text-[#5d7679]">JPG, PNG, WebP · up to 10MB</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0f5960]/20 bg-white px-3 py-2 text-xs font-semibold text-[#0f5960] transition hover:bg-[#edf5f4]"
        >
          <FolderOpen size={14} /> Media Library
        </button>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0f5960]/20 bg-white px-3 py-2 text-xs font-semibold text-[#36575b] transition hover:bg-[#edf5f4]"
        >
          <Link2 size={14} /> Paste URL
        </button>
      </div>

      {showUrlInput && (
        <div className="flex gap-1.5">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://..."
            className="h-9 flex-1 rounded-lg border border-[#0f5960]/20 bg-white px-2.5 text-xs text-[#123f46] outline-none focus:border-[#0f5960]"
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
            className="rounded-lg bg-[#0f5960] px-3 text-xs font-semibold text-white hover:bg-[#0a454b]"
          >
            Use
          </button>
        </div>
      )}

      {uploading && (
        <div className="h-1.5 overflow-hidden rounded-full bg-[#dcebea]">
          <div className="h-full bg-[#0f5960] transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
          <span className="flex items-center gap-1.5"><AlertCircle size={14} />{error}</span>
          {lastFile && (
            <button type="button" onClick={() => uploadFile(lastFile)} className="inline-flex items-center gap-1 font-semibold hover:text-red-900">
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
