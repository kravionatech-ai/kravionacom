"use client";

import { useEffect, useMemo, useState } from "react";
import { Contact, Mail, Pencil, ShieldCheck, X } from "lucide-react";
import { toast } from "react-toastify";
import { apiRequest, formatDate } from "@/components/admin/api";
import AvatarPicker from "@/components/admin/AvatarPicker";
import CompanyIdCard from "@/components/admin/CompanyIdCard";
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Panel,
  SkeletonBlock,
  StatusBadge,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const formFromUser = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  username: user?.username || "",
  phone: user?.phone || "",
  avatar: user?.avatar || "",
  jobTitle: user?.profile?.jobTitle || "",
  bio: user?.profile?.bio || "",
  password: "",
  currentPassword: "",
  confirmation: "",
});

function Detail({ label, value, className = "", valueClassName = "" }) {
  return (
    <div
      className={`rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3.5 py-2.5 ${className}`}
    >
      <dt className="text-[11px] font-medium text-[#5C6865]">{label}</dt>
      <dd
        className={`mt-1 break-words text-[13px] font-medium text-[#17211F] ${valueClassName}`}
      >
        {value || "—"}
      </dd>
    </div>
  );
}

export default function AccountPage() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState(formFromUser(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [error, setError] = useState("");

  const loadAccount = () => {
    setLoading(true);
    setError("");
    apiRequest("/me")
      .then((result) => {
        setUser(result.data || null);
        setForm(formFromUser(result.data));
      })
      .catch((err) => setError(err.message || "Unable to load account details."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const id = window.setTimeout(loadAccount, 0);
    return () => window.clearTimeout(id);
  }, []);

  const initialForm = useMemo(() => formFromUser(user), [user]);
  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialForm),
    [form, initialForm]
  );

  const initials = useMemo(
    () => (user?.name || "Admin").slice(0, 2).toUpperCase(),
    [user?.name]
  );

  const setValue = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const cancelEditing = () => {
    setForm(formFromUser(user));
    setEditing(false);
  };

  const save = async (event) => {
    if (event) event.preventDefault();
    if (form.password !== form.confirmation) return toast.error("New passwords must match.");
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        username: form.username,
        phone: form.phone,
        avatar: form.avatar,
        profile: { jobTitle: form.jobTitle, bio: form.bio },
      };
      if (form.currentPassword) payload.currentPassword = form.currentPassword;
      if (form.password) payload.password = form.password;
      const response = await apiRequest("/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setUser(response.data);
      setForm(formFromUser(response.data));
      setEditing(false);
      toast.success(response.message || "Account updated");
    } catch (err) {
      toast.error(err.message || "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="My Account"
        description="Manage your personal profile, sign-in details, and company ID card."
        actions={
          !loading && user ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setIdCardOpen(true)}
              >
                <Contact className="h-4 w-4" />
                View ID card
              </Button>
              <Button
                type="button"
                variant={editing ? "secondary" : "primary"}
                size="md"
                onClick={() => (editing ? cancelEditing() : setEditing(true))}
              >
                {editing ? (
                  <>
                    <X className="h-4 w-4" />
                    Cancel
                  </>
                ) : (
                  <>
                    <Pencil className="h-4 w-4" />
                    Edit profile &amp; sign-in
                  </>
                )}
              </Button>
            </>
          ) : null
        }
      />

      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        {loading ? (
          <SkeletonBlock className="h-[380px] w-full" />
        ) : error ? (
          <ErrorState
            title="Profile unavailable"
            description={error}
            onRetry={loadAccount}
          />
        ) : !user ? (
          <Panel>
            <EmptyState
              title="Account unavailable"
              description="Your account details are not available yet."
            />
          </Panel>
        ) : editing ? (
          <form onSubmit={save} className="space-y-5">
            <Panel
              title="Edit account details"
              meta="Update your name, contact details and profile photo."
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Full name" required>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setValue("name", e.target.value)}
                  />
                </Field>
                <Field label="Email" required>
                  <Input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setValue("email", e.target.value)}
                  />
                </Field>
                <Field label="Username" required>
                  <Input
                    required
                    value={form.username}
                    onChange={(e) => setValue("username", e.target.value)}
                  />
                </Field>
                <Field label="Phone" required>
                  <Input
                    required
                    value={form.phone}
                    onChange={(e) => setValue("phone", e.target.value)}
                  />
                </Field>
                <div className="md:col-span-2">
                  {user.role === "admin" ? <AvatarPicker
                    label="Profile image"
                    name={form.name}
                    value={form.avatar}
                    onChange={(value) => setValue("avatar", value)}
                  /> : <Field label="Profile photo URL"><Input type="url" value={form.avatar} onChange={(event) => setValue("avatar", event.target.value)} /></Field>}
                </div>
                <Field label="Job title">
                  <Input
                    value={form.jobTitle}
                    onChange={(e) => setValue("jobTitle", e.target.value)}
                    placeholder="e.g. Content Editor"
                  />
                </Field>
                <Field label="Short bio" className="md:col-span-2">
                  <Textarea
                    value={form.bio}
                    onChange={(e) => setValue("bio", e.target.value)}
                    rows={3}
                    placeholder="Tell your team about your role..."
                  />
                </Field>
              </div>
            </Panel>

            <Panel title="Sign-in security" meta="Confirm your current password to change your email or password.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Current password" className="sm:col-span-2">
                  <Input type="password" autoComplete="current-password" required={Boolean(form.password || form.email !== user.email)} value={form.currentPassword} onChange={(e) => setValue("currentPassword", e.target.value)} />
                </Field>
                <Field label="New password" hint="8+ characters with uppercase, lowercase, a number and one of @$!%*?&">
                  <Input type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={(e) => setValue("password", e.target.value)} />
                </Field>
                <Field label="Confirm new password">
                  <Input type="password" autoComplete="new-password" required={Boolean(form.password)} value={form.confirmation} onChange={(e) => setValue("confirmation", e.target.value)} />
                </Field>
              </div>
            </Panel>
            <StickySaveBar
              dirty={dirty}
              saving={saving}
              onSave={(event) => event.currentTarget.closest("form").requestSubmit()}
              onCancel={cancelEditing}
              saveLabel="Save changes"
              cancelLabel="Discard"
            />
          </form>
        ) : (
          <Panel bodyClassName="p-0">
            <div className="flex flex-col gap-4 border-b border-[#E4E7E5] bg-[#F7F8F7] p-5 sm:flex-row sm:items-center">
              <div className="shrink-0">
                {user.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatar}
                    alt={`${user.name} avatar`}
                    className="h-20 w-20 rounded-[8px] border border-[#E4E7E5] object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-[8px] border border-[#E4E7E5] bg-[#EBF4F4] text-[22px] font-semibold text-[#0F5E63]">
                    {initials}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-[18px] font-semibold text-[#17211F]">
                  {user.name}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#5C6865]">
                  <Mail className="h-3.5 w-3.5" />
                  {user.email}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <StatusBadge
                    variant="info"
                    label={user.role?.replace("_", " ")}
                  />
                  <StatusBadge variant="success" label="Active account" dot />
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
              <Detail
                label="Account ID"
                value={user._id || user.id}
                className="sm:col-span-2"
                valueClassName="font-mono text-[12px]"
              />
              <Detail label="Username" value={`@${user.username}`} />
              <Detail label="Phone" value={user.phone} />
              <Detail label="Job title" value={user.profile?.jobTitle} />
              <Detail label="Joined" value={formatDate(user.createdAt)} />
              <Detail
                label="Last login"
                value={formatDate(user.lastLoginAt, "—")}
              />
              <Detail label="Security" value="Password protected" />
            </dl>

            {user.profile?.bio ? (
              <div className="mx-5 mb-5 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6865]">
                  About
                </p>
                <p className="mt-1 text-[13px] leading-6 text-[#17211F]">
                  {user.profile.bio}
                </p>
              </div>
            ) : null}

            <div className="flex items-center gap-2 border-t border-[#E4E7E5] px-5 py-3 text-[12px] text-[#5C6865]">
              <ShieldCheck className="h-4 w-4 text-[#0F5E63]" />
              <span>Only your own profile details can be edited from this page.</span>
            </div>
          </Panel>
        )}

        <CompanyIdCard
          open={idCardOpen}
          onClose={() => setIdCardOpen(false)}
          user={user}
        />
      </div>
    </>
  );
}