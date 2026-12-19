"use client";

const VARIANT_CLASSES = {
  success: "border-[#BDE8CE] bg-[#ECFDF3] text-[#156E3F]",
  warning: "border-[#FDE29A] bg-[#FFFBEB] text-[#9A5209]",
  danger: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  info: "border-[#C5DCDD] bg-[#EBF4F4] text-[#0F5E63]",
  neutral: "border-[#E4E7E5] bg-[#F2F4F3] text-[#45524F]",
};

const DOT_CLASSES = {
  success: "bg-[#16A34A]",
  warning: "bg-[#D97706]",
  danger: "bg-[#DC2626]",
  info: "bg-[#0F5E63]",
  neutral: "bg-[#76827F]",
};

const STATUS_MAP = {
  published: "success",
  active: "success",
  approved: "success",
  delivered: "success",
  replied: "success",
  qualified: "success",
  won: "success",
  done: "success",
  indexed: "success",
  subscriber: "success",
  online: "success",
  connected: "success",
  greeting: "success",

  draft: "warning",
  pending: "warning",
  queued: "warning",
  delivery_delayed: "warning",
  contacted: "warning",
  unread: "warning",
  paused: "warning",
  unmatched: "warning",
  "in progress": "warning",
  "needs update": "warning",

  scheduled: "info",
  received: "info",
  read: "info",
  new: "info",
  proposal: "info",
  planned: "info",
  "local-rag": "info",

  failed: "danger",
  bounced: "danger",
  complained: "danger",
  spam: "danger",
  lost: "danger",
  closed: "danger",
  restricted: "danger",
  subscriber_blocked: "danger",
  noindex: "danger",
  offline: "danger",
  critical: "danger",

  archived: "neutral",
  inactive: "neutral",
  trash: "neutral",
};

export function resolveStatusVariant(status, explicitVariant) {
  if (explicitVariant && VARIANT_CLASSES[explicitVariant]) {
    return explicitVariant;
  }
  const key = String(status || "").trim().toLowerCase();
  return STATUS_MAP[key] || "neutral";
}

export default function StatusBadge({
  status,
  label,
  variant,
  dot = false,
  className = "",
}) {
  const tone = resolveStatusVariant(status, variant);
  const text = label ?? String(status || "Unknown").replace(/_/g, " ");

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium capitalize leading-4 whitespace-nowrap ${VARIANT_CLASSES[tone]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[tone]}`}
          aria-hidden="true"
        />
      )}
      <span>{text}</span>
    </span>
  );
}