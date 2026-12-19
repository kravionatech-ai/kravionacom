"use client";

import { API_BASE_URL, apiRequest, formatDateTime } from "@/components/admin/api";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Building,
  Calendar,
  CheckCircle2,
  Clock,
  CloudDownload,
  Download,
  Eye,
  FileEdit,
  Filter,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Paperclip,
  PenSquare,
  Phone,
  RefreshCw,
  Reply,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  PageHeader,
  Panel,
  Select,
  StatusBadge,
} from "@/components/admin/ui";

const TABS = [
  { id: "all_emails", label: "All Emails", icon: Mail },
  { id: "sent", label: "Sent Emails", icon: Send },
  { id: "received", label: "Received Emails", icon: ArrowDownLeft },
  { id: "failed", label: "Failed Emails", icon: AlertCircle },
  { id: "drafts", label: "Draft Emails", icon: FileEdit },
  { id: "inbox", label: "Threads / Inbox", icon: Inbox },
];

const EMAIL_STATUSES = [
  { id: "all", label: "All Statuses" },
  { id: "received", label: "Received" },
  { id: "queued", label: "Queued" },
  { id: "sent", label: "Sent" },
  { id: "delivered", label: "Delivered" },
  { id: "delivery_delayed", label: "Delivery Delayed" },
  { id: "failed", label: "Failed" },
  { id: "bounced", label: "Bounced" },
  { id: "complained", label: "Complained" },
  { id: "draft", label: "Draft" },
];

const CONVERSATION_STATUSES = [
  { id: "all", label: "All Threads" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
  { id: "replied", label: "Replied" },
  { id: "archived", label: "Archived" },
];

const SOURCES = [
  { id: "all", label: "All Sources" },
  { id: "contact_form", label: "Contact Form" },
  { id: "service_lead", label: "Service Lead" },
  { id: "direct_inbound", label: "Direct Inbound" },
  { id: "resend_inbound", label: "Resend Inbound" },
  { id: "admin_composer", label: "Admin Composer" },
  { id: "admin_reply", label: "Admin Reply" },
  { id: "admin_draft", label: "Draft" },
  { id: "contact_notification", label: "Contact Notification" },
  { id: "customer_ack", label: "Customer Ack" },
  { id: "lead_notification", label: "Lead Notification" },
  { id: "test_send", label: "Test Send" },
  { id: "resend_sync", label: "Resend Sync" },
];

const STATUS_STYLES = {
  unread: "border-orange-200 bg-orange-50 text-orange-700",
  read: "border-blue-200 bg-blue-50 text-blue-700",
  replied: "border-emerald-200 bg-emerald-50 text-emerald-700",
  archived: "border-slate-200 bg-slate-100 text-slate-600",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-700",
  sent: "border-sky-200 bg-sky-50 text-sky-700",
  queued: "border-amber-200 bg-amber-50 text-amber-700",
  delivery_delayed: "border-amber-300 bg-amber-50 text-amber-800",
  failed: "border-rose-200 bg-rose-50 text-rose-700",
  bounced: "border-red-200 bg-red-50 text-red-700",
  complained: "border-red-300 bg-red-100 text-red-800",
  received: "border-teal-200 bg-teal-50 text-teal-700",
  draft: "border-slate-300 bg-slate-100 text-slate-700",
};

const formatBytes = (bytes = 0) => {
  const num = Number(bytes || 0);
  if (!num) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
  return `${(num / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
};

const buildSandboxedEmailDoc = (html = "") => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body {
    margin: 0;
    padding: 16px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 14px;
    line-height: 1.6;
    color: #1e293b;
    background: #ffffff;
    word-break: break-word;
  }
  img { max-width: 100%; height: auto; }
  a { color: #0f766e; }
  table { max-width: 100%; }
</style>
</head>
<body>${html}</body>
</html>`;

function StatusPill({ status }) {
  const key = (status || "unread").toLowerCase();
  const label = key.replace(/_/g, " ");
  const dotColor =
    key === "unread"
      ? "bg-orange-500"
      : key === "replied" || key === "delivered"
      ? "bg-emerald-500"
      : key === "failed" || key === "bounced" || key === "complained"
      ? "bg-rose-500"
      : key === "delivery_delayed" || key === "queued"
      ? "bg-amber-500"
      : key === "draft"
      ? "bg-slate-500"
      : "bg-sky-500";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
        STATUS_STYLES[key] || STATUS_STYLES.unread
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {label}
    </span>
  );
}

function DirectionBadge({ direction }) {
  const isInbound = direction === "inbound";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
        isInbound
          ? "bg-teal-50 text-teal-700 border border-teal-200"
          : "bg-slate-100 text-slate-700 border border-slate-200"
      }`}
    >
      {isInbound ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
      {isInbound ? "Received" : "Outgoing"}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, highlight = false, alert = false }) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm transition ${
        alert && Number(value) > 0
          ? "border-rose-200 bg-rose-50/50"
          : highlight && Number(value) > 0
          ? "border-orange-200 bg-orange-50/40"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p
            className={`mt-1.5 text-2xl font-black ${
              alert && Number(value) > 0
                ? "text-rose-700"
                : highlight && Number(value) > 0
                ? "text-orange-700"
                : "text-slate-900"
            }`}
          >
            {value}
          </p>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            alert && Number(value) > 0
              ? "bg-rose-100 text-rose-700"
              : highlight && Number(value) > 0
              ? "bg-orange-100 text-orange-700"
              : "bg-[#0F5E63]/10 text-[#0F5E63]"
          }`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

/**
 * Modal to view full details of an individual EmailMessage (body, CC/BCC, attachments, delivery timeline)
 */
function EmailDetailModal({
  emailId,
  onClose,
  onOpenConversation,
  onEditDraft,
  onRetry,
  onDelete,
}) {
  const [email, setEmail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("html");
  const [retrying, setRetrying] = useState(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const loadEmail = useCallback(async () => {
    if (!emailId) return;
    setLoading(true);
    try {
      const res = await apiRequest(`/emails/messages/${emailId}`);
      setEmail(res.data);
      const hasHtml = Boolean(String(res.data?.bodyHtml || "").trim());
      setViewMode(hasHtml ? "html" : "text");
    } catch (err) {
      if (err?.status !== 401) {
        toast.error(err.message || "Could not load email");
      }
      onCloseRef.current?.();
    } finally {
      setLoading(false);
    }
  }, [emailId]);

  useEffect(() => {
    const timer = setTimeout(loadEmail, 0);
    return () => clearTimeout(timer);
  }, [loadEmail]);

  const handleDownloadAttachment = async (att) => {
    try {
      const attKey = att.resendAttachmentId || att.filename;
      const res = await apiRequest(
        `/emails/messages/${email._id}/attachments/${encodeURIComponent(attKey)}`
      );
      if (res.data?.downloadUrl) {
        window.open(res.data.downloadUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      toast.error(err.message || "Could not retrieve attachment link.");
    }
  };

  const handleLocalRetry = async () => {
    setRetrying(true);
    try {
      await onRetry(email);
      await loadEmail();
    } finally {
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 shadow-2xl">
          <Loader2 size={32} className="animate-spin text-[#0F5E63]" />
          <p className="text-sm font-semibold text-slate-700">Loading email details...</p>
        </div>
      </div>
    );
  }

  if (!email) return null;

  const isFailed = ["failed", "bounced", "complained", "delivery_delayed"].includes(email.status);
  const isDraft = email.status === "draft";
  const toList = email.to?.length ? email.to : email.recipient?.email ? [email.recipient.email] : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0F5E63]">
                {email.messageId}
              </span>
              <DirectionBadge direction={email.direction} />
              <StatusPill status={email.status} />
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                {email.source?.replace(/_/g, " ")}
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-slate-950 break-words">
              {email.subject || "(No Subject)"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Envelope & Metadata */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs sm:grid-cols-2">
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-400">From:</span>
              <p className="mt-0.5 font-semibold text-slate-900">
                {email.sender?.name ? `${email.sender.name} <${email.sender.email}>` : email.sender?.email || "-"}
              </p>
            </div>
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-400">To:</span>
              <p className="mt-0.5 font-semibold text-slate-900 break-all">
                {toList.join(", ") || "-"}
              </p>
            </div>
            {email.cc?.length > 0 && (
              <div>
                <span className="font-bold uppercase tracking-wider text-slate-400">CC:</span>
                <p className="mt-0.5 text-slate-700 break-all">{email.cc.join(", ")}</p>
              </div>
            )}
            {email.bcc?.length > 0 && (
              <div>
                <span className="font-bold uppercase tracking-wider text-slate-400">BCC:</span>
                <p className="mt-0.5 text-slate-700 break-all">{email.bcc.join(", ")}</p>
              </div>
            )}
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-400">Resend Email ID:</span>
              <p className="mt-0.5 font-mono text-slate-700 break-all">
                {email.resendEmailId || "Not assigned"}
              </p>
            </div>
            <div>
              <span className="font-bold uppercase tracking-wider text-slate-400">Timestamps:</span>
              <p className="mt-0.5 text-slate-700">
                Created: {formatDateTime(email.createdAt)}
                {email.sentAt ? ` · Sent: ${formatDateTime(email.sentAt)}` : ""}
                {email.deliveredAt ? ` · Delivered: ${formatDateTime(email.deliveredAt)}` : ""}
                {email.receivedAt ? ` · Received: ${formatDateTime(email.receivedAt)}` : ""}
                {email.failedAt ? ` · Failed: ${formatDateTime(email.failedAt)}` : ""}
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {email.errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Delivery Error / Notice</p>
                <p className="mt-0.5">{email.errorMessage}</p>
                {email.retryCount > 0 && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    Retry attempts: {email.retryCount}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Attachments */}
          {Array.isArray(email.attachments) && email.attachments.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Paperclip size={14} />
                Attachments ({email.attachments.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {email.attachments.map((att, idx) => (
                  <button
                    key={`${att.filename}-${idx}`}
                    type="button"
                    onClick={() => handleDownloadAttachment(att)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0F5E63]/40 hover:bg-[#0F5E63]/5"
                  >
                    <Download size={13} className="text-[#0F5E63]" />
                    <span>{att.filename}</span>
                    <span className="text-[11px] text-slate-400">
                      ({formatBytes(att.size)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Email Content Viewer */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Message Content
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 text-[11px] font-bold">
                {email.bodyHtml && (
                  <button
                    type="button"
                    onClick={() => setViewMode("html")}
                    className={`rounded-md px-2.5 py-1 transition ${
                      viewMode === "html"
                        ? "bg-white text-[#0F5E63] shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    HTML View
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewMode("text")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    viewMode === "text"
                      ? "bg-white text-[#0F5E63] shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  Plain Text
                </button>
              </div>
            </div>

            {viewMode === "html" && email.bodyHtml ? (
              <iframe
                title={`Email preview ${email.messageId}`}
                sandbox=""
                srcDoc={buildSandboxedEmailDoc(email.bodyHtml)}
                className="h-80 w-full border-0 bg-white"
              />
            ) : (
              <div className="max-h-80 overflow-y-auto whitespace-pre-wrap p-4 text-sm leading-relaxed text-slate-800">
                {email.bodyText || "(No plain text body)"}
              </div>
            )}
          </div>

          {/* Delivery Events Timeline */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Clock size={14} />
              Delivery & Webhook Activity ({email.deliveryEvents?.length || 0})
            </p>
            {email.deliveryEvents?.length ? (
              <div className="space-y-2">
                {email.deliveryEvents.map((ev, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <StatusPill status={ev.event} />
                      {ev.data?.reason && (
                        <span className="text-slate-600">{ev.data.reason}</span>
                      )}
                      {ev.data?.id && (
                        <code className="font-mono text-[11px] text-slate-400">
                          {ev.data.id}
                        </code>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No webhook delivery events recorded yet for this email.
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(email);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 size={14} />
              Delete
            </button>

            {email.conversationId && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenConversation(email.conversationId);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <MessageSquare size={14} />
                Open Thread
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isDraft && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditDraft(email);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F5E63] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0B4A4E]"
              >
                <FileEdit size={14} />
                Edit / Send Draft
              </button>
            )}

            {isFailed && (
              <button
                type="button"
                disabled={retrying}
                onClick={handleLocalRetry}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F5E63] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0B4A4E] disabled:opacity-60"
              >
                {retrying ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <RotateCcw size={14} />
                )}
                Resend Email
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal to inspect Resend configuration, domains, inbound capability, and webhook setup
 */
function ResendDiagnosticsModal({ onClose, onSync }) {
  const [configData, setConfigData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [webhookFormOpen, setWebhookFormOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [signingSecret, setSigningSecret] = useState("");
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/emails/config");
      setConfigData(res.data);
    } catch (err) {
      if (err?.status !== 401) {
        toast.error(err.message || "Could not load Resend config");
      }
      onCloseRef.current?.();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadConfig, 0);
    return () => clearTimeout(timer);
  }, [loadConfig]);

  const webhookEndpoint = `${API_BASE_URL}/emails/webhook`;

  const openWebhookForm = () => {
    setWebhookUrl(
      webhookEndpoint.startsWith("https://")
        ? webhookEndpoint
        : "https://api.kraviona.com/api/v1/emails/webhook"
    );
    setWebhookFormOpen(true);
  };

  const handleRegisterWebhook = async (e) => {
    e.preventDefault();
    const endpoint = webhookUrl.trim();
    if (!endpoint) return;

    setRegistering(true);
    try {
      const res = await apiRequest("/emails/webhook/register", {
        method: "POST",
        body: JSON.stringify({ endpoint }),
      });
      if (res.data?.signing_secret) {
        setSigningSecret(res.data.signing_secret);
      }
      toast.success(res.message || "Webhook registered");
      setWebhookFormOpen(false);
      await loadConfig();
    } catch (err) {
      toast.error(err.message || "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F5E63] text-white">
              <Settings2 size={16} />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Resend API & Inbound Configuration
              </h2>
              <p className="text-xs text-slate-500">
                Live diagnostics from backend environment & Resend API
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-slate-500">
              <Loader2 size={24} className="mr-2 animate-spin" />
              Checking Resend domains & webhooks...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-bold uppercase text-slate-400">Resend API Key</p>
                  <p className="mt-1 flex items-center gap-1.5 font-bold text-slate-900">
                    {configData?.isResendReady ? (
                      <>
                        <CheckCircle2 size={14} className="text-emerald-600" />
                        Configured (server-side)
                      </>
                    ) : (
                      <>
                        <AlertCircle size={14} className="text-rose-600" />
                        Missing RESEND_API_KEY
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-bold uppercase text-slate-400">Webhook Signature Secret</p>
                  <p className="mt-1 flex items-center gap-1.5 font-bold text-slate-900">
                    {configData?.isWebhookSecretConfigured ? (
                      <>
                        <ShieldCheck size={14} className="text-emerald-600" />
                        Configured (Svix verified)
                      </>
                    ) : (
                      <>
                        <AlertCircle size={14} className="text-amber-600" />
                        Missing RESEND_WEBHOOK_SECRET
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-bold uppercase text-slate-400">Sender Identity</p>
                  <p className="mt-1 font-semibold text-slate-800 break-all">
                    {configData?.senderIdentity}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-bold uppercase text-slate-400">Inbound Domain</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {configData?.inboundDomain}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold uppercase text-slate-400">Webhook Endpoint URL</p>
                <p className="mt-1 font-mono text-slate-800 break-all">{webhookEndpoint}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Subscribe in Resend Dashboard to: email.sent, email.delivered,
                  email.delivery_delayed, email.bounced, email.complained, email.failed,
                  email.received.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="mb-2 font-bold uppercase text-slate-400">
                  Resend Domains ({configData?.domains?.length || 0})
                </p>
                {configData?.domains?.length ? (
                  <div className="space-y-1.5">
                    {configData.domains.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <span className="font-semibold text-slate-800">{d.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500">
                            Receiving: {d.capabilities?.receiving || "check dashboard"}
                          </span>
                          <StatusPill status={d.status || "unknown"} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400">
                    No domains returned (verify API key permissions or domain DNS in Resend).
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="mb-2 font-bold uppercase text-slate-400">
                  Configured Resend Webhooks ({configData?.webhooks?.length || 0})
                </p>
                {configData?.webhooks?.length ? (
                  <div className="space-y-1.5">
                    {configData.webhooks.map((w) => (
                      <div
                        key={w.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-slate-800 break-all">{w.endpoint}</span>
                          <StatusPill status={w.status || "enabled"} />
                        </div>
                        {w.events?.length > 0 && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Events: {w.events.join(", ")}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400">No webhooks listed for this account.</p>
                )}
              </div>

              {configData?.warnings?.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-800">
                  <p className="font-bold">Diagnostic Notes</p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {configData.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {signingSecret ? (
                <div className="rounded-[6px] border border-[#BBF7D0] bg-[#ECFDF3] p-3 text-[12px] text-[#156E3F]">
                  <p className="font-semibold">
                    Copy this signing secret to backend RESEND_WEBHOOK_SECRET (shown once):
                  </p>
                  <pre className="mt-1.5 overflow-x-auto rounded-[4px] border border-[#BBF7D0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[11px] text-[#17211F] select-all">
                    {signingSecret}
                  </pre>
                </div>
              ) : null}

              {webhookFormOpen ? (
                <form
                  onSubmit={handleRegisterWebhook}
                  className="space-y-2.5 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3"
                >
                  <Field label="Public HTTPS webhook URL" required>
                    <Input
                      type="url"
                      required
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      placeholder="https://api.kraviona.com/api/v1/emails/webhook"
                    />
                  </Field>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setWebhookFormOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={registering}
                    >
                      {registering ? "Registering..." : "Confirm registration"}
                    </Button>
                  </div>
                </form>
              ) : null}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncing || loading}
              onClick={async () => {
                setSyncing(true);
                try {
                  await onSync();
                } finally {
                  setSyncing(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F5E63] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0B4A4E] disabled:opacity-50"
            >
              {syncing ? <Loader2 size={14} className="animate-spin" /> : <CloudDownload size={14} />}
              Sync Emails from Resend API
            </button>

            <button
              type="button"
              disabled={registering || loading}
              onClick={openWebhookForm}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              {registering ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
              Register Webhook
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal to view complete conversation thread and reply directly to customer
 */
function ConversationDetailModal({
  conversationId,
  senderIdentity,
  onClose,
  onConversationUpdated,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [replyCc, setReplyCc] = useState("");
  const [replyBcc, setReplyBcc] = useState("");
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const onCloseRef = useRef(onClose);
  const onConversationUpdatedRef = useRef(onConversationUpdated);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    onConversationUpdatedRef.current = onConversationUpdated;
  }, [onConversationUpdated]);

  const loadThread = useCallback(async ({ notifyParent = false } = {}) => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const res = await apiRequest(`/emails/conversations/${conversationId}?markRead=true`);
      setData(res.data);
      if (notifyParent && onConversationUpdatedRef.current) {
        onConversationUpdatedRef.current();
      }
    } catch (err) {
      if (err?.status !== 401) {
        toast.error(err.message || "Could not load conversation");
      }
      onCloseRef.current?.();
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    const timer = setTimeout(() => loadThread({ notifyParent: true }), 0);
    return () => clearTimeout(timer);
  }, [loadThread]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setSendingReply(true);
    try {
      await apiRequest(`/emails/conversations/${conversationId}/reply`, {
        method: "POST",
        body: JSON.stringify({
          replyText: replyText.trim(),
          cc: replyCc.trim() || undefined,
          bcc: replyBcc.trim() || undefined,
        }),
      });

      toast.success("Reply sent via Resend");

      setReplyText("");
      setReplyCc("");
      setReplyBcc("");
      setPreviewMode(false);
      await loadThread({ notifyParent: true });
    } catch (err) {
      toast.error(err.message || "Failed to send reply");
      await loadThread({ notifyParent: false });
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!data?.conversation) return;
    const nextArchived = !data.conversation.isArchived;

    try {
      await apiRequest(`/emails/conversations/${conversationId}`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived: nextArchived }),
      });
      await loadThread({ notifyParent: true });
    } catch (err) {
      toast.error(err.message || "Archive update failed");
    }
  };

  const handleToggleReadStatus = async () => {
    if (!data?.conversation) return;
    const nextStatus = data.conversation.status === "unread" ? "read" : "unread";

    try {
      await apiRequest(`/emails/conversations/${conversationId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadThread({ notifyParent: true });
    } catch (err) {
      toast.error(err.message || "Status update failed");
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 shadow-2xl">
          <Loader2 size={32} className="animate-spin text-[#0F5E63]" />
          <p className="text-sm font-semibold text-slate-700">Loading conversation thread...</p>
        </div>
      </div>
    );
  }

  const { conversation, messages = [] } = data || {};
  const customer = conversation?.customer || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="min-w-0 pr-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0F5E63]">
                {conversation?.conversationId}
              </span>
              <StatusPill status={conversation?.status} />
              {conversation?.isArchived && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  Archived
                </span>
              )}
            </div>
            <h2 className="mt-1 truncate text-lg font-bold text-slate-950">
              {conversation?.subject || "No Subject"}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleReadStatus}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Mark {conversation?.status === "unread" ? "Read" : "Unread"}
            </button>
            <button
              type="button"
              onClick={handleToggleArchive}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {conversation?.isArchived ? "Unarchive" : "Archive"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Customer Information Bar */}
        <div className="grid grid-cols-1 border-b border-slate-100 bg-[#0F5E63]/[0.03] px-6 py-3 text-xs sm:grid-cols-4 sm:gap-4">
          <div className="flex items-center gap-2 py-1">
            <User size={14} className="text-[#0F5E63]" />
            <span className="font-semibold text-slate-800">{customer.name || "-"}</span>
          </div>
          <div className="flex items-center gap-2 py-1">
            <Mail size={14} className="text-[#0F5E63]" />
            <a
              href={`mailto:${customer.email}`}
              className="truncate font-semibold text-[#0f766e] hover:underline"
            >
              {customer.email || "-"}
            </a>
          </div>
          <div className="flex items-center gap-2 py-1">
            <Phone size={14} className="text-[#0F5E63]" />
            <span className="text-slate-700">{customer.phone || "No phone"}</span>
          </div>
          <div className="flex items-center gap-2 py-1">
            <Building size={14} className="text-[#0F5E63]" />
            <span className="text-slate-700">{customer.company || "Direct inquiry"}</span>
          </div>
        </div>

        {/* Message Thread History */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Conversation Thread ({messages.length} message{messages.length === 1 ? "" : "s"})
            </p>
            <span className="text-xs text-slate-400">
              Source: {conversation?.source?.replace(/_/g, " ")}
            </span>
          </div>

          {messages.map((msg, index) => {
            const isInbound = msg.direction === "inbound";
            return (
              <div
                key={msg._id || index}
                className={`rounded-2xl border p-5 transition ${
                  isInbound
                    ? "border-teal-100 bg-teal-50/30"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        isInbound
                          ? "bg-teal-600 text-white"
                          : "bg-[#0F5E63] text-white"
                      }`}
                    >
                      {isInbound ? "IN" : "OUT"}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {isInbound ? msg.sender?.name || "Customer" : msg.sender?.name || "Kraviona Support"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {isInbound
                          ? `${msg.sender?.email} → ${msg.recipient?.email}`
                          : `From ${msg.sender?.email} → ${msg.to?.length ? msg.to.join(", ") : msg.recipient?.email}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-right">
                    <StatusPill status={msg.status} />
                    <span className="text-xs text-slate-400">
                      {formatDateTime(msg.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="mt-3.5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {msg.bodyText || "(No message body)"}
                </div>

                {msg.errorMessage && (
                  <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                    Error: {msg.errorMessage}
                  </p>
                )}

                {msg.attachments?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {msg.attachments.map((att, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600"
                      >
                        <Paperclip size={11} />
                        {att.filename} ({formatBytes(att.size)})
                      </span>
                    ))}
                  </div>
                )}

                {(msg.resendEmailId || msg.deliveredAt) && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100/80 pt-2 text-[11px] text-slate-400">
                    {msg.resendEmailId && (
                      <span>
                        Resend ID: <code className="font-mono">{msg.resendEmailId}</code>
                      </span>
                    )}
                    {msg.deliveredAt && (
                      <span>Delivered: {formatDateTime(msg.deliveredAt)}</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Reply Section */}
        <div className="border-t border-slate-200 bg-slate-50/80 p-5">
          <form onSubmit={handleSendReply} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="replyText" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <Reply size={14} className="text-[#0F5E63]" />
                Reply to {customer.name || customer.email}
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCcBcc(!showCcBcc)}
                  className="text-xs font-semibold text-slate-600 hover:text-[#0F5E63]"
                >
                  {showCcBcc ? "Hide CC/BCC" : "+ CC / BCC"}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(!previewMode)}
                  className="text-xs font-semibold text-[#0f766e] hover:underline"
                >
                  {previewMode ? "Hide Preview" : "Preview Branded Email"}
                </button>
              </div>
            </div>

            {showCcBcc && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={replyCc}
                  onChange={(e) => setReplyCc(e.target.value)}
                  placeholder="CC (comma-separated emails)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0F5E63]"
                />
                <input
                  type="text"
                  value={replyBcc}
                  onChange={(e) => setReplyBcc(e.target.value)}
                  placeholder="BCC (comma-separated emails)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0F5E63]"
                />
              </div>
            )}

            {previewMode ? (
              <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
                <p className="font-bold text-slate-800">
                  Preview of email sent from {senderIdentity || "Kraviona Support"}:
                </p>
                <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50 p-3 leading-relaxed">
                  <p className="font-medium text-slate-900">Hello {customer.name || "there"},</p>
                  <p className="mt-2 whitespace-pre-line text-slate-800">{replyText || "(Type your reply below to preview)"}</p>
                  <p className="mt-4 text-slate-500 font-semibold">Warm regards,<br />Kraviona Support Team</p>
                </div>
              </div>
            ) : (
              <textarea
                id="replyText"
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your response to the customer. This will be sent via Resend..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:ring-2 focus:ring-[#0F5E63]/15"
                required
              />
            )}

            <div className="flex items-center justify-between pt-1">
              <p className="text-[11px] text-slate-400">
                Sent from <strong className="text-slate-600">{senderIdentity || "support@kraviona.com"}</strong> via Resend.
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={sendingReply || !replyText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F5E63] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#0B4A4E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sendingReply ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Send Reply
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal to compose a new email or edit & send a draft (with To, CC, BCC, Draft Save)
 */
function ComposeEmailModal({ initialDraft = null, senderIdentity, onClose, onEmailSent }) {
  const [to, setTo] = useState(() =>
    initialDraft
      ? initialDraft.to?.length
        ? initialDraft.to.join(", ")
        : initialDraft.recipient?.email || ""
      : ""
  );
  const [recipientName, setRecipientName] = useState(initialDraft?.recipient?.name || "");
  const [cc, setCc] = useState(initialDraft?.cc?.join(", ") || "");
  const [bcc, setBcc] = useState(initialDraft?.bcc?.join(", ") || "");
  const [subject, setSubject] = useState(
    initialDraft?.subject && initialDraft.subject !== "(Untitled Draft)"
      ? initialDraft.subject
      : ""
  );
  const [bodyText, setBodyText] = useState(initialDraft?.bodyText || "");
  const [sending, setSending] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [preview, setPreview] = useState(false);

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      const endpoint = initialDraft?._id
        ? `/emails/drafts/${initialDraft._id}`
        : "/emails/drafts";
      const method = initialDraft?._id ? "PATCH" : "POST";

      await apiRequest(endpoint, {
        method,
        body: JSON.stringify({
          to: to.trim(),
          cc: cc.trim(),
          bcc: bcc.trim(),
          recipientName: recipientName.trim(),
          subject: subject.trim(),
          bodyText: bodyText.trim(),
        }),
      });

      toast.success("Draft saved");

      if (onEmailSent) onEmailSent();
      onClose();
    } catch (err) {
      toast.error(err.message || "Could not save draft");
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!to.trim() || !subject.trim() || !bodyText.trim()) return;

    setSending(true);
    try {
      await apiRequest("/emails/compose", {
        method: "POST",
        body: JSON.stringify({
          draftId: initialDraft?._id || undefined,
          to: to.trim(),
          cc: cc.trim(),
          bcc: bcc.trim(),
          recipientName: recipientName.trim(),
          subject: subject.trim(),
          bodyText: bodyText.trim(),
        }),
      });

      toast.success(`Email submitted to ${to.trim()}`);

      if (onEmailSent) onEmailSent();
      onClose();
    } catch (err) {
      toast.error(err.message || "Recorded in Failed Emails for retry");
      if (onEmailSent) onEmailSent();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F5E63] text-white">
              <PenSquare size={16} />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-950">
                {initialDraft ? "Edit Draft Email" : "Compose Email"}
              </h2>
              <p className="text-xs text-slate-500">
                From {senderIdentity || "support@kraviona.com"} via Resend
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="compose-to" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                To (Recipient Emails) *
              </label>
              <input
                id="compose-to"
                type="text"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="client@example.com, team@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:bg-white focus:ring-2 focus:ring-[#0F5E63]/15"
                required
              />
            </div>

            <div>
              <label htmlFor="compose-name" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Recipient Name
              </label>
              <input
                id="compose-name"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Amar Kumar"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:bg-white focus:ring-2 focus:ring-[#0F5E63]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="compose-cc" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                CC
              </label>
              <input
                id="compose-cc"
                type="text"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="cc1@example.com, cc2@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:bg-white focus:ring-2 focus:ring-[#0F5E63]/15"
              />
            </div>

            <div>
              <label htmlFor="compose-bcc" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                BCC
              </label>
              <input
                id="compose-bcc"
                type="text"
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
                placeholder="bcc@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:bg-white focus:ring-2 focus:ring-[#0F5E63]/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="compose-subject" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Subject *
            </label>
            <input
              id="compose-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Next.js Website Architecture & Scope"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:bg-white focus:ring-2 focus:ring-[#0F5E63]/15"
              required
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="compose-message" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Message Body *
              </label>
              <button
                type="button"
                onClick={() => setPreview(!preview)}
                className="text-xs font-semibold text-[#0f766e] hover:underline"
              >
                {preview ? "Edit Body" : "Preview Email"}
              </button>
            </div>

            {preview ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
                <p className="font-semibold text-slate-900">
                  Subject: {subject || "(Untitled)"}
                </p>
                <div className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-700">
                  {bodyText || "(No content yet)"}
                </div>
              </div>
            ) : (
              <textarea
                id="compose-message"
                rows={6}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Write your email content..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0F5E63] focus:bg-white focus:ring-2 focus:ring-[#0F5E63]/15"
                required
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={savingDraft || sending}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              {savingDraft ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              Save as Draft
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending || !to.trim() || !subject.trim() || !bodyText.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F5E63] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#0B4A4E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    Send Email
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function TestSendModal({ open, onClose, onSent }) {
  const [targetEmail, setTargetEmail] = useState("");
  const [sending, setSending] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetEmail.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest("/emails/test-send", {
        method: "POST",
        body: JSON.stringify({ to: targetEmail.trim() }),
      });
      toast.success(res.message || `Test email sent to ${targetEmail.trim()}`);
      setTargetEmail("");
      onClose();
      if (onSent) onSent();
    } catch (err) {
      toast.error(err.message || "Test send failed");
      if (onSent) onSent();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-send-title"
    >
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Resend Delivery Check
            </p>
            <h2
              id="test-send-title"
              className="mt-0.5 text-[15px] font-semibold text-[#17211F]"
            >
              Send test email
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <Field
            label="Recipient email"
            hint="Verifies delivery and database logging"
            required
          >
            <Input
              autoFocus
              required
              type="email"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Field>

          <div className="flex justify-end gap-2 border-t border-[#E4E7E5] pt-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={sending}>
              {sending ? "Sending..." : "Send test"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MainMessagesPage() {
  const [activeTab, setActiveTab] = useState("all_emails");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [conversations, setConversations] = useState([]);
  const [emails, setEmails] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [selectedEmailId, setSelectedEmailId] = useState(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [isTestSendOpen, setIsTestSendOpen] = useState(false);
  const [retryingId, setRetryingId] = useState("");
  const [syncing, setSyncing] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get("tab");
      const selectedParam = sp.get("selected");
      if (tabParam && TABS.some((t) => t.id === tabParam)) {
        setActiveTab(tabParam);
      }
      if (selectedParam) {
        setSelectedEmailId(selectedParam);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await apiRequest("/emails/stats");
      setStats(res.data);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (sourceFilter !== "all") params.set("source", sourceFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      if (activeTab === "inbox") {
        const res = await apiRequest(
          `/emails/conversations?${params.toString()}`
        );
        setConversations(res.data || []);
        setPagination(res.pagination || null);
      } else {
        const tabParam =
          activeTab === "all_emails"
            ? "all"
            : activeTab === "sent"
            ? "sent"
            : activeTab === "received"
            ? "received"
            : activeTab === "failed"
            ? "failed"
            : "drafts";

        params.set("tab", tabParam);
        const res = await apiRequest(`/emails/messages?${params.toString()}`);
        setEmails(res.data || []);
        setPagination(res.pagination || null);
      }
    } catch (err) {
      setError(err.message || "Failed to load emails.");
      setConversations([]);
      setEmails([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, search, sourceFilter, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    const timer = window.setTimeout(fetchStats, 0);
    return () => window.clearTimeout(timer);
  }, [fetchStats]);

  useEffect(() => {
    const timer = window.setTimeout(fetchData, search.trim() ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchData, search]);

  const handleCloseEmail = useCallback(() => setSelectedEmailId(null), []);
  const handleCloseConversation = useCallback(
    () => setSelectedConversationId(null),
    []
  );
  const handleCloseCompose = useCallback(() => {
    setIsComposeOpen(false);
    setEditingDraft(null);
  }, []);
  const handleCloseDiagnostics = useCallback(
    () => setIsDiagnosticsOpen(false),
    []
  );
  const handleRefreshAll = useCallback(() => {
    fetchData();
    fetchStats();
  }, [fetchData, fetchStats]);

  const handleRetryFailed = useCallback(
    async (message) => {
      setRetryingId(message._id);
      try {
        await apiRequest(`/emails/messages/${message._id}/retry`, {
          method: "POST",
        });
        toast.success("Email re-submitted to Resend");
        fetchData();
        fetchStats();
      } catch (err) {
        toast.error(err.message || "Resend failed");
        fetchData();
        fetchStats();
      } finally {
        setRetryingId("");
      }
    },
    [fetchData, fetchStats]
  );

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      if (deleteConfirm.kind === "conversation") {
        await apiRequest(
          `/emails/conversations/${deleteConfirm.item.conversationId}`,
          { method: "DELETE" }
        );
        toast.success("Conversation deleted");
      } else {
        await apiRequest(`/emails/messages/${deleteConfirm.item._id}`, {
          method: "DELETE",
        });
        toast.success("Email deleted");
      }
      setDeleteConfirm(null);
      fetchData();
      fetchStats();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const handleSyncResend = async () => {
    setSyncing(true);
    try {
      const res = await apiRequest("/emails/sync", { method: "POST" });
      toast.success(res.message || "Resend sync complete");
      fetchData();
      fetchStats();
    } catch (err) {
      toast.error(err.message || "Resend sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setSourceFilter("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasActiveFilters =
    search.trim() ||
    statusFilter !== "all" ||
    sourceFilter !== "all" ||
    dateFrom ||
    dateTo;

  const statusOptions =
    activeTab === "inbox" ? CONVERSATION_STATUSES : EMAIL_STATUSES;

  const conversationColumns = React.useMemo(
    () => [
      {
        key: "customer",
        header: "Customer",
        cellClassName: "min-w-[220px]",
        render: (conv) => (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[11px] font-semibold text-[#0F5E63]">
              {(conv.customer?.name || "C").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#17211F]">
                {conv.customer?.name || "—"}
              </p>
              <p className="truncate text-[11px] text-[#5C6865]">
                {conv.customer?.email || "—"}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "subject",
        header: "Subject & preview",
        cellClassName: "max-w-[320px]",
        render: (conv) => (
          <div>
            <p className="truncate font-semibold text-[#17211F]">
              {conv.subject || "—"}
            </p>
            <p className="truncate text-[11px] text-[#5C6865]">
              {conv.latestMessageSnippet || "(No content)"}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (conv) => <StatusPill status={conv.status} />,
      },
      {
        key: "source",
        header: "Source",
        render: (conv) => (
          <StatusBadge
            variant="neutral"
            label={conv.source?.replace(/_/g, " ") || "direct"}
          />
        ),
      },
      {
        key: "lastMessageAt",
        header: "Last activity",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (conv) => formatDateTime(conv.lastMessageAt || conv.createdAt),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (conv) => (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setSelectedConversationId(conv.conversationId)}
            >
              <Eye className="h-3.5 w-3.5" />
              Open
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setDeleteConfirm({ kind: "conversation", item: conv })
              }
              title="Delete thread"
              aria-label={`Delete conversation ${conv.subject || ""}`}
              className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const emailColumns = React.useMemo(
    () => [
      {
        key: "parties",
        header: "Sender & recipient",
        cellClassName: "min-w-[240px]",
        render: (msg) => {
          const toText = msg.to?.length
            ? msg.to.join(", ")
            : msg.recipient?.email || "—";
          return (
            <div>
              <div className="flex items-center gap-2">
                <DirectionBadge direction={msg.direction} />
                {msg.attachments?.length > 0 ? (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-[4px] border border-[#E4E7E5] bg-[#F2F4F3] px-1.5 py-0.5 text-[10px] font-medium text-[#17211F]"
                    title={`${msg.attachments.length} attachment(s)`}
                  >
                    <Paperclip className="h-2.5 w-2.5" />
                    {msg.attachments.length}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 max-w-[240px] truncate text-[12px] font-semibold text-[#17211F]">
                From: {msg.sender?.email || "—"}
              </p>
              <p className="max-w-[240px] truncate text-[11px] text-[#5C6865]">
                To: {toText}
              </p>
            </div>
          );
        },
      },
      {
        key: "subject",
        header: "Subject & message",
        cellClassName: "max-w-[280px]",
        render: (msg) => (
          <div>
            <p className="truncate font-semibold text-[#17211F]">
              {msg.subject || "(No Subject)"}
            </p>
            <p className="truncate text-[11px] text-[#5C6865]">
              {msg.bodyText || "(HTML email)"}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (msg) => (
          <div>
            <StatusPill status={msg.status} />
            {msg.errorMessage ? (
              <p className="mt-1 max-w-[200px] truncate text-[10px] text-[#B91C1C]">
                {msg.errorMessage}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "resendEmailId",
        header: "Resend ID",
        cellClassName: "font-mono text-[11px] text-[#5C6865]",
        render: (msg) => msg.resendEmailId || "—",
      },
      {
        key: "createdAt",
        header: "Date",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (msg) => (
          <div>
            <p>{formatDateTime(msg.receivedAt || msg.sentAt || msg.createdAt)}</p>
            {msg.deliveredAt ? (
              <p className="text-[10px] text-[#156E3F]">
                Delivered: {formatDateTime(msg.deliveredAt)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (msg) => {
          const isFailed = [
            "failed",
            "bounced",
            "complained",
            "delivery_delayed",
          ].includes(msg.status);
          const isDraft = msg.status === "draft";
          return (
            <div
              className="inline-flex items-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedEmailId(msg._id)}
                title="View full email"
                aria-label={`View ${msg.subject || "email"}`}
                className="h-8 w-8 p-0"
              >
                <Eye className="h-3.5 w-3.5" />
              </Button>

              {isDraft ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditingDraft(msg);
                    setIsComposeOpen(true);
                  }}
                >
                  <FileEdit className="h-3.5 w-3.5" />
                  Edit
                </Button>
              ) : null}

              {isFailed ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={retryingId === msg._id}
                  onClick={() => handleRetryFailed(msg)}
                >
                  <RotateCcw
                    className={`h-3.5 w-3.5 ${
                      retryingId === msg._id ? "animate-spin" : ""
                    }`}
                  />
                  Resend
                </Button>
              ) : null}

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDeleteConfirm({ kind: "email", item: msg })}
                title="Delete email"
                aria-label={`Delete ${msg.subject || "email"}`}
                className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          );
        },
      },
    ],
    [handleRetryFailed, retryingId]
  );

  return (
    <>
      <PageHeader
        title="Email & Inbox"
        description="Send, receive, track delivery statuses, manage drafts, and sync Resend activity."
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setIsDiagnosticsOpen(true)}
            >
              <Settings2 className="h-3.5 w-3.5" />
              Resend status
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={syncing}
              onClick={handleSyncResend}
            >
              <CloudDownload
                className={`h-3.5 w-3.5 ${syncing ? "animate-bounce" : ""}`}
              />
              {syncing ? "Syncing..." : "Sync Resend"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setIsTestSendOpen(true)}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Test send
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleRefreshAll}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => {
                setEditingDraft(null);
                setIsComposeOpen(true);
              }}
            >
              <PenSquare className="h-4 w-4" />
              Compose email
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        {stats ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF] px-4 py-2.5 text-[12px]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2 font-medium text-[#17211F]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stats.isResendReady ? "bg-[#156E3F]" : "bg-[#B91C1C]"
                  }`}
                />
                Resend API:{" "}
                {stats.isResendReady ? "Connected" : "Not configured"}
              </span>
              <span className="inline-flex items-center gap-2 font-medium text-[#17211F]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stats.isWebhookSecretConfigured
                      ? "bg-[#156E3F]"
                      : "bg-[#9A5209]"
                  }`}
                />
                Webhook secret:{" "}
                {stats.isWebhookSecretConfigured ? "Verified" : "Not set"}
              </span>
              <span className="text-[#5C6865]">
                Sender:{" "}
                <strong className="text-[#17211F]">
                  {stats.senderIdentity}
                </strong>
              </span>
            </div>
            <span className="text-[11px] text-[#5C6865] tabular-nums">
              Webhook events:{" "}
              <strong className="text-[#17211F]">
                {stats.webhookEventsCount ?? 0}
              </strong>
            </span>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
            {[
              ["All emails", stats ? stats.allEmailsCount : "—", "text-[#17211F]"],
              ["Sent", stats ? stats.sentCount : "—", "text-[#17211F]"],
              ["Delivered", stats ? stats.deliveredCount : "—", "text-[#156E3F]"],
              [
                "Received",
                stats ? stats.receivedCount : "—",
                stats?.receivedCount > 0 ? "text-[#0F5E63]" : "text-[#17211F]",
              ],
              [
                "Failed / bounced",
                stats ? stats.failedCount : "—",
                stats?.failedCount > 0 ? "text-[#B91C1C]" : "text-[#17211F]",
              ],
              ["Drafts", stats ? stats.draftCount : "—", "text-[#17211F]"],
            ].map(([label, value, tone]) => (
              <div key={label} className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  {label}
                </div>
                <div
                  className={`mt-1 text-[22px] font-semibold tabular-nums ${tone}`}
                >
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <Panel bodyClassName="p-0">
          <div className="flex overflow-x-auto border-b border-[#E4E7E5] bg-[#F7F8F7] px-3">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const count =
                tab.id === "inbox"
                  ? stats?.unreadCount
                  : tab.id === "failed"
                  ? stats?.failedCount
                  : tab.id === "drafts"
                  ? stats?.draftCount
                  : tab.id === "received"
                  ? stats?.receivedCount
                  : null;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setStatusFilter("all");
                    setPage(1);
                  }}
                  className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                    isActive
                      ? "border-[#0F5E63] text-[#0F5E63]"
                      : "border-transparent text-[#5C6865] hover:text-[#17211F]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {Boolean(count && count > 0) ? (
                    <span
                      className={`rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        tab.id === "failed"
                          ? "bg-[#FEF2F2] text-[#B91C1C]"
                          : "bg-[#EBF4F4] text-[#0F5E63]"
                      }`}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col justify-between gap-3 border-b border-[#E4E7E5] px-4 py-3 xl:flex-row xl:items-center">
            <div className="relative w-full xl:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
              <Input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search sender, recipient, subject, Resend ID..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter status"
                className="w-auto min-w-[140px]"
              >
                {statusOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>

              <Select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter source"
                className="w-auto min-w-[140px]"
              >
                {SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>

              <div className="flex items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] px-2.5 py-1 text-[12px] text-[#5C6865]">
                <Calendar className="h-3.5 w-3.5 text-[#76827F]" />
                <input
                  type="date"
                  aria-label="Filter from date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  className="bg-transparent text-[12px] text-[#17211F] outline-none"
                />
                <span>to</span>
                <input
                  type="date"
                  aria-label="Filter to date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  className="bg-transparent text-[12px] text-[#17211F] outline-none"
                />
              </div>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={clearFilters}
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </div>

          {activeTab === "inbox" ? (
            <DataTable
              columns={conversationColumns}
              rows={conversations}
              loading={loading}
              error={error}
              onRetry={fetchData}
              stickyFirst
              stickyLast
              className="border-0 rounded-none"
              pagination={{
                page: pagination?.page || page,
                totalPages: pagination?.totalPages || 1,
                total: pagination?.total || 0,
                limit: pagination?.limit || 20,
                itemLabel: "threads",
                onPageChange: setPage,
              }}
              emptyProps={{
                icon: Inbox,
                title: "No conversation threads",
                description: "No conversation threads match the current filter.",
              }}
            />
          ) : (
            <DataTable
              columns={emailColumns}
              rows={emails}
              loading={loading}
              error={error}
              onRetry={fetchData}
              stickyFirst
              stickyLast
              onRowClick={(msg) => setSelectedEmailId(msg._id)}
              className="border-0 rounded-none"
              pagination={{
                page: pagination?.page || page,
                totalPages: pagination?.totalPages || 1,
                total: pagination?.total || 0,
                limit: pagination?.limit || 20,
                itemLabel: activeTab === "drafts" ? "drafts" : "emails",
                onPageChange: setPage,
              }}
              emptyProps={{
                icon: Mail,
                title: "No emails found",
                description: "No email messages match this filter.",
              }}
            />
          )}
        </Panel>

        {selectedEmailId ? (
          <EmailDetailModal
            emailId={selectedEmailId}
            onClose={handleCloseEmail}
            onOpenConversation={setSelectedConversationId}
            onEditDraft={(draft) => {
              setEditingDraft(draft);
              setIsComposeOpen(true);
            }}
            onRetry={handleRetryFailed}
            onDelete={(msg) => setDeleteConfirm({ kind: "email", item: msg })}
          />
        ) : null}

        {selectedConversationId ? (
          <ConversationDetailModal
            conversationId={selectedConversationId}
            senderIdentity={stats?.senderIdentity}
            onClose={handleCloseConversation}
            onConversationUpdated={handleRefreshAll}
          />
        ) : null}

        {isComposeOpen ? (
          <ComposeEmailModal
            initialDraft={editingDraft}
            senderIdentity={stats?.senderIdentity}
            onClose={handleCloseCompose}
            onEmailSent={handleRefreshAll}
          />
        ) : null}

        {isDiagnosticsOpen ? (
          <ResendDiagnosticsModal
            onClose={handleCloseDiagnostics}
            onSync={handleSyncResend}
          />
        ) : null}

        <TestSendModal
          open={isTestSendOpen}
          onClose={() => setIsTestSendOpen(false)}
          onSent={handleRefreshAll}
        />

        <ConfirmDialog
          open={Boolean(deleteConfirm)}
          title={
            deleteConfirm?.kind === "conversation"
              ? "Delete conversation thread"
              : "Delete email"
          }
          description={
            deleteConfirm?.kind === "conversation"
              ? `Permanently delete "${deleteConfirm?.item?.subject || "this conversation"}" and all messages inside it?`
              : `Permanently delete "${deleteConfirm?.item?.subject || "(No Subject)"}"?`
          }
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteConfirm(null)}
        />
      </div>
    </>
  );
}