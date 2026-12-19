"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Download,
  Edit3,
  Eye,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { apiRequest, formatCurrency, formatDate } from "@/components/admin/api";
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
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const STATUSES = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"];
const SOURCES = [
  "Website",
  "LinkedIn",
  "Referral",
  "Cold Email",
  "Inbound",
  "Social Media",
  "Other",
];
const LEAD_TYPES = ["service-popup", "contact-form", "other"];

const STATUS_VARIANT = {
  New: "info",
  Contacted: "warning",
  Qualified: "success",
  Proposal: "info",
  Won: "success",
  Lost: "danger",
};

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  company: "",
  subject: "",
  message: "",
  leadType: "service-popup",
  page: "",
  service: "",
  budget: "",
  status: "New",
  source: "Website",
  score: 0,
  dealValue: 0,
  currency: "INR",
  expectedCloseDate: "",
  notes: "",
  lostReason: "",
};

function getInitials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "LD"
  );
}

function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function fieldValue(value, fallback = "") {
  return value === undefined || value === null ? fallback : value;
}

function buildLeadForm(lead = null) {
  if (!lead || !lead._id) return { ...EMPTY_FORM };
  return {
    name: fieldValue(lead.name),
    email: fieldValue(lead.email),
    phone: fieldValue(lead.phone),
    company: fieldValue(lead.company),
    subject: fieldValue(lead.subject),
    message: fieldValue(lead.message),
    leadType: fieldValue(lead.leadType, "service-popup"),
    page: fieldValue(lead.page),
    service: fieldValue(lead.service),
    budget: fieldValue(lead.budget),
    status: fieldValue(lead.status, "New"),
    source: fieldValue(lead.source, "Website"),
    score: fieldValue(lead.score, 0),
    dealValue: fieldValue(lead.dealValue, 0),
    currency: fieldValue(lead.currency, "INR"),
    expectedCloseDate: toDateInput(lead.expectedCloseDate),
    notes: fieldValue(lead.notes),
    lostReason: fieldValue(lead.lostReason),
  };
}

function scoreTone(score) {
  const value = Number(score || 0);
  if (value >= 75) return "bg-[#156E3F]";
  if (value >= 45) return "bg-[#9A5209]";
  return "bg-[#B91C1C]";
}

function LeadFormModal({ editingLead, onClose, onSubmit, saving }) {
  const initialSnapshot = useMemo(
    () => buildLeadForm(editingLead),
    [editingLead]
  );
  const [form, setForm] = useState(initialSnapshot);

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialSnapshot),
    [form, initialSnapshot]
  );

  const onChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = (event) => {
    if (event) event.preventDefault();
    onSubmit(form);
  };

  const isEditing = Boolean(editingLead?._id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-form-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5 sm:px-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              CRM Pipeline
            </p>
            <h2
              id="lead-form-title"
              className="mt-0.5 text-[16px] font-semibold text-[#17211F]"
            >
              {isEditing ? "Edit lead" : "Add lead"}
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

        <form
          onSubmit={handleSave}
          className="flex-1 overflow-y-auto px-5 py-4 sm:px-6"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" required>
              <Input
                required
                value={form.name}
                onChange={(event) => onChange("name", event.target.value)}
                placeholder="Client name"
              />
            </Field>
            <Field label="Email" required>
              <Input
                required
                type="email"
                value={form.email}
                onChange={(event) => onChange("email", event.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Phone" required>
              <Input
                required
                value={form.phone}
                onChange={(event) => onChange("phone", event.target.value)}
                placeholder="+91 ..."
              />
            </Field>
            <Field label="Company">
              <Input
                value={form.company}
                onChange={(event) => onChange("company", event.target.value)}
                placeholder="Company name"
              />
            </Field>
            <Field label="Subject" required>
              <Input
                required
                value={form.subject}
                onChange={(event) => onChange("subject", event.target.value)}
                placeholder="Project inquiry"
              />
            </Field>
            <Field label="Service">
              <Input
                value={form.service}
                onChange={(event) => onChange("service", event.target.value)}
                placeholder="MERN stack development"
              />
            </Field>
            <Field label="Lead type">
              <Select
                value={form.leadType}
                onChange={(event) => onChange("leadType", event.target.value)}
              >
                {LEAD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Source">
              <Select
                value={form.source}
                onChange={(event) => onChange("source", event.target.value)}
              >
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select
                value={form.status}
                onChange={(event) => onChange("status", event.target.value)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Budget">
              <Input
                value={form.budget}
                onChange={(event) => onChange("budget", event.target.value)}
                placeholder="50k - 1L"
              />
            </Field>
            <Field label="Score (0-100)">
              <Input
                min="0"
                max="100"
                type="number"
                value={form.score}
                onChange={(event) => onChange("score", event.target.value)}
              />
            </Field>
            <Field label="Deal value">
              <Input
                min="0"
                type="number"
                value={form.dealValue}
                onChange={(event) => onChange("dealValue", event.target.value)}
              />
            </Field>
            <Field label="Expected close date">
              <Input
                type="date"
                value={form.expectedCloseDate}
                onChange={(event) =>
                  onChange("expectedCloseDate", event.target.value)
                }
              />
            </Field>
            <Field label="Landing page">
              <Input
                value={form.page}
                onChange={(event) => onChange("page", event.target.value)}
                placeholder="/services"
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="Message" required>
                <Textarea
                  required
                  rows={3}
                  value={form.message}
                  onChange={(event) => onChange("message", event.target.value)}
                  placeholder="Client message"
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Internal notes">
                <Textarea
                  rows={3}
                  value={form.notes}
                  onChange={(event) => onChange("notes", event.target.value)}
                  placeholder="Next step, call notes, proposal details..."
                />
              </Field>
            </div>
            {form.status === "Lost" ? (
              <div className="md:col-span-2">
                <Field label="Lost reason">
                  <Input
                    value={form.lostReason}
                    onChange={(event) =>
                      onChange("lostReason", event.target.value)
                    }
                    placeholder="Budget, timeline, no response..."
                  />
                </Field>
              </div>
            ) : null}
          </div>
        </form>

        <StickySaveBar
          dirty={dirty || !isEditing}
          saving={saving}
          onSave={handleSave}
          onCancel={onClose}
          saveLabel="Save lead"
          cancelLabel="Cancel"
          dirtyLabel={isEditing ? "Unsaved changes" : "New CRM lead"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

function LeadDetailModal({ lead, onClose, onEdit }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-detail-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-start justify-between border-b border-[#E4E7E5] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Lead details
            </p>
            <h2
              id="lead-detail-title"
              className="mt-0.5 text-[18px] font-semibold text-[#17211F]"
            >
              {lead.name}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <StatusBadge
                variant={STATUS_VARIANT[lead.status] || "info"}
                label={lead.status || "New"}
                dot
              />
              {lead.service ? (
                <StatusBadge variant="neutral" label={lead.service} />
              ) : null}
            </div>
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

        <div className="grid flex-1 gap-4 overflow-y-auto px-5 py-4 sm:px-6 md:grid-cols-2">
          <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6865]">
              Contact
            </p>
            <div className="mt-2.5 space-y-2 text-[13px] text-[#17211F]">
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#5C6865]" />
                {lead.email || "—"}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#5C6865]" />
                {lead.phone || "—"}
              </p>
              <p className="flex items-center gap-2">
                <Briefcase className="h-3.5 w-3.5 text-[#5C6865]" />
                {lead.company || "—"}
              </p>
            </div>
          </div>

          <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6865]">
              Pipeline
            </p>
            <div className="mt-2.5 space-y-2 text-[13px] text-[#17211F] tabular-nums">
              <p>Source: {lead.source || "—"}</p>
              <p>Budget: {lead.budget || "—"}</p>
              <p>Deal: {formatCurrency(lead.dealValue, lead.currency)}</p>
              <p>Close date: {formatDate(lead.expectedCloseDate)}</p>
            </div>
          </div>

          <div className="md:col-span-2">
            <p className="text-[13px] font-semibold text-[#17211F]">
              {lead.subject || "Inquiry"}
            </p>
            <p className="mt-2 rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] p-3.5 text-[13px] leading-6 text-[#5C6865]">
              {lead.message || "—"}
            </p>
          </div>

          {lead.notes ? (
            <div className="md:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6865]">
                Internal notes
              </p>
              <p className="mt-2 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-[13px] leading-6 text-[#9A5209]">
                {lead.notes}
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#E4E7E5] bg-[#F7F8F7] px-5 py-3.5 sm:px-6">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => onEdit(lead)}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
        </div>
      </div>
    </div>
  );
}
export default function MainLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedLead, setSelectedLead] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "All") params.set("status", statusFilter);

      const result = await apiRequest(`/leads?${params.toString()}`);
      setLeads(Array.isArray(result.data) ? result.data : []);
      setPagination(result.pagination || null);
    } catch (err) {
      setError(err.message || "Could not load leads.");
      setLeads([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchLeads, search.trim() ? 300 : 0);
    return () => window.clearTimeout(timeout);
  }, [fetchLeads, search]);

  const stats = useMemo(() => {
    const total = pagination?.total ?? leads.length;
    const qualified = leads.filter((lead) =>
      ["Qualified", "Proposal", "Won"].includes(lead.status)
    ).length;
    const openValue = leads.reduce(
      (sum, lead) =>
        ["New", "Contacted", "Qualified", "Proposal"].includes(lead.status)
          ? sum + Number(lead.dealValue || 0)
          : sum,
      0
    );
    const won = leads.filter((lead) => lead.status === "Won").length;

    return { total, qualified, openValue, won };
  }, [leads, pagination]);

  const openCreate = () => {
    setEditingLead(null);
    setFormOpen(true);
  };

  const openEdit = (lead) => {
    setSelectedLead(null);
    setEditingLead(lead);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingLead(null);
  };

  const handleSubmit = async (form) => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        score: Number(form.score || 0),
        dealValue: Number(form.dealValue || 0),
        expectedCloseDate: form.expectedCloseDate || undefined,
      };

      const result = editingLead
        ? await apiRequest(`/leads/${editingLead._id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await apiRequest("/admin/leads", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      if (editingLead && result.data) {
        setLeads((prev) =>
          prev.map((lead) => (lead._id === result.data._id ? result.data : lead))
        );
      } else {
        await fetchLeads();
      }

      closeForm();
      toast.success(editingLead ? "Lead updated" : "Lead created");
    } catch (err) {
      toast.error(err.message || "Unable to save lead.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/leads/${deleteTarget._id}`, { method: "DELETE" });
      setLeads((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      toast.success("Lead deleted");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Name",
      "Email",
      "Phone",
      "Company",
      "Status",
      "Source",
      "Service",
      "Budget",
      "Deal Value",
      "Created",
    ];
    const rows = leads.map((lead) => [
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.status,
      lead.source,
      lead.service,
      lead.budget,
      lead.dealValue,
      formatDate(lead.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell || "").replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "kraviona-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns = useMemo(
    () => [
      {
        key: "lead",
        header: "Lead",
        cellClassName: "min-w-[240px]",
        render: (lead) => (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[12px] font-semibold text-[#0F5E63]">
              {getInitials(lead.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#17211F]">
                {lead.name || "Unnamed lead"}
              </p>
              <p className="truncate text-[12px] text-[#5C6865]">
                {lead.email || lead.phone || "—"}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (lead) => (
          <StatusBadge
            variant={STATUS_VARIANT[lead.status] || "info"}
            label={lead.status || "New"}
            dot
          />
        ),
      },
      {
        key: "source",
        header: "Source",
        cellClassName: "text-[13px] text-[#5C6865]",
        render: (lead) => lead.source || "—",
      },
      {
        key: "service",
        header: "Service",
        render: (lead) => (
          <div className="max-w-[180px]">
            <p className="truncate text-[13px] font-medium text-[#17211F]">
              {lead.service || lead.subject || "—"}
            </p>
            {lead.budget ? (
              <p className="text-[11px] text-[#76827F]">{lead.budget}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "score",
        header: "Score",
        render: (lead) => (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-14 overflow-hidden rounded-[4px] bg-[#E4E7E5]">
              <div
                className={`h-full rounded-[4px] ${scoreTone(lead.score)}`}
                style={{ width: `${Number(lead.score || 0)}%` }}
              />
            </div>
            <span className="text-[12px] font-medium text-[#5C6865] tabular-nums">
              {Number(lead.score || 0)}
            </span>
          </div>
        ),
      },
      {
        key: "dealValue",
        header: "Deal",
        headerClassName: "text-right",
        cellClassName:
          "text-right font-semibold text-[#17211F] whitespace-nowrap tabular-nums",
        render: (lead) => formatCurrency(lead.dealValue, lead.currency),
      },
      {
        key: "createdAt",
        header: "Date",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (lead) => formatDate(lead.createdAt),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (lead) => (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelectedLead(lead)}
              title="View lead"
              aria-label={`View ${lead.name || "lead"}`}
              className="h-8 w-8 p-0"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openEdit(lead)}
              title="Edit lead"
              aria-label={`Edit ${lead.name || "lead"}`}
              className="h-8 w-8 p-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(lead)}
              title="Delete lead"
              aria-label={`Delete ${lead.name || "lead"}`}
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

  return (
    <>
      <PageHeader
        title="Contact Leads"
        description="Review website inquiries, update pipeline status, and track deal value."
        meta={`${stats.total} leads`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={fetchLeads}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={exportCsv}
              disabled={!leads.length}
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openCreate}
            >
              <Plus className="h-4 w-4" />
              Add lead
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Total leads", loading ? "—" : stats.total, "From current filter"],
              [
                "Qualified pipeline",
                loading ? "—" : stats.qualified,
                "Qualified, proposal, won (page)",
              ],
              [
                "Open deal value",
                loading ? "—" : formatCurrency(stats.openValue),
                "Active opportunities (page)",
              ],
              ["Won", loading ? "—" : stats.won, "Closed deals (page)"],
            ].map(([label, value, sub]) => (
              <div key={label} className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  {label}
                </div>
                <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">
                  {value}
                </div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <Panel
          title="CRM pipeline"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                {["All", ...STATUSES].map((status) => (
                  <button
                    type="button"
                    key={status}
                    onClick={() => {
                      setStatusFilter(status);
                      setPage(1);
                    }}
                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      statusFilter === status
                        ? "border border-[#E4E7E5] bg-[#FFFFFF] text-[#17211F]"
                        : "border border-transparent text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email, service..."
                  className="pl-9"
                />
              </div>
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={leads}
            loading={loading}
            error={error}
            onRetry={fetchLeads}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            pagination={{
              page: pagination?.page || page,
              totalPages: pagination?.totalPages || 1,
              total: pagination?.total || 0,
              limit: pagination?.limit || 20,
              itemLabel: "leads",
              onPageChange: setPage,
            }}
            emptyProps={{
              icon: Users,
              title: "No leads found",
              description:
                search || statusFilter !== "All"
                  ? "No leads match the current filters."
                  : "Add a lead or wait for website form inquiries.",
              action: (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={openCreate}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add lead
                </Button>
              ),
            }}
          />
        </Panel>

        {selectedLead ? (
          <LeadDetailModal
            lead={selectedLead}
            onClose={() => setSelectedLead(null)}
            onEdit={openEdit}
          />
        ) : null}

        {formOpen ? (
          <LeadFormModal
            key={editingLead?._id || "new-lead"}
            editingLead={editingLead}
            onClose={closeForm}
            onSubmit={handleSubmit}
            saving={saving}
          />
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete lead"
          description={`${deleteTarget?.name || "This lead"} will be permanently removed from the CRM.`}
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </>
  );
}