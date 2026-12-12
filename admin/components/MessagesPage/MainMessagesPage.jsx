"use client";

import { API_BASE_URL, apiRequest, formatDateTime } from "@/components/api";
import Pagination from "@/components/Pagination";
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
import Swal from "sweetalert2";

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
              : "bg-[#235056]/10 text-[#235056]"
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
        Swal.fire({ icon: "error", title: "Could not load email", text: err.message });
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
      Swal.fire({
        icon: "error",
        title: "Attachment unavailable",
        text: err.message || "Could not retrieve attachment link.",
      });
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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 shadow-2xl">
          <Loader2 size={32} className="animate-spin text-[#235056]" />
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#d26c51]">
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
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#235056]/40 hover:bg-[#235056]/5"
                  >
                    <Download size={13} className="text-[#235056]" />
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
                        ? "bg-white text-[#235056] shadow-sm"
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
                      ? "bg-white text-[#235056] shadow-sm"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#235056] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#183b40]"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d26c51] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#b8583e] disabled:opacity-60"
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
        Swal.fire({ icon: "error", title: "Could not load Resend config", text: err.message });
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

  const handleRegisterWebhook = async () => {
    const { value: endpoint } = await Swal.fire({
      title: "Register Resend Webhook",
      text: "Enter your public HTTPS webhook URL:",
      input: "url",
      inputValue: webhookEndpoint.startsWith("https://")
        ? webhookEndpoint
        : "https://api.kraviona.com/api/v1/emails/webhook",
      showCancelButton: true,
      confirmButtonText: "Register",
      confirmButtonColor: "#235056",
    });
    if (!endpoint) return;

    setRegistering(true);
    try {
      const res = await apiRequest("/emails/webhook/register", {
        method: "POST",
        body: JSON.stringify({ endpoint }),
      });
      await Swal.fire({
        icon: "success",
        title: "Webhook Registered",
        html: res.data?.signing_secret
          ? `<p class="text-xs">Copy this signing secret to your backend <code>RESEND_WEBHOOK_SECRET</code> env variable (shown once):</p><pre class="mt-2 rounded bg-slate-100 p-2 text-xs select-all">${res.data.signing_secret}</pre>`
          : res.message,
      });
      await loadConfig();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Registration Failed", text: err.message });
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#235056] text-white">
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#235056] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#183b40] disabled:opacity-50"
            >
              {syncing ? <Loader2 size={14} className="animate-spin" /> : <CloudDownload size={14} />}
              Sync Emails from Resend API
            </button>

            <button
              type="button"
              disabled={registering || loading}
              onClick={handleRegisterWebhook}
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
        Swal.fire({
          icon: "error",
          title: "Could not load conversation",
          text: err.message,
        });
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

      Swal.fire({
        icon: "success",
        title: "Reply sent successfully",
        text: "The customer has been notified via Resend.",
        timer: 1800,
        showConfirmButton: false,
      });

      setReplyText("");
      setReplyCc("");
      setReplyBcc("");
      setPreviewMode(false);
      await loadThread({ notifyParent: true });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to send reply",
        text: err.message || "Please check your Resend configuration.",
      });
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
      Swal.fire({ icon: "error", title: "Archive update failed", text: err.message });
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
      Swal.fire({ icon: "error", title: "Status update failed", text: err.message });
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 shadow-2xl">
          <Loader2 size={32} className="animate-spin text-[#235056]" />
          <p className="text-sm font-semibold text-slate-700">Loading conversation thread...</p>
        </div>
      </div>
    );
  }

  const { conversation, messages = [] } = data || {};
  const customer = conversation?.customer || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="min-w-0 pr-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#d26c51]">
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
        <div className="grid grid-cols-1 border-b border-slate-100 bg-[#123f46]/[0.03] px-6 py-3 text-xs sm:grid-cols-4 sm:gap-4">
          <div className="flex items-center gap-2 py-1">
            <User size={14} className="text-[#235056]" />
            <span className="font-semibold text-slate-800">{customer.name || "-"}</span>
          </div>
          <div className="flex items-center gap-2 py-1">
            <Mail size={14} className="text-[#235056]" />
            <a
              href={`mailto:${customer.email}`}
              className="truncate font-semibold text-[#0f766e] hover:underline"
            >
              {customer.email || "-"}
            </a>
          </div>
          <div className="flex items-center gap-2 py-1">
            <Phone size={14} className="text-[#235056]" />
            <span className="text-slate-700">{customer.phone || "No phone"}</span>
          </div>
          <div className="flex items-center gap-2 py-1">
            <Building size={14} className="text-[#235056]" />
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
                          : "bg-[#123f46] text-white"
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
                <Reply size={14} className="text-[#235056]" />
                Reply to {customer.name || customer.email}
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCcBcc(!showCcBcc)}
                  className="text-xs font-semibold text-slate-600 hover:text-[#235056]"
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
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#235056]"
                />
                <input
                  type="text"
                  value={replyBcc}
                  onChange={(e) => setReplyBcc(e.target.value)}
                  placeholder="BCC (comma-separated emails)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#235056]"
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
                className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:ring-2 focus:ring-[#235056]/15"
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
                  className="inline-flex items-center gap-2 rounded-xl bg-[#235056] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#183b40] disabled:cursor-not-allowed disabled:opacity-50"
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

      Swal.fire({
        icon: "success",
        title: "Draft saved",
        timer: 1400,
        showConfirmButton: false,
      });

      if (onEmailSent) onEmailSent();
      onClose();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Could not save draft", text: err.message });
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

      Swal.fire({
        icon: "success",
        title: "Email dispatched",
        text: `Email submitted to ${to.trim()} via Resend.`,
        timer: 1800,
        showConfirmButton: false,
      });

      if (onEmailSent) onEmailSent();
      onClose();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to send email",
        text: err.message || "Recorded in Failed Emails for retry.",
      });
      if (onEmailSent) onEmailSent();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#235056] text-white">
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/15"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/15"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/15"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/15"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/15"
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
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/15"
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
                className="inline-flex items-center gap-2 rounded-xl bg-[#235056] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#183b40] disabled:cursor-not-allowed disabled:opacity-50"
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

/**
 * Main Super Admin Email & Messages Management Page
 */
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
  const [retryingId, setRetryingId] = useState("");
  const [syncing, setSyncing] = useState(false);

  // Support deep links like ?tab=failed or ?selected=MSG-...
  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = setTimeout(() => {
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
    return () => clearTimeout(timer);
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
        const res = await apiRequest(`/emails/conversations?${params.toString()}`);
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
    const timer = setTimeout(fetchStats, 0);
    return () => clearTimeout(timer);
  }, [fetchStats]);

  useEffect(() => {
    const timer = setTimeout(fetchData, search.trim() ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchData, search]);

  const handleCloseEmail = useCallback(() => setSelectedEmailId(null), []);
  const handleCloseConversation = useCallback(() => setSelectedConversationId(null), []);
  const handleCloseCompose = useCallback(() => {
    setIsComposeOpen(false);
    setEditingDraft(null);
  }, []);
  const handleCloseDiagnostics = useCallback(() => setIsDiagnosticsOpen(false), []);
  const handleRefreshAll = useCallback(() => {
    fetchData();
    fetchStats();
  }, [fetchData, fetchStats]);

  const handleRetryFailed = async (message) => {
    setRetryingId(message._id);
    try {
      await apiRequest(`/emails/messages/${message._id}/retry`, { method: "POST" });
      Swal.fire({
        icon: "success",
        title: "Email resent",
        text: "Outbound email re-submitted to Resend successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
      fetchData();
      fetchStats();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Resend failed",
        text: err.message,
      });
      fetchData();
      fetchStats();
    } finally {
      setRetryingId("");
    }
  };

  const handleDeleteEmail = async (message) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Delete this email?",
      text: `Subject: "${message.subject || "(No Subject)"}" — This permanently removes the email record.`,
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await apiRequest(`/emails/messages/${message._id}`, { method: "DELETE" });
      Swal.fire({
        icon: "success",
        title: "Deleted",
        timer: 1300,
        showConfirmButton: false,
      });
      fetchData();
      fetchStats();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Delete failed", text: err.message });
    }
  };

  const handleDeleteConversation = async (conv) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Delete conversation thread?",
      text: `This will delete "${conv.subject}" and all messages inside it.`,
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Delete Thread",
    });

    if (!result.isConfirmed) return;

    try {
      await apiRequest(`/emails/conversations/${conv.conversationId}`, {
        method: "DELETE",
      });
      Swal.fire({
        icon: "success",
        title: "Conversation deleted",
        timer: 1300,
        showConfirmButton: false,
      });
      fetchData();
      fetchStats();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Delete failed", text: err.message });
    }
  };

  const handleSyncResend = async () => {
    setSyncing(true);
    try {
      const res = await apiRequest("/emails/sync", { method: "POST" });
      Swal.fire({
        icon: "success",
        title: "Resend Sync Complete",
        text: res.message,
      });
      fetchData();
      fetchStats();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Sync Failed",
        text: err.message,
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleTestSend = async () => {
    const { value: targetEmail } = await Swal.fire({
      title: "Send Test Email via Resend",
      text: "Enter recipient email to verify delivery & database logging:",
      input: "email",
      inputPlaceholder: "you@example.com",
      showCancelButton: true,
      confirmButtonText: "Send Test",
      confirmButtonColor: "#235056",
    });

    if (!targetEmail) return;

    Swal.fire({
      title: "Sending test email...",
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const res = await apiRequest("/emails/test-send", {
        method: "POST",
        body: JSON.stringify({ to: targetEmail }),
      });
      Swal.fire({
        icon: "success",
        title: "Test Sent & Logged",
        text: res.message || `Email sent to ${targetEmail}`,
      });
      fetchData();
      fetchStats();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Test Send Failed",
        text: err.message,
      });
      fetchData();
      fetchStats();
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
    search.trim() || statusFilter !== "all" || sourceFilter !== "all" || dateFrom || dateTo;

  const statusOptions = activeTab === "inbox" ? CONVERSATION_STATUSES : EMAIL_STATUSES;

  return (
    <div className="min-h-full w-full bg-[#F8F9FB] p-4 sm:p-6 lg:p-8">
      {/* Page Title & Main Actions */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="h-0.5 w-5 rounded-full bg-[#d26c51]" />
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Email Management & Resend Activity
            </p>
          </div>
          <h1 className="text-2xl font-black text-slate-950 sm:text-3xl">
            Email & Messages Center
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Send, receive, track delivery statuses, manage drafts, and sync Resend API activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsDiagnosticsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Settings2 size={14} className="text-[#235056]" />
            Resend Status
          </button>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncResend}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            title="Pull inbound & outbound emails from Resend API"
          >
            <CloudDownload size={14} className={syncing ? "animate-bounce text-[#235056]" : "text-[#235056]"} />
            {syncing ? "Syncing..." : "Sync Resend"}
          </button>

          <button
            type="button"
            onClick={handleTestSend}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Sparkles size={14} className="text-[#d26c51]" />
            Test Send
          </button>

          <button
            type="button"
            onClick={() => {
              fetchData();
              fetchStats();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingDraft(null);
              setIsComposeOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#235056] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#183b40]"
          >
            <PenSquare size={15} />
            Compose Email
          </button>
        </div>
      </div>

      {/* Resend Status Strip */}
      {stats && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span
                className={`h-2 w-2 rounded-full ${
                  stats.isResendReady ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              Resend API: {stats.isResendReady ? "Connected" : "Not Configured"}
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span
                className={`h-2 w-2 rounded-full ${
                  stats.isWebhookSecretConfigured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              Webhook Secret: {stats.isWebhookSecretConfigured ? "Verified" : "Not Set"}
            </span>
            <span className="text-slate-500">
              Sender: <strong className="text-slate-800">{stats.senderIdentity}</strong>
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Webhook Events Processed: <strong className="text-slate-700">{stats.webhookEventsCount ?? 0}</strong>
          </span>
        </div>
      )}

      {/* Stats Counter Cards */}
      <div className="mb-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          icon={Mail}
          label="All Emails"
          value={stats ? stats.allEmailsCount : "-"}
        />
        <StatCard
          icon={Send}
          label="Sent Emails"
          value={stats ? stats.sentCount : "-"}
        />
        <StatCard
          icon={CheckCircle2}
          label="Delivered"
          value={stats ? stats.deliveredCount : "-"}
        />
        <StatCard
          icon={ArrowDownLeft}
          label="Received"
          value={stats ? stats.receivedCount : "-"}
          highlight={true}
        />
        <StatCard
          icon={AlertCircle}
          label="Failed / Bounced"
          value={stats ? stats.failedCount : "-"}
          alert={true}
        />
        <StatCard
          icon={FileEdit}
          label="Drafts"
          value={stats ? stats.draftCount : "-"}
        />
      </div>

      {/* Main Email Management Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto border-b border-slate-100 bg-slate-50/60 px-3 pt-2">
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
                className={`relative flex items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-bold transition ${
                  isActive
                    ? "border-b-2 border-[#235056] text-[#235056]"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon size={15} />
                {tab.label}
                {Boolean(count && count > 0) && (
                  <span
                    className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                      tab.id === "failed"
                        ? "bg-rose-100 text-rose-700"
                        : tab.id === "drafts"
                        ? "bg-slate-200 text-slate-700"
                        : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search sender, recipient, subject, Resend ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-xs text-slate-900 outline-none transition focus:border-[#235056] focus:bg-white focus:ring-2 focus:ring-[#235056]/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
              <Filter size={13} className="text-slate-400" />
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none"
              >
                {statusOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
              <span>Source:</span>
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
                className="cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none"
              >
                {SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
              <Calendar size={13} className="text-slate-400" />
              <input
                type="date"
                aria-label="Filter from date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                aria-label="Filter to date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Table View */}
        <div className="overflow-x-auto">
          {activeTab === "inbox" ? (
            /* Conversations Thread List Table */
            <table className="w-full whitespace-nowrap text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Subject & Preview</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Source</th>
                  <th className="px-5 py-3.5">Last Activity</th>
                  <th className="px-5 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-slate-400">
                      <Loader2 size={24} className="mx-auto animate-spin" />
                      <span className="mt-2 block text-xs">Loading conversations...</span>
                    </td>
                  </tr>
                ) : conversations.length ? (
                  conversations.map((conv) => {
                    const isUnread = conv.status === "unread";
                    return (
                      <tr
                        key={conv._id}
                        className={`transition hover:bg-[#235056]/[0.02] ${
                          isUnread ? "bg-orange-50/25 font-medium" : ""
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#235056]/10 text-xs font-black text-[#235056]">
                              {(conv.customer?.name || "C").slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900">
                                {conv.customer?.name || "-"}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {conv.customer?.email || "-"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[320px] truncate text-xs font-bold text-slate-900">
                            {conv.subject || "-"}
                          </p>
                          <p className="max-w-[320px] truncate text-[11px] text-slate-400">
                            {conv.latestMessageSnippet || "(No content)"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill status={conv.status} />
                        </td>
                        <td className="px-5 py-4 text-xs capitalize text-slate-600">
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">
                            {conv.source?.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-400">
                          {formatDateTime(conv.lastMessageAt || conv.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedConversationId(conv.conversationId)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#235056]/40 hover:bg-[#235056] hover:text-white"
                            >
                              <Eye size={13} />
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteConversation(conv)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Delete thread"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-slate-400">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                        <Inbox size={28} className="text-slate-300" />
                        <p className="text-xs font-semibold text-slate-500">
                          No conversation threads match the current filter.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            /* Individual Email Messages Table (All / Sent / Received / Failed / Drafts) */
            <table className="w-full whitespace-nowrap text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3.5">Sender & Recipient</th>
                  <th className="px-5 py-3.5">Subject & Message</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Resend ID</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-slate-400">
                      <Loader2 size={24} className="mx-auto animate-spin" />
                      <span className="mt-2 block text-xs">Loading emails...</span>
                    </td>
                  </tr>
                ) : emails.length ? (
                  emails.map((msg) => {
                    const isFailed = ["failed", "bounced", "complained", "delivery_delayed"].includes(
                      msg.status
                    );
                    const isDraft = msg.status === "draft";
                    const toText = msg.to?.length
                      ? msg.to.join(", ")
                      : msg.recipient?.email || "-";

                    return (
                      <tr
                        key={msg._id}
                        className="cursor-pointer transition hover:bg-[#235056]/[0.02]"
                        onClick={() => setSelectedEmailId(msg._id)}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <DirectionBadge direction={msg.direction} />
                            {msg.attachments?.length > 0 && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                                title={`${msg.attachments.length} attachment(s)`}
                              >
                                <Paperclip size={10} />
                                {msg.attachments.length}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 max-w-[240px] truncate text-xs font-bold text-slate-900">
                            From: {msg.sender?.email || "-"}
                          </p>
                          <p className="max-w-[240px] truncate text-[11px] text-slate-500">
                            To: {toText}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="max-w-[280px] truncate text-xs font-bold text-slate-900">
                            {msg.subject || "(No Subject)"}
                          </p>
                          <p className="max-w-[280px] truncate text-[11px] text-slate-400">
                            {msg.bodyText || "(HTML email)"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <StatusPill status={msg.status} />
                          {msg.errorMessage && (
                            <p className="mt-1 max-w-[200px] truncate text-[10px] text-rose-600">
                              {msg.errorMessage}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4 font-mono text-[11px] text-slate-500">
                          {msg.resendEmailId || "-"}
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          <p>{formatDateTime(msg.receivedAt || msg.sentAt || msg.createdAt)}</p>
                          {msg.deliveredAt && (
                            <p className="text-[10px] text-emerald-600">
                              Delivered: {formatDateTime(msg.deliveredAt)}
                            </p>
                          )}
                        </td>

                        <td
                          className="px-5 py-4 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedEmailId(msg._id)}
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                              title="View full email & delivery details"
                            >
                              <Eye size={15} />
                            </button>

                            {isDraft && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDraft(msg);
                                  setIsComposeOpen(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#235056]/10 px-2.5 py-1.5 text-xs font-bold text-[#235056] transition hover:bg-[#235056] hover:text-white"
                                title="Edit & send draft"
                              >
                                <FileEdit size={13} />
                                Edit
                              </button>
                            )}

                            {isFailed && (
                              <button
                                type="button"
                                disabled={retryingId === msg._id}
                                onClick={() => handleRetryFailed(msg)}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                title="Resend failed email"
                              >
                                {retryingId === msg._id ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <RotateCcw size={13} />
                                )}
                                Resend
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteEmail(msg)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Delete email"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-slate-400">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                        <Mail size={28} className="text-slate-300" />
                        <p className="text-xs font-semibold text-slate-500">
                          No emails match this filter.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <Pagination
          page={pagination?.page || page}
          totalPages={pagination?.totalPages || 1}
          total={pagination?.total || 0}
          limit={pagination?.limit || 20}
          itemLabel={
            activeTab === "inbox"
              ? "threads"
              : activeTab === "drafts"
              ? "drafts"
              : "emails"
          }
          onPageChange={setPage}
        />
      </div>

      {/* Individual Email Detail & Delivery Modal */}
      {selectedEmailId && (
        <EmailDetailModal
          emailId={selectedEmailId}
          onClose={handleCloseEmail}
          onOpenConversation={setSelectedConversationId}
          onEditDraft={(draft) => {
            setEditingDraft(draft);
            setIsComposeOpen(true);
          }}
          onRetry={handleRetryFailed}
          onDelete={handleDeleteEmail}
        />
      )}

      {/* Conversation Thread & Reply Modal */}
      {selectedConversationId && (
        <ConversationDetailModal
          conversationId={selectedConversationId}
          senderIdentity={stats?.senderIdentity}
          onClose={handleCloseConversation}
          onConversationUpdated={handleRefreshAll}
        />
      )}

      {/* Compose / Edit Draft Email Modal */}
      {isComposeOpen && (
        <ComposeEmailModal
          initialDraft={editingDraft}
          senderIdentity={stats?.senderIdentity}
          onClose={handleCloseCompose}
          onEmailSent={handleRefreshAll}
        />
      )}

      {/* Resend Diagnostics Modal */}
      {isDiagnosticsOpen && (
        <ResendDiagnosticsModal
          onClose={handleCloseDiagnostics}
          onSync={handleSyncResend}
        />
      )}
    </div>
  );
}
