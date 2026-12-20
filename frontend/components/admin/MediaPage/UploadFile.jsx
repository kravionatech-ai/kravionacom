"use client";

import NextImage from "next/image";
import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { apiUrl } from "@/components/admin/api";
import { PageHeader, Panel } from "@/components/admin/ui";

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function FileRow({ item, onRemove }) {
  const isImage = item.file.type.startsWith("image/");

  return (
    <div className="flex items-center gap-3 rounded-[6px] border border-[#E4E7E5] bg-white p-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7]">
        {isImage && item.previewUrl ? (
          <NextImage width={96} height={96} unoptimized
            src={item.previewUrl}
            alt={item.file.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <FileText className="h-5 w-5 text-[#5C6865]" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[13px] font-medium text-[#17211F]">
            {item.file.name}
          </p>
          <span className="tabular-nums shrink-0 text-[12px] text-[#5C6865]">
            {formatBytes(item.file.size)}
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          {item.status === "error" ? (
            <span className="flex items-center gap-1 text-[12px] font-medium text-[#B91C1C]">
              <AlertCircle className="h-3.5 w-3.5" />
              {item.errorMessage || "Upload failed"}
            </span>
          ) : item.status === "done" ? (
            <span className="flex items-center gap-1 text-[12px] font-medium text-[#156E3F]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Uploaded
            </span>
          ) : (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2F4F3]">
              <div
                className="h-full rounded-full bg-[#0F5E63] transition-all duration-300"
                style={{ width: `${item.progress}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onRemove(item.id)}
        aria-label={`Remove ${item.file.name}`}
        className="shrink-0 rounded-[6px] p-1.5 text-[#5C6865] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function UploadFile({
  endpoint = apiUrl("/media/upload"),
  fieldName = "file",
  multiple = true,
  accept = "image/*,.pdf",
  onUploaded,
}) {
  const [items, setItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const uploadItem = useCallback(
    (item) => {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: "uploading" } : i)),
      );

      const formData = new FormData();
      formData.append(fieldName, item.file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", endpoint);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (e) => {
        if (!e.lengthComputable) return;
        const progress = Math.round((e.loaded / e.total) * 100);
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, progress } : i)),
        );
      };

      xhr.onload = () => {
        let result = {};
        try {
          result = JSON.parse(xhr.responseText);
        } catch {
          // non-JSON response
        }

        if (xhr.status >= 200 && xhr.status < 300 && result.success !== false) {
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, status: "done", progress: 100 } : i,
            ),
          );
          onUploaded?.(result.data || result);
        } else {
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? {
                    ...i,
                    status: "error",
                    errorMessage: result.message || `Failed (${xhr.status})`,
                  }
                : i,
            ),
          );
        }
      };

      xhr.onerror = () => {
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? { ...i, status: "error", errorMessage: "Network error" }
              : i,
          ),
        );
      };

      xhr.send(formData);
    },
    [endpoint, fieldName, onUploaded],
  );

  const addFiles = useCallback(
    (fileList) => {
      const incoming = Array.from(fileList).map((file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        progress: 0,
        status: "queued",
        errorMessage: "",
      }));
      setItems((prev) => [...prev, ...incoming]);
      incoming.forEach(uploadItem);
    },
    [uploadItem],
  );

  const handleRemove = (id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  const queuedCount = items.filter(
    (i) => i.status === "uploading" || i.status === "queued",
  ).length;
  const doneCount = items.filter((i) => i.status === "done").length;

  return (
    <>
      <PageHeader
        title="Upload Media"
        description="Upload PNG, JPG, WebP, or PDF files up to 10MB each."
        actions={
          <Link
            href="/admin/media"
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7]"
          >
            <ArrowLeft size={14} />
            <span>Back to library</span>
          </Link>
        }
      />

      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
        <Panel bodyClassName="p-5 space-y-5">
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
            className={`cursor-pointer rounded-[8px] border border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? "border-[#0F5E63] bg-[#EBF4F4]/50"
                : "border-[#CFD5D2] bg-[#F7F8F7] hover:border-[#0F5E63]"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              multiple={multiple}
              accept={accept}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />

            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#E4E7E5] bg-white text-[#0F5E63]">
              <UploadCloud className="h-5 w-5" />
            </div>

            <p className="text-[14px] font-medium text-[#17211F]">
              <span className="text-[#0F5E63]">Click to upload</span> or drag and drop
            </p>
            <p className="mt-1 text-[12px] text-[#5C6865]">
              PNG, JPG, WebP, or PDF — up to 10MB each
            </p>
          </div>

          {items.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between text-[12px] text-[#5C6865]">
                <span className="tabular-nums font-medium text-[#17211F]">
                  {items.length} file{items.length > 1 ? "s" : ""}
                </span>
                <span className="tabular-nums flex items-center gap-1.5">
                  {queuedCount > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin text-[#0F5E63]" />
                      {queuedCount} uploading
                    </span>
                  )}
                  {queuedCount > 0 && doneCount > 0 && <span>·</span>}
                  {doneCount > 0 && <span>{doneCount} completed</span>}
                </span>
              </div>

              <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                {items.map((item) => (
                  <FileRow key={item.id} item={item} onRemove={handleRemove} />
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}