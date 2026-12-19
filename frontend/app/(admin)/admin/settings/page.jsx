"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe2,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { API_BASE_URL, apiRequest, formatDate } from "@/components/admin/api";
import {
  Button,
  ErrorState,
  MetricStripSkeleton,
  PageHeader,
  Panel,
  SkeletonBlock,
  StatusBadge,
  StickySaveBar,
} from "@/components/admin/ui";

const DEFAULT_PREFS = {
  compactTables: false,
  emailAlerts: true,
  securityAlerts: true,
  dashboardAutoRefresh: true,
};

const QUICK_LINKS = [
  { label: "SEO & Analytics", href: "/admin/settings/seo", icon: Globe2 },
  { label: "Redirects", href: "/admin/settings/redirects", icon: ArrowLeftRight },
  { label: "Dashboard", href: "/admin/dashboard", icon: BarChart3 },
  { label: "Comments", href: "/admin/comments", icon: Bell },
  { label: "Content Decay", href: "/admin/content-decay", icon: Activity },
  { label: "Media Library", href: "/admin/media", icon: Database },
];

function ApiStatusBadge({ status }) {
  if (status === "online") {
    return <StatusBadge variant="success" label="Online" dot />;
  }
  if (status === "checking") {
    return <StatusBadge variant="info" label="Checking" dot />;
  }
  return <StatusBadge variant="danger" label="Offline" dot />;
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-4 py-3">
      <div>
        <p className="text-[13px] font-semibold text-[#17211F]">{label}</p>
        <p className="mt-0.5 text-[12px] text-[#5C6865]">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
        aria-label={label}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked
            ? "border-[#0F5E63] bg-[#0F5E63]"
            : "border-[#CFD5D2] bg-[#E4E7E5]"
        }`}
      >
        <span
          className={`absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-[#FFFFFF] shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [profile, setProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [savedPrefs, setSavedPrefs] = useState(DEFAULT_PREFS);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [apiStatus, setApiStatus] = useState("checking");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setApiStatus("checking");
    try {
      const saved = window.localStorage.getItem("kraviona_admin_settings");
      if (saved) {
        const parsed = { ...DEFAULT_PREFS, ...JSON.parse(saved) };
        setSavedPrefs(parsed);
        setPrefs(parsed);
      }
      const [me, dashboard] = await Promise.all([
        apiRequest("/me"),
        apiRequest("/analytics/dashboard"),
      ]);
      setProfile(me.data || null);
      setAnalytics(dashboard.data || null);
      setApiStatus("online");
    } catch (err) {
      setApiStatus("offline");
      setError(err.message || "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(load, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const dirty = useMemo(
    () => JSON.stringify(prefs) !== JSON.stringify(savedPrefs),
    [prefs, savedPrefs]
  );

  const profileName = useMemo(
    () => profile?.name || profile?.username || "Admin",
    [profile]
  );

  const update = (key, value) =>
    setPrefs((previous) => ({ ...previous, [key]: value }));

  const handleSavePrefs = () => {
    setSaving(true);
    try {
      window.localStorage.setItem("kraviona_admin_settings", JSON.stringify(prefs));
      setSavedPrefs(prefs);
      toast.success("Workspace preferences saved");
    } catch {
      toast.error("Could not save preferences to browser storage");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelPrefs = () => {
    setPrefs(savedPrefs);
  };

  return (
    <Frame>
      <PageHeader
        title="Settings"
        description="Admin workspace preferences, backend connection health, and quick navigation."
        actions={
          <div className="flex items-center gap-2.5">
            <ApiStatusBadge status={apiStatus} />
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={load}
              disabled={loading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh status
            </Button>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        {error && !profile ? (
          <ErrorState
            title="Settings unavailable"
            description={error}
            onRetry={load}
          />
        ) : loading && !profile ? (
          <div className="space-y-4">
            <MetricStripSkeleton count={4} />
            <SkeletonBlock className="h-[320px] w-full" />
          </div>
        ) : (
          <>
            {error ? (
              <div className="rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-[13px] font-medium text-[#9A5209]">
                {error}
              </div>
            ) : null}

            <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
              <div className="grid grid-cols-1 divide-y divide-[#E4E7E5] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                <div className="px-4 py-3.5">
                  <div className="text-[11px] font-medium text-[#5C6865]">
                    API status
                  </div>
                  <div className="mt-1 text-[18px] font-semibold capitalize text-[#17211F]">
                    {apiStatus === "online" ? "Connected" : apiStatus}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#76827F]">
                    Authenticated backend session
                  </div>
                </div>

                <div className="px-4 py-3.5">
                  <div className="text-[11px] font-medium text-[#5C6865]">
                    Current account
                  </div>
                  <div className="mt-1 truncate text-[18px] font-semibold text-[#17211F]">
                    {profileName}
                  </div>
                  <div className="mt-0.5 text-[11px] capitalize text-[#76827F]">
                    {profile?.role ? `Role: ${profile.role.replace("_", " ")}` : "Admin session"}
                  </div>
                </div>

                <div className="px-4 py-3.5">
                  <div className="text-[11px] font-medium text-[#5C6865]">
                    Posts tracked
                  </div>
                  <div className="mt-1 text-[18px] font-semibold text-[#17211F] tabular-nums">
                    {analytics?.summary?.postsTotal ?? "—"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#76827F]">
                    Total articles in CMS
                  </div>
                </div>

                <div className="px-4 py-3.5">
                  <div className="text-[11px] font-medium text-[#5C6865]">
                    Last analytics sync
                  </div>
                  <div className="mt-1 text-[18px] font-semibold text-[#17211F] tabular-nums">
                    {analytics?.generatedAt
                      ? new Date(analytics.generatedAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#76827F]">
                    {analytics?.generatedAt ? formatDate(analytics.generatedAt) : "Not synced yet"}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">
              <Panel
                title="Workspace preferences"
                meta="Stored in this browser"
                className="overflow-visible"
                bodyClassName="space-y-3"
              >
                <ToggleRow
                  label="Compact tables"
                  description="Use denser row spacing when viewing CMS tables."
                  checked={prefs.compactTables}
                  onChange={(value) => update("compactTables", value)}
                />
                <ToggleRow
                  label="Email alerts"
                  description="Keep lead, message, and subscriber notifications enabled."
                  checked={prefs.emailAlerts}
                  onChange={(value) => update("emailAlerts", value)}
                />
                <ToggleRow
                  label="Security alerts"
                  description="Highlight sign-in and moderation notices."
                  checked={prefs.securityAlerts}
                  onChange={(value) => update("securityAlerts", value)}
                />
                <ToggleRow
                  label="Dashboard auto refresh"
                  description="Allow overview metrics to refresh while the dashboard is open."
                  checked={prefs.dashboardAutoRefresh}
                  onChange={(value) => update("dashboardAutoRefresh", value)}
                />

                <div className="pt-2">
                  <StickySaveBar
                    dirty={dirty}
                    saving={saving}
                    onSave={handleSavePrefs}
                    onCancel={handleCancelPrefs}
                    saveLabel="Save preferences"
                    cancelLabel="Discard"
                  />
                </div>
              </Panel>

              <Panel
                title="Security & quick access"
                meta="Protected session"
                bodyClassName="space-y-3"
              >
                <div className="flex items-center justify-between gap-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#17211F]">
                      API connection
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[12px] text-[#5C6865]">
                      {API_BASE_URL.replace(/^https?:\/\//, "")}
                    </p>
                  </div>
                  <ApiStatusBadge status={apiStatus} />
                </div>

                <div className="flex items-center gap-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-4 py-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#156E3F]" />
                  <div>
                    <p className="text-[13px] font-semibold text-[#17211F]">
                      Protected session
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#5C6865]">
                      Access is validated by admin cookie authentication.
                    </p>
                  </div>
                </div>

                <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6865]">
                    Quick links
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {QUICK_LINKS.map(({ label, href, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        className="flex items-center justify-between rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] px-3 py-2 text-[12px] font-medium text-[#17211F] transition-colors hover:border-[#0F5E63] hover:text-[#0F5E63]"
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-[#5C6865]" />
                          {label}
                        </span>
                        <ExternalLink className="h-3 w-3 text-[#76827F]" />
                      </Link>
                    ))}
                  </div>
                </div>
              </Panel>
            </div>
          </>
        )}
      </div>
    </Frame>
  );
}