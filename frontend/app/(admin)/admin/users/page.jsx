"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, Plus, RefreshCw, Search, Trash2, Users, X } from "lucide-react";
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

const ROLES = ["super_admin", "admin", "editor", "viewer", "user"];
const STATUS_OPTIONS = ["all", "active", "inactive"];

const EMPTY_USER = {
  name: "",
  email: "",
  username: "",
  phone: "",
  password: "",
  role: "viewer",
  avatar: "",
  isActive: true,
  isVerified: true,
  jobTitle: "",
  department: "General",
  bio: "",
};

const ROLE_VARIANT = {
  super_admin: "danger",
  admin: "info",
  editor: "info",
  viewer: "neutral",
  user: "success",
};

function initials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "US"
  );
}

function buildUserForm(user = null) {
  if (!user || !user._id) return { ...EMPTY_USER };
  return {
    name: user.name || "",
    email: user.email || "",
    username: user.username || "",
    phone: user.phone || "",
    password: "",
    role: user.role || "viewer",
    avatar: user.avatar || "",
    isActive: user.isActive ?? true,
    isVerified: user.isVerified ?? true,
    jobTitle: user.profile?.jobTitle || "",
    department: user.profile?.department || "General",
    bio: user.profile?.bio || "",
  };
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
        checked
          ? "border-[#BBF7D0] bg-[#ECFDF3] text-[#156E3F]"
          : "border-[#E4E7E5] bg-[#F7F8F7] text-[#5C6865]"
      }`}
      aria-pressed={checked}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          checked ? "bg-[#156E3F]" : "bg-[#76827F]"
        }`}
      />
      {label}
    </button>
  );
}

function UserModal({ user, departments, saving, onClose, onSubmit }) {
  const initialSnapshot = useMemo(() => buildUserForm(user), [user]);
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

  const isEditing = Boolean(user?._id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5 sm:px-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Admin Access
            </p>
            <h2
              id="user-modal-title"
              className="mt-0.5 text-[16px] font-semibold text-[#17211F]"
            >
              {isEditing ? "Edit user" : "Create user"}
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
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 sm:px-6"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" required>
              <Input
                value={form.name}
                onChange={(event) => changeForm("name", event.target.value)}
                placeholder="Amar Kumar"
                required
              />
            </Field>
            <Field label="Email" required>
              <Input
                type="email"
                value={form.email}
                onChange={(event) => changeForm("email", event.target.value)}
                placeholder="admin@example.com"
                required
              />
            </Field>
            <Field label="Username" required>
              <Input
                value={form.username}
                onChange={(event) => changeForm("username", event.target.value)}
                placeholder="amar_admin"
                required
              />
            </Field>
            <Field label="Phone" required>
              <Input
                value={form.phone}
                onChange={(event) => changeForm("phone", event.target.value)}
                placeholder="+91 9608553167"
                required
              />
            </Field>
            <Field
              label={isEditing ? "New password" : "Password"}
              required={!isEditing}
            >
              <Input
                type="password"
                value={form.password}
                onChange={(event) => changeForm("password", event.target.value)}
                placeholder={isEditing ? "Leave blank to keep old" : "Admin@1234"}
                required={!isEditing}
              />
            </Field>
            <Field
              label="Role"
              hint="Independent from public Team profiles"
            >
              <Select
                value={form.role}
                onChange={(event) => changeForm("role", event.target.value)}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Job title">
              <Input
                value={form.jobTitle}
                onChange={(event) => changeForm("jobTitle", event.target.value)}
                placeholder="Content Manager"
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
            <AvatarPicker
              label="Profile image"
              name={form.name}
              value={form.avatar}
              onChange={(value) => changeForm("avatar", value)}
            />
            <div className="md:col-span-2">
              <Field label="Bio">
                <Textarea
                  rows={3}
                  value={form.bio}
                  onChange={(event) => changeForm("bio", event.target.value)}
                  placeholder="Short profile note"
                />
              </Field>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <Toggle
              checked={form.isActive}
              onChange={(value) => changeForm("isActive", value)}
              label="Active account"
            />
            <Toggle
              checked={form.isVerified}
              onChange={(value) => changeForm("isVerified", value)}
              label="Verified"
            />
          </div>
        </form>

        <StickySaveBar
          dirty={dirty || !isEditing}
          saving={saving}
          onSave={handleSubmit}
          onCancel={onClose}
          saveLabel={isEditing ? "Save user" : "Create user"}
          cancelLabel="Cancel"
          dirtyLabel={isEditing ? "Unsaved changes" : "New admin user"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ total: 0 });
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingUser, setEditingUser] = useState(null);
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

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (role !== "all") params.set("role", role);
      if (status !== "all") params.set("status", status);

      const response = await apiRequest(`/users?${params.toString()}`);
      setUsers(Array.isArray(response.data) ? response.data : []);
      setCounts(Array.isArray(response.counts) ? response.counts : []);
      setDepartments(
        Array.isArray(response.departments) ? response.departments : []
      );
      setPagination(response.pagination || { total: 0 });
    } catch (err) {
      setError(err.message || "Unable to load users");
    } finally {
      setLoading(false);
    }
  }, [page, role, search, status]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchUsers, 250);
    return () => window.clearTimeout(timeout);
  }, [fetchUsers]);

  const openCreate = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const closeModal = () => {
    setEditingUser(null);
    setModalOpen(false);
  };

  const submitUser = async (form) => {
    try {
      setSaving(true);
      setError("");

      const payload = {
        name: form.name,
        email: form.email,
        username: form.username,
        phone: form.phone,
        role: form.role,
        avatar: form.avatar,
        isActive: form.isActive,
        isVerified: form.isVerified,
        profile: {
          jobTitle: form.jobTitle,
          department: form.department,
          bio: form.bio,
        },
      };

      if (form.password) payload.password = form.password;

      if (editingUser) {
        const response = await apiRequest(`/users/${editingUser._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setUsers((current) =>
          current.map((user) =>
            user._id === editingUser._id ? response.data || user : user
          )
        );
        toast.success("User updated");
      } else {
        const response = await apiRequest("/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setUsers((current) => [response.data, ...current].filter(Boolean));
        toast.success("User created");
      }

      closeModal();
      fetchUsers();
    } catch (err) {
      const message = err.message || "Unable to save user";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError("");
      await apiRequest(`/users/${deleteTarget._id}`, { method: "DELETE" });
      setUsers((current) =>
        current.filter((item) => item._id !== deleteTarget._id)
      );
      toast.success(`${deleteTarget.name} removed`);
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      const message = err.message || "Unable to delete user";
      setError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "user",
        header: "User",
        cellClassName: "min-w-[260px]",
        render: (user) => (
          <div className="flex items-center gap-3">
            {user.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatar}
                alt={`${user.name} avatar`}
                className="h-9 w-9 shrink-0 rounded-[6px] border border-[#E4E7E5] object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[12px] font-semibold text-[#0F5E63]">
                {initials(user.name)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#17211F]">{user.name}</p>
              <p className="truncate text-[12px] text-[#5C6865]">
                {user.email} · @{user.username}
              </p>
              {user.profile?.jobTitle ? (
                <p className="text-[11px] text-[#76827F]">
                  {user.profile.jobTitle}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "role",
        header: "Role",
        render: (user) => (
          <StatusBadge
            variant={ROLE_VARIANT[user.role] || "neutral"}
            label={(user.role || "user").replace("_", " ")}
          />
        ),
      },
      {
        key: "department",
        header: "Department",
        cellClassName: "text-[13px] font-medium text-[#17211F]",
        render: (user) => user.profile?.department || "General",
      },
      {
        key: "status",
        header: "Status",
        render: (user) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge
              variant={user.isActive ? "success" : "danger"}
              label={user.isActive ? "Active" : "Inactive"}
              dot
            />
            <StatusBadge
              variant={user.isVerified ? "info" : "warning"}
              label={user.isVerified ? "Verified" : "Unverified"}
            />
          </div>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (user) => formatDate(user.createdAt),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (user) => (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openEdit(user)}
              aria-label={`Edit ${user.name}`}
              title="Edit user"
              className="h-8 w-8 p-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(user)}
              aria-label={`Delete ${user.name}`}
              title="Delete user"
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
        title="Users & Admins"
        description="Manage admin panel accounts, roles, verification, and access status."
        meta={`${pagination.total || 0} users`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={fetchUsers}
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
              onClick={openCreate}
            >
              <Plus className="h-4 w-4" />
              Add user
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Total users", pagination.total || 0, "All accounts"],
              [
                "Admins",
                (countMap.admin || 0) + (countMap.super_admin || 0),
                "Super admin & admin",
              ],
              ["Editors", countMap.editor || 0, "Content contributors"],
              ["Viewers", countMap.viewer || 0, "Read-only seats"],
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
          title="Accounts"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                {["all", ...ROLES].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setRole(item);
                      setPage(1);
                    }}
                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                      role === item
                        ? "border border-[#E4E7E5] bg-[#FFFFFF] text-[#17211F]"
                        : "border border-transparent text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    {item.replace("_", " ")}
                  </button>
                ))}
              </div>

              <Select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="w-auto min-w-[116px] capitalize"
              >
                {STATUS_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>

              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search users..."
                  className="pl-9"
                />
              </div>
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={users}
            loading={loading}
            error={error}
            onRetry={fetchUsers}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            pagination={{
              page: pagination.page || page,
              totalPages: pagination.totalPages || 1,
              total: pagination.total || 0,
              limit: pagination.limit || 20,
              itemLabel: "users",
              onPageChange: setPage,
            }}
            emptyProps={{
              icon: Users,
              title: "No users found",
              description: "Create an admin user or adjust the role/status filter.",
              action: (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={openCreate}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add user
                </Button>
              ),
            }}
          />
        </Panel>

        {modalOpen ? (
          <UserModal
            key={editingUser?._id || "new-user"}
            user={editingUser}
            departments={departments}
            saving={saving}
            onClose={closeModal}
            onSubmit={submitUser}
          />
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete user"
          description={`"${deleteTarget?.name}" will be permanently removed from the admin panel.`}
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