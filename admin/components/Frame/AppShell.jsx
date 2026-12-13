"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  CornerDownLeft,
  Inbox,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
} from "lucide-react";
import Sidebar, { NAV_GROUPS, isNavItemActive } from "./Sidebar";
import {
  apiRequest,
  apiUrl,
  clearClientAuthCookies,
  refreshAuthSession,
} from "@/components/api";

const COMMANDS = [
  { href: "/dashboard", label: "Dashboard", section: "Content", hint: "Workspace metrics & recent activity" },
  { href: "/planner", label: "Content Planner", section: "Content", hint: "Editorial calendar & schedules" },
  { href: "/planner/tracker", label: "Content Tracker", section: "Content", hint: "Track planned items & statuses" },
  { href: "/planner/keywords", label: "Keywords & Clusters", section: "Content", hint: "Keyword research & mapping" },
  { href: "/planner/seo-queue", label: "SEO Fix Queue", section: "Content", hint: "Pending technical SEO fixes" },
  { href: "/blog", label: "All Posts", section: "Content", hint: "Manage blog & news posts" },
  { href: "/blog/new", label: "Write Post", section: "Content", hint: "Create and publish a new article" },
  { href: "/category", label: "Categories", section: "Content", hint: "Organize post categories", superAdminOnly: true },
  { href: "/media", label: "Media Library", section: "Content", hint: "Images, videos & documents" },
  { href: "/content-decay", label: "Content Refresh", section: "Content", hint: "Identify stale posts and content decay" },
  { href: "/pages", label: "Website Pages", section: "Website", hint: "Manage public site pages & metadata" },
  { href: "/settings/seo", label: "SEO & Analytics", section: "Website", hint: "robots.txt, sitemap, llms.txt, GSC, GA4, AdSense & tags", superAdminOnly: true },
  { href: "/events", label: "Events & Offers", section: "Website", hint: "Popups, banners & promotions" },
  { href: "/services", label: "Services", section: "Website", hint: "Manage service offerings" },
  { href: "/portfolio", label: "Case Studies", section: "Website", hint: "Manage portfolio & client projects" },
  { href: "/careers", label: "Careers", section: "Website", hint: "Open roles & job listings" },
  { href: "/team", label: "Team Members", section: "Website", hint: "Team directory & profiles", superAdminOnly: true },
  { href: "/leads", label: "Sales Leads", section: "Inbox & Audience", hint: "Sales pipeline & inquiries", superAdminOnly: true },
  { href: "/messages", label: "Email & Inbox", section: "Inbox & Audience", hint: "Customer inbox & email logs", superAdminOnly: true },
  { href: "/chatbot-logs", label: "Chat Transcripts", section: "Inbox & Audience", hint: "AI chatbot logs, visitor queries & citations" },
  { href: "/newsletters", label: "Subscribers", section: "Inbox & Audience", hint: "Audience & newsletter subscribers", superAdminOnly: true },
  { href: "/comments", label: "Comments", section: "Inbox & Audience", hint: "Comment moderation & approvals", superAdminOnly: true },
  { href: "/users", label: "Admin Users", section: "Administration", hint: "Manage admin accounts & roles", superAdminOnly: true },
  { href: "/login-history", label: "Login Activity", section: "Administration", hint: "Audit sign-in history" },
  { href: "/settings", label: "General Settings", section: "Administration", hint: "Workspace preferences", superAdminOnly: true },
  { href: "/settings/redirects", label: "URL Redirects", section: "Administration", hint: "301/302 URL redirect rules", superAdminOnly: true },
  { href: "/account", label: "My Profile", section: "Administration", hint: "Account & password settings" },
];

const EXTRA_BREADCRUMBS = [
  { prefix: "/blog/edit/", section: "Content", label: "Edit Post", parent: { href: "/blog", label: "All Posts" } },
  { prefix: "/blog/view/", section: "Content", label: "Preview Post", parent: { href: "/blog", label: "All Posts" } },
  { prefix: "/events/new", section: "Website", label: "New Event", parent: { href: "/events", label: "Events & Offers" } },
  { prefix: "/events/", section: "Website", label: "Edit Event", parent: { href: "/events", label: "Events & Offers" } },
  { prefix: "/media/new", section: "Content", label: "Upload Media", parent: { href: "/media", label: "Media Library" } },
  { prefix: "/category/new", section: "Content", label: "New Category", parent: { href: "/category", label: "Categories" } },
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
  const [analytics, setAnalytics] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  const toggleCollapse = useCallback(() => {
    if (typeof window === "undefined") return;
    const next = window.localStorage.getItem("kraviona_sidebar_collapsed") !== "1";
    window.localStorage.setItem("kraviona_sidebar_collapsed", next ? "1" : "0");
    window.dispatchEvent(new Event("kraviona-sidebar-toggle"));
  }, []);

  const loadAlerts = useCallback(async () => {
    try {
      const response = await apiRequest("/analytics/dashboard");
      setAnalytics(response.data);
    } catch {
      // Notifications stay non-blocking if analytics is unavailable.
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadAlerts, 0);
    const interval = window.setInterval(loadAlerts, 60000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
    };
  }, [loadAlerts]);

  useEffect(() => {
    let active = true;
    apiRequest("/me")
      .then((response) => {
        if (active) setCurrentUser(response.data || null);
      })
      .catch((err) => {
        if (active && (err?.status === 401 || err?.status === 403 || err?.isAuthError)) {
          clearClientAuthCookies();
          router.replace("/auth");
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
      (item) => !item.superAdminOnly || currentUser?.role === "super_admin",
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

  const isSuperAdmin = currentUser?.role === "super_admin";
  const unreadMessages = isSuperAdmin ? Number(analytics?.summary?.unreadMessages || 0) : 0;
  const newLeads = isSuperAdmin ? Number(analytics?.summary?.newLeads || 0) : 0;
  const alertCount = unreadMessages + newLeads;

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
      router.replace("/auth");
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
                onClick={() => setNotificationsOpen((open) => !open)}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-white text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F]"
                aria-label="Open notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={15} />
                {alertCount > 0 && (
                  <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0F5E63] px-1 text-[10px] font-semibold text-white">
                    {alertCount > 9 ? "9+" : alertCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-72 overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg">
                  <div className="border-b border-[#E4E7E5] px-3.5 py-2.5">
                    <p className="text-[13px] font-semibold text-[#17211F]">Notifications</p>
                    <p className="text-[12px] text-[#5C6865]">
                      {isSuperAdmin ? "Live inbox & lead queue" : "Workspace updates"}
                    </p>
                  </div>
                  <div className="p-1.5">
                    {isSuperAdmin ? (
                      <>
                        <Link
                          href="/messages"
                          onClick={() => setNotificationsOpen(false)}
                          className="flex items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[#17211F] transition-colors hover:bg-[#F2F4F3]"
                        >
                          <span className="flex items-center gap-2">
                            <MessageSquare size={15} className="text-[#0F5E63]" />
                            Unread messages
                          </span>
                          <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-1.5 py-0.5 text-[12px] font-medium text-[#17211F]">
                            {unreadMessages}
                          </span>
                        </Link>
                        <Link
                          href="/leads"
                          onClick={() => setNotificationsOpen(false)}
                          className="flex items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[#17211F] transition-colors hover:bg-[#F2F4F3]"
                        >
                          <span className="flex items-center gap-2">
                            <Inbox size={15} className="text-[#0F5E63]" />
                            New leads
                          </span>
                          <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-1.5 py-0.5 text-[12px] font-medium text-[#17211F]">
                            {newLeads}
                          </span>
                        </Link>
                      </>
                    ) : (
                      <p className="px-2.5 py-4 text-center text-[12px] text-[#5C6865]">
                        No new alerts for your account.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/blog/new"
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
                  <img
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
                      href="/account"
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