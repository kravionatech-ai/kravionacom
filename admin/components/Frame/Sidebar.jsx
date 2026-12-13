"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BriefcaseBusiness,
  CalendarRange,
  ChevronsLeft,
  ChevronsRight,
  CircleUserRound,
  ContactRound,
  FolderKanban,
  Home,
  Images,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  MailCheck,
  Megaphone,
  MessageSquareText,
  MessagesSquare,
  Newspaper,
  PanelsTopLeft,
  PenLine,
  Plus,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  SlidersHorizontal,
  Tags,
  Wrench,
  X,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    id: "content",
    label: "Content",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: Home, exact: true },
      { href: "/planner", label: "Content Planner", icon: CalendarRange, matchPrefix: "/planner" },
      { href: "/blog", label: "All Posts", icon: Newspaper, exactOrPrefixes: ["/blog/edit", "/blog/view"] },
      { href: "/blog/new", label: "Write Post", icon: PenLine, exact: true },
      { href: "/category", label: "Categories", icon: Tags, superAdminOnly: true, matchPrefix: "/category" },
      { href: "/media", label: "Media Library", icon: Images, matchPrefix: "/media" },
      { href: "/content-decay", label: "Content Refresh", icon: RefreshCw, exact: true },
    ],
  },
  {
    id: "website",
    label: "Website",
    items: [
      { href: "/pages", label: "Website Pages", icon: PanelsTopLeft, exact: true },
      { href: "/settings/seo", label: "SEO & Analytics", icon: SearchCheck, superAdminOnly: true, exact: true },
      { href: "/events", label: "Events & Offers", icon: Megaphone, matchPrefix: "/events" },
      { href: "/services", label: "Services", icon: Wrench, exact: true },
      { href: "/portfolio", label: "Case Studies", icon: FolderKanban, exact: true },
      { href: "/careers", label: "Careers", icon: BriefcaseBusiness, exact: true },
      { href: "/team", label: "Team Members", icon: ContactRound, superAdminOnly: true, exact: true },
    ],
  },
  {
    id: "workspace",
    label: "Inbox & Audience",
    items: [
      { href: "/leads", label: "Sales Leads", icon: Inbox, superAdminOnly: true, exact: true },
      { href: "/messages", label: "Email & Inbox", icon: Mail, superAdminOnly: true, exactOrPrefixes: ["/emails"] },
      { href: "/chatbot-logs", label: "Chat Transcripts", icon: MessagesSquare, exact: true },
      { href: "/newsletters", label: "Subscribers", icon: MailCheck, superAdminOnly: true, exact: true },
      { href: "/comments", label: "Comments", icon: MessageSquareText, superAdminOnly: true, exact: true },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      { href: "/users", label: "Admin Users", icon: ShieldCheck, superAdminOnly: true, exact: true },
      { href: "/login-history", label: "Login Activity", icon: KeyRound, exact: true },
      { href: "/settings", label: "General Settings", icon: SlidersHorizontal, superAdminOnly: true, exact: true },
      { href: "/settings/redirects", label: "URL Redirects", icon: ArrowLeftRight, superAdminOnly: true, exact: true },
      { href: "/account", label: "My Profile", icon: CircleUserRound, exact: true },
    ],
  },
];

export function isNavItemActive(pathname, item) {
  if (!pathname) return false;
  if (pathname === item.href) return true;
  if (item.matchPrefix && pathname.startsWith(`${item.matchPrefix}/`)) return true;
  if (item.exactOrPrefixes) {
    return item.exactOrPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
  }
  return false;
}

function NavLink({ item, pathname, collapsed, onClick }) {
  const Icon = item.icon;
  const active = isNavItemActive(pathname, item);

  return (
    <Link
      href={item.href}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={`group relative flex h-9 items-center rounded-[8px] text-[13px] transition-all ${
        collapsed ? "mx-2.5 justify-center px-0" : "mx-3 gap-2.5 px-3"
      } ${
        active
          ? "bg-white font-semibold text-[#0B2E33] shadow-[0_2px_8px_rgba(0,0,0,0.16)]"
          : "font-normal text-white/75 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon
        size={16}
        strokeWidth={active ? 2.1 : 1.75}
        className={`shrink-0 transition-colors ${
          active ? "text-[#0F5E63]" : "text-white/65 group-hover:text-white"
        }`}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

export default function Sidebar({
  onLogout,
  isOpen,
  onClose,
  collapsed = false,
  onToggleCollapse,
  currentUser,
}) {
  const pathname = usePathname();
  const isSuperAdmin = currentUser?.role === "super_admin";

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.superAdminOnly || isSuperAdmin),
  })).filter((group) => group.items.length > 0);

  const initials = (currentUser?.name || "A")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#17211F]/35 lg:hidden"
        />
      )}

      <aside
        aria-label="Primary sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh flex-col bg-gradient-to-b from-[#0E3A40] via-[#0B2D33] to-[#081F24] text-white shadow-xl transition-[transform,width] duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          collapsed ? "w-[248px] lg:w-[70px]" : "w-[248px]"
        } ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Top Logo + Collapse Bar */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-white/10 ${
            collapsed ? "justify-center px-2" : "justify-between px-3.5"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex min-w-0 items-center gap-2 rounded-[8px] bg-white px-2.5 py-1 shadow-xs"
            title="Kraviona Admin"
          >
            {collapsed ? (
              <img
                src="/brand-logo.png"
                alt="Kraviona"
                className="h-6 w-6 shrink-0 object-contain"
              />
            ) : (
              <img
                src="/full-logo.webp"
                alt="Kraviona"
                className="h-6 w-auto object-contain"
              />
            )}
          </Link>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 items-center justify-center rounded-[6px] text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        {/* Featured Quick Create CTA */}
        <div className="shrink-0 px-3 pt-3 pb-1">
          <Link
            href="/blog/new"
            onClick={onClose}
            title="New post"
            className={`flex h-9 items-center justify-center gap-2 rounded-[8px] bg-[#D9532F] text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#C24523] ${
              collapsed ? "px-0" : "px-3"
            }`}
          >
            <Plus size={16} strokeWidth={2.3} />
            {!collapsed && <span>Create New Post</span>}
          </Link>
        </div>

        {/* Scrollable Navigation Groups ONLY */}
        <div className="kraviona-sidebar-scroll min-h-0 flex-1 overflow-y-auto py-3">
          <div className="space-y-4">
            {visibleGroups.map((group, groupIndex) => (
              <div key={group.id}>
                {!collapsed ? (
                  <p className="px-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/45">
                    {group.label}
                  </p>
                ) : groupIndex > 0 ? (
                  <div className="mx-3 mb-2 border-t border-white/10" />
                ) : null}

                <nav className="space-y-0.5" aria-label={`${group.label} navigation`}>
                  {group.items.map((item) => (
                    <NavLink
                      key={item.href}
                      item={item}
                      pathname={pathname}
                      collapsed={collapsed}
                      onClick={onClose}
                    />
                  ))}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom User Profile & Logout */}
        <div className="shrink-0 border-t border-white/10 bg-black/15 p-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <Link
                href="/account"
                onClick={onClose}
                title={currentUser?.name ? `${currentUser.name} (${currentUser.role?.replace("_", " ")})` : "My Account"}
                className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-white/15 bg-white/10 text-[12px] font-semibold text-white hover:bg-white/20"
              >
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="h-full w-full rounded-[7px] object-cover"
                  />
                ) : (
                  initials
                )}
              </Link>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-white/65 transition-colors hover:bg-red-500/20 hover:text-red-200"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-[10px] border border-white/10 bg-white/[0.06] p-1.5">
              <Link
                href="/account"
                onClick={onClose}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[7px] p-1 transition-colors hover:bg-white/10"
              >
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-[7px] border border-white/15 object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-white text-[12px] font-bold text-[#0B2E33]">
                    {initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-white">
                    {currentUser?.name || "Admin account"}
                  </p>
                  <p className="truncate text-[11px] capitalize text-white/60">
                    {currentUser?.role ? currentUser.role.replace(/_/g, " ") : "Signed in"}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] text-white/65 transition-colors hover:bg-red-500/20 hover:text-red-200"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}