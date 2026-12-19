"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, TableProperties, KeyRound, Wrench } from "lucide-react";

const PLANNER_NAV = [
  { href: "/admin/planner", label: "Editorial Calendar", icon: Calendar },
  { href: "/admin/planner/tracker", label: "Content Tracker", icon: TableProperties },
  { href: "/admin/planner/keywords", label: "Keywords & Clusters", icon: KeyRound },
  { href: "/admin/planner/seo-queue", label: "SEO Fix Queue", icon: Wrench },
];

export default function PlannerNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Planner views"
      className="flex items-center gap-1 overflow-x-auto"
    >
      {PLANNER_NAV.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== "/admin/planner" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
              isActive
                ? "bg-[#EBF4F4] text-[#0F5E63] border border-[#0F5E63]/20"
                : "text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F] border border-transparent"
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}