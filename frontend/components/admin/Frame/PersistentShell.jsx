"use client";

import { usePathname } from "next/navigation";
import AppShell from "./AppShell";

const PUBLIC_ADMIN_AUTH_PREFIXES = [
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
];

export default function PersistentShell({ children }) {
  const pathname = usePathname();

  if (
    !pathname ||
    pathname === "/" ||
    PUBLIC_ADMIN_AUTH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return children;
  }

  return <AppShell>{children}</AppShell>;
}