"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatDate } from "@/components/admin/api";
import { Button, DataTable, PageHeader, StatusBadge } from "@/components/admin/ui";

export default function LoginHistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(() => {
    setLoading(true);
    setError("");
    apiRequest("/login-history?limit=100")
      .then((result) => setHistory(result.data || []))
      .catch((err) => setError(err.message || "Unable to load login history"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const id = window.setTimeout(loadHistory, 0);
    return () => window.clearTimeout(id);
  }, [loadHistory]);

  const columns = useMemo(
    () => [
      {
        key: "account",
        header: "Account",
        cellClassName: "min-w-[240px]",
        render: (item) => (
          <div className="flex items-center gap-2.5">
            {item.user?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.user.avatar}
                alt=""
                className="h-8 w-8 shrink-0 rounded-[6px] border border-[#E4E7E5] object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[11px] font-semibold text-[#0F5E63]">
                {item.user?.name?.slice(0, 2).toUpperCase() || "--"}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#17211F]">
                {item.user?.name || "—"}
              </p>
              <p className="truncate text-[12px] text-[#5C6865]">
                {item.user?.email || ""}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "createdAt",
        header: "Date & time",
        cellClassName: "whitespace-nowrap text-[13px] text-[#5C6865] tabular-nums",
        render: (item) => (
          <span>
            {formatDate(item.createdAt)}{" "}
            <span className="text-[#76827F]">
              {new Date(item.createdAt).toLocaleTimeString()}
            </span>
          </span>
        ),
      },
      {
        key: "ipAddress",
        header: "IP address",
        cellClassName: "font-mono text-[12px] text-[#17211F] tabular-nums",
        render: (item) => item.ipAddress || "—",
      },
      {
        key: "method",
        header: "Method",
        render: (item) => (
          <StatusBadge variant="info" label={item.method || "login"} />
        ),
      },
    ],
    []
  );

  return (
    <Frame>
      <PageHeader
        title="Login History"
        description="Super admins see all activity; other roles see only their own sign-ins."
        meta={`${history.length} events`}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={loadHistory}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <DataTable
          columns={columns}
          rows={history}
          loading={loading}
          error={error}
          onRetry={loadHistory}
          stickyFirst
          stickyLast={false}
          emptyProps={{
            icon: ShieldCheck,
            title: "No login activity found",
            description: "New successful sign-ins will appear here.",
          }}
        />
      </div>
    </Frame>
  );
}