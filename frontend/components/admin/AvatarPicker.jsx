"use client";

import { useState } from "react";
import { FolderOpen, ImagePlus, Link2, X } from "lucide-react";
import MediaPicker from "@/components/admin/MediaPage/MediaPicker";
import { Button, Input } from "@/components/admin/ui";

function fallbackInitials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "AV"
  );
}

export default function AvatarPicker({
  value = "",
  onChange,
  name = "",
  label = "Avatar",
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [failedSrc, setFailedSrc] = useState("");
  const failed = Boolean(value && failedSrc === value);

  return (
    <div>
      <p className="mb-1.5 text-[12px] font-medium text-[#17211F]">{label}</p>
      <div className="rounded-[8px] border border-[#E4E7E5] bg-[#F7F8F7] p-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative shrink-0 self-start">
            {value && !failed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value}
                alt={`${name || "Profile"} preview`}
                onError={() => setFailedSrc(value)}
                className="h-14 w-14 rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] object-cover"
              />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[13px] font-semibold text-[#0F5E63]">
                {fallbackInitials(name)}
              </span>
            )}
            <span className="absolute -bottom-1 -right-1 rounded-full border border-[#E4E7E5] bg-[#FFFFFF] p-1 text-[#0F5E63]">
              <ImagePlus className="h-3 w-3" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#76827F]" />
              <Input
                type="url"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder="Paste image URL or choose a photo"
                className="pl-9"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#5C6865]">
              Use a direct URL, upload a new image, or select one from Media Library.
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setPickerOpen(true)}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Choose image
          </Button>
          {value ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onChange("")}
            >
              <X className="h-3.5 w-3.5" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={`Choose ${label.toLowerCase()}`}
        onSelect={(media) => {
          onChange(media.fileUrl);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}