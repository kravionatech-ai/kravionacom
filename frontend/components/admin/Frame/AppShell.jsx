"use client";

import NextImage from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  CornerDownLeft,
  Inbox,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import Sidebar, { NAV_GROUPS, isNavItemActive } from "./Sidebar";
import {
  apiRequest,
  apiUrl,
  clearClientAuthCookies,
  refreshAuthSession,
} from "@/components/admin/api";

const COMMANDS = [
  { href: "/admin/dashboard", label: "Dashboard", section: "Content", hint: "Workspace metrics & recent activity" },
  { href: "/admin/planner", label: "Content Planner", section: "Content", hint: "Editorial calendar & schedules" },
  { href: "/admin/planner/tracker", label: "Content Tracker", section: "Content", hint: "Track planned items & statuses" },
  { href: "/admin/planner/keywords", label: "Keywords & Clusters", section: "Content", hint: "Keyword research & mapping" },
  { href: "/admin/planner/seo-queue", label: "SEO Fix Queue", section: "Content", hint: "Pending technical SEO fixes" },
  { href: "/admin/blog", label: "All Posts", section: "Content", hint: "Manage blog & news posts" },
  { href: "/admin/blog/new", label: "Write Post", section: "Content", hint: "Create and publish a new article" },
  { href: "/admin/category", label: "Categories", section: "Content", hint: "Organize post categories", superAdminOnly: true },
  { href: "/admin/media", label: "Media Library", section: "Content", hint: "Images, videos & documents" },
  { href: "/admin/content-decay", label: "Content Refresh", section: "Content", hint: "Identify stale posts and content decay" },
  { href: "/admin/pages", label: "Website Pages", section: "Website", hint: "Manage public site pages & metadata" },
  { href: "/admin/settings/seo", label: "SEO & Analytics", section: "Website", hint: "robots.txt, sitemap, llms.txt, GSC, GA4, AdSense & tags", superAdminOnly: true },
  { href: "/admin/events", label: "Events & Offers", section: "Website", hint: "Popups, banners & promotions" },
  { href: "/admin/services", label: "Services", section: "Website", hint: "Manage service offerings" },
  { href: "/admin/portfolio", label: "Case Studies", section: "Website", hint: "Manage portfolio & client projects" },
  { href: "/admin/careers", label: "Careers", section: "Website", hint: "Open roles & job listings" },
  { href: "/admin/team", label: "Team Members", section: "Website", hint: "Team directory & profiles", superAdminOnly: true },
  { href: "/admin/leads", label: "Sales Leads", section: "Inbox & Audience", hint: "Sales pipeline & inquiries", superAdminOnly: true },
  { href: "/admin/messages", label: "Email & Inbox", section: "Inbox & Audience", hint: "Customer inbox & email logs", superAdminOnly: true },
  { href: "/admin/chatbot-logs", label: "Chat Transcripts", section: "Inbox & Audience", hint: "AI chatbot logs, visitor queries & citations" },
  { href: "/admin/newsletters", label: "Subscribers", section: "Inbox & Audience", hint: "Audience & newsletter subscribers", superAdminOnly: true },
  { href: "/admin/comments", label: "Comments", section: "Inbox & Audience", hint: "Comment moderation & approvals", superAdminOnly: true },
  { href: "/admin/users", label: "Admin Users", section: "Administration", hint: "Manage admin accounts & roles", superAdminOnly: true },
  { href: "/admin/login-history", label: "Login Activity", section: "Administration", hint: "Audit sign-in history" },
  { href: "/admin/settings", label: "General Settings", section: "Administration", hint: "Workspace preferences", superAdminOnly: true },
  { href: "/admin/settings/redirects", label: "URL Redirects", section: "Administration", hint: "301/302 URL redirect rules", superAdminOnly: true },
  { href: "/admin/account", label: "My Profile", section: "Administration", hint: "Account & password settings" },
];

const EXTRA_BREADCRUMBS = [
  { prefix: "/admin/blog/edit/", section: "Content", label: "Edit Post", parent: { href: "/admin/blog", label: "All Posts" } },
  { prefix: "/admin/blog/view/", section: "Content", label: "Preview Post", parent: { href: "/admin/blog", label: "All Posts" } },
  { prefix: "/admin/events/new", section: "Website", label: "New Event", parent: { href: "/admin/events", label: "Events & Offers" } },
  { prefix: "/admin/events/", section: "Website", label: "Edit Event", parent: { href: "/admin/events", label: "Events & Offers" } },
  { prefix: "/admin/media/new", section: "Content", label: "Upload Media", parent: { href: "/admin/media", label: "Media Library" } },
  { prefix: "/admin/category/new", section: "Content", label: "New Category", parent: { href: "/admin/category", label: "Categories" } },
];

function resolveBreadcrumb(pathname) {
  for (const entry of EXTRA_BREADCRUMBS) {
    if (pathname?.startsWith(entry.prefix)) {
      return entry;
    }
  }
  const exactCmd = COMMANDS.find((cmd) => cmd.href === pathname);
  if (exactCmd) {
    return { section: exactCmd.section, label: exactCmd.label };
  }
  for (const group of NAV_GROUPS) {
    const match = group.items.find((item) => isNavItemActive(pathname, item));
    if (match) {
      return { section: group.label, label: match.label };
    }
  }
  return { section: "Admin", label: "Workspace" };
}

export default function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchRef = useRef(null);
  const searchWrapRef = useRef(null);
  const notifWrapRef = useRef(null);
  const userWrapRef = useRef(null);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(
    useCallback((onStoreChange) => {
      window.addEventListener("kraviona-sidebar-toggle", onStoreChange);
      window.addEventListener("storage", onStoreChange);
      return () => {
        window.removeEventListener("kraviona-sidebar-toggle", onStoreChange);
        window.removeEventListener("storage", onStoreChange);
      };
    }, []),
    () => window.localStorage.getItem("kraviona_sidebar_collapsed") === "1",
    () => false,
  );
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsData, setNotificationsData] = useState(null);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notifBusyId, setNotifBusyId] = useState("");
  const [accountError, setAccountError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const toggleCollapse = useCallback(() => {
    if (typeof window === "undefined") return;
    const next = window.localStorage.getItem("kraviona_sidebar_collapsed") !== "1";
    window.localStorage.setItem("kraviona_sidebar_collapsed", next ? "1" : "0");
    window.dispatchEvent(new Event("kraviona-sidebar-toggle"));
  }, []);

  const loadAlerts = useCallback(async ({ silent = true } = {}) => {
    try {
      if (!silent) setNotificationsLoading(true);
      const response = await apiRequest("/notifications/admin", { fresh: true });
      setNotificationsData(response?.data || null);
    } catch {
      // Notifications stay non-blocking if backend endpoint is temporarily unavailable.
    } finally {
      if (!silent) setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.role !== "admin") return;
    const initialLoad = window.setTimeout(() => loadAlerts({ silent: true }), 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadAlerts({ silent: true });
      }
    }, 30000);
    const handleEventRefresh = () => {
      void loadAlerts({ silent: true });
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadAlerts({ silent: true });
      }
    };
    window.addEventListener("kraviona-notifications-updated", handleEventRefresh);
    window.addEventListener("focus", handleEventRefresh);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
      window.removeEventListener("kraviona-notifications-updated", handleEventRefresh);
      window.removeEventListener("focus", handleEventRefresh);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadAlerts, pathname, currentUser?.role]);

  useEffect(() => {
    let active = true;
    apiRequest("/me")
      .then((response) => {
        if (active) setCurrentUser(response.data || null);
      })
      .catch((err) => {
        if (active) setAccountError(err.message || "Could not load account.");
        if (active && (err?.status === 401 || err?.status === 403 || err?.isAuthError)) {
          clearClientAuthCookies();
          router.replace("/admin/login");
        }
      });

    const refreshInterval = window.setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        refreshAuthSession();
      }
    }, 10 * 60 * 1000);

    return () => {
      active = false;
      window.clearInterval(refreshInterval);
    };
  }, [router]);

  const results = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visibleCommands = COMMANDS.filter(
      (item) => !item.superAdminOnly || currentUser?.role === "admin",
    );
    if (!query) return visibleCommands.slice(0, 8);
    return visibleCommands.filter((item) =>
      `${item.label} ${item.section} ${item.hint}`.toLowerCase().includes(query),
    );
  }, [search, currentUser?.role]);



  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationsOpen(false);
        setUserMenuOpen(false);
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setUserMenuOpen(false);
        setMobileNavOpen(false);
      }
    };

    const onPointerDown = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (userWrapRef.current && !userWrapRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  const isSuperAdmin = currentUser?.role === "admin";
  const notifSummary = notificationsData?.summary || {};
  const unreadMessages = isSuperAdmin ? Number(notifSummary.unreadMessages || 0) : 0;
  const unreadEmails = isSuperAdmin ? Number(notifSummary.unreadEmails || 0) : 0;
  const newLeads = isSuperAdmin ? Number(notifSummary.newLeads || 0) : 0;
  const pendingComments = Number(notifSummary.pendingComments || 0);
  const notificationItems = Array.isArray(notificationsData?.items)
    ? notificationsData.items
    : [];
  const alertCount = isSuperAdmin
    ? unreadMessages + unreadEmails + newLeads + pendingComments
    : pendingComments;

  const formatNotificationTime = (dateVal) => {
    if (!dateVal) return "";
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleMarkNotificationRead = async (item, event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!isSuperAdmin || !item?.markReadSupported) return;
    try {
      setNotifBusyId(item.id);
      await apiRequest("/notifications/admin/read", {
        method: "PATCH",
        body: JSON.stringify({ action: "single", type: item.type, id: item.id }),
      });
      await loadAlerts({ silent: true });
    } catch {
      // Keep UI responsive
    } finally {
      setNotifBusyId("");
    }
  };

  const handleMarkAllRead = async () => {
    if (!isSuperAdmin) return;
    try {
      setNotifBusyId("all");
      await apiRequest("/notifications/admin/read", {
        method: "PATCH",
        body: JSON.stringify({ action: "mark_all" }),
      });
      await loadAlerts({ silent: true });
    } catch {
      // Keep UI responsive
    } finally {
      setNotifBusyId("");
    }
  };

  const breadcrumb = resolveBreadcrumb(pathname);

  const initials = (currentUser?.name || "A")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleLogout = async () => {
    try {
      await fetch(apiUrl("/auth/logout"), { method: "POST", credentials: "include" });
    } catch (error) {
      console.error("Logout request failed, redirecting anyway:", error);
    } finally {
      clearClientAuthCookies();
      router.replace("/admin/login");
    }
  };

  const handleSearchKeyDown = (event) => {
    if (!searchOpen || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) {
        setSearchOpen(false);
        setSearch("");
        router.push(target.href);
      }
    }
  };

  if (!currentUser) return <main className="p-6" role="status">{accountError || "Loading account…"}</main>;
  if (currentUser.role !== "admin") {
    return (
      <main className="admin-shell min-h-dvh bg-[#F7F8F7]">
        <div className="mx-auto max-w-5xl">
          <div className="flex justify-end p-4"><button onClick={handleLogout}>Sign out</button></div>
          {pathname === "/admin/account" && children}
        </div>
      </main>
    );
  }
  return (
    <div className="admin-shell flex min-h-dvh bg-[#F7F8F7] text-[#17211F]">
      <Sidebar
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
        currentUser={currentUser}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E4E7E5] bg-white px-4 sm:px-6">
          {/* Left: Mobile Drawer Trigger + Breadcrumb */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={16} />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <span className="hidden text-[#5C6865] sm:inline">{breadcrumb.section}</span>
              <ChevronRight size={13} className="hidden shrink-0 text-[#76827F] sm:inline" />
              {breadcrumb.parent && (
                <>
                  <Link
                    href={breadcrumb.parent.href}
                    className="hidden text-[#5C6865] transition-colors hover:text-[#17211F] md:inline"
                  >
                    {breadcrumb.parent.label}
                  </Link>
                  <ChevronRight size={13} className="hidden shrink-0 text-[#76827F] md:inline" />
                </>
              )}
              <span className="truncate font-medium text-[#17211F]">{breadcrumb.label}</span>
            </nav>
          </div>

          {/* Center: Global Search (Ctrl/Cmd+K) */}
          <div ref={searchWrapRef} className="relative hidden max-w-md flex-1 md:block">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
            />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={handleSearchKeyDown}
              onChange={(event) => {
                setSearch(event.target.value);
                setActiveIndex(0);
                setSearchOpen(true);
              }}
              placeholder="Jump to page or action..."
              aria-label="Quick navigation search"
              className="h-8 w-full rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] pl-9 pr-14 text-[13px] text-[#17211F] placeholder:text-[#76827F] transition-colors focus:border-[#0F5E63] focus:bg-white focus:outline-none"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-[4px] border border-[#E4E7E5] bg-white px-1.5 py-0.5 font-sans text-[11px] font-medium text-[#5C6865]">
              ⌘K
            </kbd>

            {searchOpen && (
              <div
                role="listbox"
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white p-1.5 shadow-lg"
              >
                <p className="px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#76827F]">
                  Quick navigation
                </p>
                {results.length > 0 ? (
                  <div className="max-h-72 overflow-y-auto">
                    {results.map((item, index) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          setSearchOpen(false);
                          setSearch("");
                        }}
                        className={`flex items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] transition-colors ${
                          index === activeIndex
                            ? "bg-[#EBF4F4] text-[#0F5E63]"
                            : "text-[#17211F] hover:bg-[#F2F4F3]"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block font-medium">{item.label}</span>
                          <span className="block truncate text-[12px] text-[#5C6865]">
                            {item.section} · {item.hint}
                          </span>
                        </div>
                        <CornerDownLeft size={13} className="shrink-0 text-[#76827F]" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="px-3 py-5 text-center text-[13px] text-[#5C6865]">
                    No matching pages found.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Notifications + Primary "New post" CTA */}
          <div className="flex shrink-0 items-center gap-2">
            <div ref={notifWrapRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !notificationsOpen;
                  setNotificationsOpen(nextOpen);
                  setUserMenuOpen(false);
                  if (nextOpen) void loadAlerts({ silent: false });
                }}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-white text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F]"
                aria-label="Open notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={15} />
                {alertCount > 0 && (
                  <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0F5E63] px-1 text-[10px] font-semibold text-white">
                    {alertCount > 99 ? "99+" : alertCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-80 overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg sm:w-96">
                  <div className="flex items-center justify-between border-b border-[#E4E7E5] px-3.5 py-2.5">
                    <div>
                      <p className="text-[13px] font-semibold text-[#17211F]">Notifications</p>
                      <p className="text-[12px] text-[#5C6865]">
                        {isSuperAdmin ? "Live inbox, emails, leads & comments" : "Pending moderation & updates"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {isSuperAdmin && unreadMessages + unreadEmails > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          disabled={notifBusyId === "all"}
                          title="Mark all unread messages & emails as read"
                          className="inline-flex items-center gap-1 rounded-[5px] border border-[#E4E7E5] bg-[#F7F8F7] px-2 py-1 text-[11px] font-medium text-[#0F5E63] transition-colors hover:bg-[#EBF4F4] disabled:opacity-50"
                        >
                          <CheckCheck size={12} />
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void loadAlerts({ silent: false })}
                        title="Refresh notifications"
                        aria-label="Refresh notifications"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-[#E4E7E5] bg-white text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F]"
                      >
                        <RefreshCw size={12.5} className={notificationsLoading ? "animate-spin" : ""} />
                      </button>
                    </div>
                  </div>

                  {/* Quick Count Strip */}
                  <div className="grid grid-cols-2 gap-1.5 border-b border-[#E4E7E5] bg-[#F7F8F7]/70 p-2 sm:grid-cols-4">
                    {isSuperAdmin && (
                      <>
                        <Link
                          href="/admin/messages"
                          onClick={() => setNotificationsOpen(false)}
                          className="flex items-center justify-between rounded-[5px] border border-[#E4E7E5] bg-white px-2 py-1.5 text-[11.5px] font-medium text-[#17211F] hover:border-[#0F5E63]"
                        >
                          <span className="truncate text-[#5C6865]">Emails</span>
                          <span className="tabular-nums font-bold text-[#0F5E63]">{unreadEmails}</span>
                        </Link>
                        <Link
                          href="/admin/messages"
                          onClick={() => setNotificationsOpen(false)}
                          className="flex items-center justify-between rounded-[5px] border border-[#E4E7E5] bg-white px-2 py-1.5 text-[11.5px] font-medium text-[#17211F] hover:border-[#0F5E63]"
                        >
                          <span className="truncate text-[#5C6865]">Forms</span>
                          <span className="tabular-nums font-bold text-[#0F5E63]">{unreadMessages}</span>
                        </Link>
                        <Link
                          href="/admin/leads"
                          onClick={() => setNotificationsOpen(false)}
                          className="flex items-center justify-between rounded-[5px] border border-[#E4E7E5] bg-white px-2 py-1.5 text-[11.5px] font-medium text-[#17211F] hover:border-[#0F5E63]"
                        >
                          <span className="truncate text-[#5C6865]">Leads</span>
                          <span className="tabular-nums font-bold text-[#0F5E63]">{newLeads}</span>
                        </Link>
                      </>
                    )}
                    <Link
                      href="/admin/comments"
                      onClick={() => setNotificationsOpen(false)}
                      className="flex items-center justify-between rounded-[5px] border border-[#E4E7E5] bg-white px-2 py-1.5 text-[11.5px] font-medium text-[#17211F] hover:border-[#0F5E63]"
                    >
                      <span className="truncate text-[#5C6865]">Comments</span>
                      <span className="tabular-nums font-bold text-[#0F5E63]">{pendingComments}</span>
                    </Link>
                  </div>

                  {/* Live Queue Items */}
                  <div className="max-h-72 divide-y divide-[#E4E7E5]/70 overflow-y-auto p-1.5">
                    {notificationItems.length > 0 ? (
                      notificationItems.map((item) => {
                        const ItemIcon =
                          item.type === "email"
                            ? Mail
                            : item.type === "message"
                              ? MessageSquare
                              : item.type === "lead"
                                ? Inbox
                                : MessageCircle;
                        return (
                          <div
                            key={`${item.type}-${item.id}`}
                            className="group flex items-start gap-2 rounded-[6px] px-2.5 py-2 transition-colors hover:bg-[#F2F4F3]"
                          >
                            <Link
                              href={item.href}
                              onClick={() => setNotificationsOpen(false)}
                              className="flex min-w-0 flex-1 items-start gap-2.5"
                            >
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#EBF4F4] text-[#0F5E63]">
                                <ItemIcon size={14} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                  <span className="truncate text-[12.5px] font-semibold text-[#17211F]">
                                    {item.title}
                                  </span>
                                  <span className="shrink-0 text-[10.5px] text-[#76827F]">
                                    {formatNotificationTime(item.createdAt)}
                                  </span>
                                </span>
                                <span className="mt-0.5 line-clamp-2 block text-[11.5px] text-[#5C6865]">
                                  {item.subtitle}
                                </span>
                              </span>
                            </Link>
                            {isSuperAdmin && item.markReadSupported && (
                              <button
                                type="button"
                                onClick={(e) => handleMarkNotificationRead(item, e)}
                                disabled={notifBusyId === item.id}
                                title="Mark as read"
                                aria-label="Mark as read"
                                className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#E4E7E5] bg-white text-[#5C6865] transition-colors hover:border-[#0F5E63] hover:text-[#0F5E63]"
                              >
                                <Check size={12} />
                              </button>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="px-3 py-6 text-center text-[12.5px] text-[#5C6865]">
                        You are all caught up — no unread notifications.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/admin/blog/new"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#C9502F] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#AF4224]"
            >
              <Plus size={15} strokeWidth={2.25} />
              <span className="hidden sm:inline">New post</span>
            </Link>

            <div ref={userWrapRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
                aria-label="Open account menu"
                aria-expanded={userMenuOpen}
                className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-[#E4E7E5] bg-white pl-1.5 pr-2 text-left transition-colors hover:bg-[#F7F8F7]"
              >
                {currentUser?.avatar ? (
                  <NextImage width={20} height={20} unoptimized
                    src={currentUser.avatar}
                    alt=""
                    className="h-5 w-5 shrink-0 rounded-[4px] object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] bg-[#EBF4F4] text-[10px] font-semibold text-[#0F5E63]">
                    {initials}
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate text-[12.5px] font-medium text-[#17211F] md:inline">
                  {currentUser?.name || "Account"}
                </span>
                <ChevronDown size={13} className="hidden text-[#5C6865] md:inline" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-56 overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg">
                  <div className="border-b border-[#E4E7E5] px-3.5 py-2.5">
                    <p className="truncate text-[13px] font-semibold text-[#17211F]">
                      {currentUser?.name || "Admin account"}
                    </p>
                    <p className="truncate text-[11.5px] text-[#5C6865]">
                      {currentUser?.email || (currentUser?.role ? currentUser.role.replace(/_/g, " ") : "Signed in")}
                    </p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      href="/admin/account"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-2 text-[13px] text-[#17211F] transition-colors hover:bg-[#F2F4F3]"
                    >
                      <CircleUserRound size={15} className="text-[#5C6865]" />
                      <span>My Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                    >
                      <LogOut size={15} />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="relative min-h-[calc(100dvh-3.5rem)] min-w-0 flex-1 overflow-x-clip">
          {children}
        </main>
      </div>
    </div>
  );
}