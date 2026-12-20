"use client";

import NextImage from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  Check,
  Copy,
  ExternalLink,
  FileIcon,
  FileText,
  Image as ImageIcon,
  Music2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  Video,
} from "lucide-react";
import { apiRequest } from "@/components/admin/api";
import Pagination from "@/components/admin/Pagination";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  SkeletonBlock,
} from "@/components/admin/ui";

const TYPE_META = {
  image: { icon: ImageIcon, label: "Images" },
  video: { icon: Video, label: "Videos" },
  audio: { icon: Music2, label: "Audio" },
  document: { icon: FileText, label: "Documents" },
};

function getTypeMeta(mediaType) {
  return TYPE_META[mediaType] || { icon: FileIcon, label: "Other" };
}

function formatBytes(bytes) {
  if (typeof bytes !== "number") return bytes || "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export default function MainMediaPage() {
  const [mediasFile, setMediasFile] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchMedias = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "24" });
      if (search) params.set("search", search);
      const data = await apiRequest(`/media/me?${params.toString()}`);
      setMediasFile(data.data || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || "Unable to load media files.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchMedias, 0);
    return () => window.clearTimeout(timeout);
  }, [fetchMedias]);

  const stats = useMemo(() => {
    const counts = { image: 0, video: 0, audio: 0, document: 0 };
    mediasFile.forEach((item) => {
      if (counts[item.mediaType] !== undefined) counts[item.mediaType] += 1;
    });
    return Object.entries(counts).map(([type, count]) => ({
      type,
      count,
      ...getTypeMeta(type),
    }));
  }, [mediasFile]);

  const handleCopy = async (url, id) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      toast.success("File URL copied.");
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error("Unable to copy URL to clipboard.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/media/${deleteTarget._id}`, { method: "DELETE" });
      toast.success("File deleted.");
      setDeleteTarget(null);
      await fetchMedias();
    } catch (err) {
      toast.error(err.message || "Failed to delete file.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Media Library"
        description="Manage uploaded images, documents, audio, and video assets."
        meta={
          <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-white px-2 py-0.5 text-[12px] font-medium text-[#5C6865]">
            {pagination?.totalItems ?? mediasFile.length} files
          </span>
        }
        actions={
          <>
            <Button variant="secondary" onClick={fetchMedias} disabled={loading}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
            <Link
              href="/admin/media/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E]"
            >
              <UploadCloud size={15} />
              <span>Upload</span>
            </Link>
          </>
        }
        toolbar={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#76827F]"
              />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search files by name..."
                className="h-8 pl-8 text-[13px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#5C6865]">
              {stats.map((stat) => (
                <span key={stat.type} className="tabular-nums">
                  <strong className="font-medium text-[#17211F]">{stat.count}</strong>{" "}
                  {stat.label.toLowerCase()}
                </span>
              ))}
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        {loading && mediasFile.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white"
              >
                <SkeletonBlock className="h-28 w-full rounded-none" />
                <div className="space-y-1.5 p-2.5">
                  <SkeletonBlock className="h-3.5 w-3/4" />
                  <SkeletonBlock className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load media library"
            message={error}
            onRetry={fetchMedias}
            retrying={loading}
          />
        ) : mediasFile.length === 0 ? (
          <div className="rounded-[8px] border border-[#E4E7E5] bg-white">
            <EmptyState
              icon={ImageIcon}
              title={search ? "No matching files" : "No media uploaded yet"}
              description={
                search
                  ? `No files matched "${search}".`
                  : "Upload images or PDFs to reuse them across blog posts and pages."
              }
              action={
                search ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearchInput("");
                      setSearch("");
                    }}
                  >
                    Clear search
                  </Button>
                ) : (
                  <Link
                    href="/admin/media/new"
                    className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white hover:bg-[#0B4A4E]"
                  >
                    <UploadCloud size={15} />
                    <span>Upload files</span>
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {mediasFile.map((item) => {
                const name = item.originalName || item.fileName || "Untitled file";
                const typeMeta = getTypeMeta(item.mediaType);
                const TypeIcon = typeMeta.icon;

                return (
                  <article
                    key={item._id}
                    className="flex flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white transition-colors hover:border-[#CFD5D2]"
                  >
                    <div className="relative h-28 w-full overflow-hidden border-b border-[#E4E7E5] bg-[#F7F8F7]">
                      {item.mediaType === "image" && item.fileUrl ? (
                        <NextImage width={320} height={180} unoptimized
                          src={item.fileUrl}
                          alt={item.altText || name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#5C6865]">
                          <TypeIcon size={24} strokeWidth={1.75} />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-2.5">
                      <div>
                        <p
                          className="truncate text-[12px] font-medium text-[#17211F]"
                          title={name}
                        >
                          {name}
                        </p>
                        <p className="tabular-nums mt-0.5 text-[11px] text-[#5C6865]">
                          {formatBytes(item.fileSize)}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-[#E4E7E5] pt-2">
                        <a
                          href={item.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F]"
                          title="Open file"
                          aria-label={`Open ${name}`}
                        >
                          <ExternalLink size={13} />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.fileUrl, item._id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[#5C6865] transition-colors hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
                          title="Copy URL"
                          aria-label={`Copy URL for ${name}`}
                        >
                          {copiedId === item._id ? (
                            <Check size={13} className="text-[#156E3F]" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[#5C6865] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                          title="Delete file"
                          aria-label={`Delete ${name}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white">
              <Pagination
                page={pagination?.currentPage || page}
                totalPages={pagination?.totalPages || 1}
                total={pagination?.totalItems || 0}
                limit={pagination?.perPage || 24}
                itemLabel="files"
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete file?"
        description={`"${deleteTarget?.originalName || deleteTarget?.fileName || "This file"}" will be permanently removed.`}
        confirmLabel="Delete file"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}