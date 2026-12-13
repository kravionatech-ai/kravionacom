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
      className={`group relative flex h-8 items-center rounded-[6px] text-[13px] transition-colors ${
        collapsed ? "mx-2 justify-center px-0" : "mx-2 gap-2.5 px-2.5"
      } ${
        active
          ? "bg-[#EBF4F4] font-medium text-[#0F5E63]"
          : "font-normal text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F]"
      }`}
    >
      {active && !collapsed && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#0F5E63]"
        />
      )}
      <Icon
        size={16}
        strokeWidth={active ? 2 : 1.75}
        className={`shrink-0 ${
          active ? "text-[#0F5E63]" : "text-[#5C6865] group-hover:text-[#17211F]"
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
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh flex-col border-r border-[#E4E7E5] bg-white transition-[transform,width] duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          collapsed ? "w-[240px] lg:w-[64px]" : "w-[240px]"
        } ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Top Logo + Collapse Bar */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-[#E4E7E5] ${
            collapsed ? "justify-center px-2" : "justify-between px-3"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex min-w-0 items-center gap-2 rounded-[6px] px-1 py-1"
            title="Kraviona Admin"
          >
            {collapsed ? (
              <img
                src="/brand-logo.png"
                alt="Kraviona"
                className="h-7 w-7 shrink-0 rounded-[6px] object-contain"
              />
            ) : (
              <img
                src="/full-logo.webp"
                alt="Kraviona"
                className="h-7 w-auto object-contain"
              />
            )}
          </Link>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F] lg:inline-flex"
          >
            {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F] lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Navigation Groups ONLY */}
        <div className="kraviona-sidebar-scroll min-h-0 flex-1 overflow-y-auto py-3">
          <div className="space-y-4">
            {visibleGroups.map((group, groupIndex) => (
              <div key={group.id}>
                {!collapsed ? (
                  <p className="px-4 pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#76827F]">
                    {group.label}
                  </p>
                ) : groupIndex > 0 ? (
                  <div className="mx-3 mb-2 border-t border-[#E4E7E5]" />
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

        {/* Bottom User Profile & Logout (Only place profile is displayed) */}
        <div className="shrink-0 border-t border-[#E4E7E5] bg-white p-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <Link
                href="/account"
                onClick={onClose}
                title={currentUser?.name ? `${currentUser.name} (${currentUser.role?.replace("_", " ")})` : "My Account"}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] text-[12px] font-semibold text-[#0F5E63] hover:border-[#CFD5D2]"
              >
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="h-full w-full rounded-[5px] object-cover"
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
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                onClick={onClose}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[6px] p-1.5 transition-colors hover:bg-[#F2F4F3]"
              >
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-[6px] border border-[#E4E7E5] object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#EBF4F4] text-[12px] font-semibold text-[#0F5E63]">
                    {initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-[#17211F]">
                    {currentUser?.name || "Admin account"}
                  </p>
                  <p className="truncate text-[11px] capitalize text-[#5C6865]">
                    {currentUser?.role ? currentUser.role.replace(/_/g, " ") : "Signed in"}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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