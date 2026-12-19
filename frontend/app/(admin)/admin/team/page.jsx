"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatDate } from "@/components/admin/api";
import AvatarPicker from "@/components/admin/AvatarPicker";
import DepartmentSelect from "@/components/admin/DepartmentSelect";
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

const STATUS_OPTIONS = ["all", "active", "inactive"];

const EMPTY_MEMBER = {
  name: "",
  email: "",
  phone: "",
  designation: "",
  department: "General",
  bio: "",
  avatar: "",
  skills: "",
  order: 0,
  isFeatured: false,
  status: "active",
  socialLinks: "",
};

function initials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "TM"
  );
}

function MemberAvatar({ member }) {
  const [failedSource, setFailedSource] = useState("");
  const source = member.avatar;

  if (source && failedSource !== source) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={source}
        alt={`${member.name} profile`}
        onError={() => setFailedSource(source)}
        className="h-9 w-9 shrink-0 rounded-[6px] border border-[#E4E7E5] object-cover"
      />
    );
  }

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[12px] font-semibold text-[#0F5E63]">
      {initials(member.name)}
    </span>
  );
}

function buildMemberForm(member = {}) {
  if (!member || !member._id) return { ...EMPTY_MEMBER };
  return {
    name: member.name || "",
    email: member.email || "",
    phone: member.phone || "",
    designation: member.designation || "",
    department: member.department || "General",
    bio: member.bio || "",
    avatar: member.avatar || "",
    skills: Array.isArray(member.skills) ? member.skills.join(", ") : "",
    order: member.order || 0,
    isFeatured: member.isFeatured || false,
    status: member.status || "active",
    socialLinks: Array.isArray(member.socialLinks)
      ? member.socialLinks
          .map((link) => `${link.name || "Social"} | ${link.url || ""}`)
          .join("\n")
      : "",
  };
}

function parseSocialLinks(value = "") {
  return String(value)
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter(([, url]) => Boolean(url))
    .map(([name, url]) => ({ name: name || "Social", url }));
}

function TeamModal({ member, departments, saving, onClose, onSubmit }) {
  const initialSnapshot = useMemo(() => buildMemberForm(member), [member]);
  const [form, setForm] = useState(initialSnapshot);

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialSnapshot),
    [form, initialSnapshot]
  );

  const changeForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event) => {
    if (event) event.preventDefault();
    onSubmit(form);
  };

  const isEditing = Boolean(member?._id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5 sm:px-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Team Directory
            </p>
            <h2
              id="team-modal-title"
              className="mt-0.5 text-[16px] font-semibold text-[#17211F]"
            >
              {isEditing ? "Edit team member" : "Add team member"}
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" required>
              <Input
                value={form.name}
                onChange={(event) => changeForm("name", event.target.value)}
                placeholder="Team member name"
                required
              />
            </Field>
            <Field label="Designation" required>
              <Input
                value={form.designation}
                onChange={(event) => changeForm("designation", event.target.value)}
                placeholder="MERN Stack Developer"
                required
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(event) => changeForm("email", event.target.value)}
                placeholder="member@example.com"
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone}
                onChange={(event) => changeForm("phone", event.target.value)}
                placeholder="+91..."
              />
            </Field>
            <Field label="Department" required>
              <DepartmentSelect
                value={form.department}
                departments={departments}
                onChange={(value) => changeForm("department", value)}
                required
              />
            </Field>
            <Field label="Display order">
              <Input
                type="number"
                value={form.order}
                onChange={(event) => changeForm("order", event.target.value)}
                min="0"
              />
            </Field>
            <AvatarPicker
              label="Profile image"
              name={form.name}
              value={form.avatar}
              onChange={(value) => changeForm("avatar", value)}
            />
            <Field label="Status">
              <Select
                value={form.status}
                onChange={(event) => changeForm("status", event.target.value)}
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Skills" hint="Comma separated">
                <Input
                  value={form.skills}
                  onChange={(event) => changeForm("skills", event.target.value)}
                  placeholder="React, Node.js, SEO"
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Bio">
                <Textarea
                  rows={3}
                  value={form.bio}
                  onChange={(event) => changeForm("bio", event.target.value)}
                  placeholder="Short team profile"
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Social links" hint="Platform | URL per line">
                <Textarea
                  rows={3}
                  value={form.socialLinks}
                  onChange={(event) =>
                    changeForm("socialLinks", event.target.value)
                  }
                  placeholder={
                    "LinkedIn | https://linkedin.com/in/name\nWebsite | https://example.com"
                  }
                />
              </Field>
            </div>
          </div>

          <div className="mt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3 py-2 text-[13px] font-medium text-[#17211F]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) =>
                  changeForm("isFeatured", event.target.checked)
                }
                className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
              />
              <Star className="h-3.5 w-3.5 text-[#9A5209]" />
              Featured member
            </label>
          </div>
        </form>

        <StickySaveBar
          dirty={dirty || !isEditing}
          saving={saving}
          onSave={handleSubmit}
          onCancel={onClose}
          saveLabel={isEditing ? "Save member" : "Add member"}
          cancelLabel="Cancel"
          dirtyLabel={isEditing ? "Unsaved changes" : "New team member"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

export default function TeamPage() {
  const [members, setMembers] = useState([]);
  const [counts, setCounts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ total: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingMember, setEditingMember] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  const countMap = useMemo(
    () =>
      counts.reduce((acc, item) => {
        acc[item.label] = item.value;
        return acc;
      }, {}),
    [counts]
  );

  const featuredCount = useMemo(
    () => members.filter((member) => member.isFeatured).length,
    [members]
  );

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (status !== "all") params.set("status", status);

      const response = await apiRequest(`/team?${params.toString()}`);
      setMembers(Array.isArray(response.data) ? response.data : []);
      setCounts(Array.isArray(response.counts) ? response.counts : []);
      setDepartments(
        Array.isArray(response.departments) ? response.departments : []
      );
      setPagination(response.pagination || { total: 0 });
    } catch (err) {
      setError(err.message || "Unable to load team members");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchMembers, 250);
    return () => window.clearTimeout(timeout);
  }, [fetchMembers]);

  const openCreate = () => {
    setEditingMember(null);
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditingMember(member);
    setModalOpen(true);
  };

  const closeModal = () => {
    setEditingMember(null);
    setModalOpen(false);
  };

  const buildPayload = (form) => ({
    name: form.name,
    email: form.email,
    phone: form.phone,
    designation: form.designation,
    department: form.department,
    bio: form.bio,
    avatar: form.avatar,
    skills: form.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),
    order: Number(form.order || 0),
    isFeatured: form.isFeatured,
    status: form.status,
    socialLinks: parseSocialLinks(form.socialLinks),
  });

  const submitMember = async (form) => {
    try {
      setSaving(true);
      setError("");

      if (editingMember) {
        const response = await apiRequest(`/team/${editingMember._id}`, {
          method: "PATCH",
          body: JSON.stringify(buildPayload(form)),
        });
        setMembers((current) =>
          current.map((member) =>
            member._id === editingMember._id ? response.data || member : member
          )
        );
        toast.success("Team member updated");
      } else {
        const response = await apiRequest("/team", {
          method: "POST",
          body: JSON.stringify(buildPayload(form)),
        });
        setMembers((current) => [response.data, ...current].filter(Boolean));
        toast.success("Team member added");
      }

      closeModal();
      fetchMembers();
    } catch (err) {
      const msg = err.message || "Unable to save team member";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError("");
      await apiRequest(`/team/${deleteTarget._id}`, { method: "DELETE" });
      setMembers((current) =>
        current.filter((item) => item._id !== deleteTarget._id)
      );
      toast.success(`${deleteTarget.name} removed`);
      setDeleteTarget(null);
      fetchMembers();
    } catch (err) {
      const message = err.message || "Unable to delete team member";
      setError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "member",
        header: "Member",
        cellClassName: "min-w-[260px]",
        render: (member) => (
          <div className="flex items-center gap-3">
            <MemberAvatar member={member} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-semibold text-[#17211F]">{member.name}</p>
                {member.isFeatured ? (
                  <StatusBadge variant="warning" label="Featured" />
                ) : null}
              </div>
              <p className="text-[12px] text-[#5C6865]">{member.designation}</p>
              <p className="text-[11px] text-[#76827F]">
                {member.email || "No email"}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "department",
        header: "Department",
        cellClassName: "text-[13px] font-medium text-[#17211F]",
        render: (member) => member.department || "General",
      },
      {
        key: "skills",
        header: "Skills",
        render: (member) => (
          <div className="flex max-w-[240px] flex-wrap gap-1">
            {(member.skills || []).slice(0, 4).map((skill) => (
              <span
                key={skill}
                className="rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] px-1.5 py-0.5 text-[11px] font-medium text-[#5C6865]"
              >
                {skill}
              </span>
            ))}
            {!member.skills?.length ? (
              <span className="text-[12px] text-[#76827F]">No skills</span>
            ) : null}
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (member) => (
          <StatusBadge
            variant={member.status === "active" ? "success" : "neutral"}
            label={member.status}
            dot
          />
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        cellClassName: "whitespace-nowrap text-[13px] text-[#5C6865] tabular-nums",
        render: (member) => formatDate(member.createdAt),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (member) => (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openEdit(member)}
              aria-label={`Edit ${member.name}`}
              title="Edit team member"
              className="h-8 w-8 p-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(member)}
              aria-label={`Delete ${member.name}`}
              title="Delete team member"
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
    <Frame>
      <PageHeader
        title="Team Members"
        description="Manage public team profiles, departments, ordering, and featured members."
        meta={`${pagination.total || 0} members`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={fetchMembers}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openCreate}
            >
              <Plus className="h-4 w-4" />
              Add member
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Total members", pagination.total || 0, "Public directory"],
              ["Active", countMap.active || 0, "Shown on website"],
              ["Featured", featuredCount, "Highlighted profiles"],
              ["Inactive", countMap.inactive || 0, "Hidden from public"],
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
          title="Directory"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                {STATUS_OPTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setStatus(item);
                      setPage(1);
                    }}
                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                      status === item
                        ? "border border-[#E4E7E5] bg-[#FFFFFF] text-[#17211F]"
                        : "border border-transparent text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search team..."
                  className="pl-9"
                />
              </div>
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={members}
            loading={loading}
            error={error}
            onRetry={fetchMembers}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            pagination={{
              page: pagination.page || page,
              totalPages: pagination.totalPages || 1,
              total: pagination.total || 0,
              limit: pagination.limit || 20,
              itemLabel: "team members",
              onPageChange: setPage,
            }}
            emptyProps={{
              icon: Users,
              title: "No team members found",
              description: "Add a public team member profile or adjust your filters.",
              action: (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={openCreate}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add member
                </Button>
              ),
            }}
          />
        </Panel>

        {modalOpen ? (
          <TeamModal
            key={editingMember?._id || "new-member"}
            member={editingMember}
            departments={departments}
            saving={saving}
            onClose={closeModal}
            onSubmit={submitMember}
          />
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete team member"
          description={`Permanently delete "${deleteTarget?.name}"? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </Frame>
  );
}