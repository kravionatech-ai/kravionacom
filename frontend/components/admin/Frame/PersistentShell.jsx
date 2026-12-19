"use client";

import { usePathname } from "next/navigation";
import AppShell from "./AppShell";

export default function PersistentShell({ children }) {
  const pathname = usePathname();

  if (!pathname || pathname === "/" || pathname.startsWith("/admin/login")) {
    return children;
  }

  return <AppShell>{children}</AppShell>;
}