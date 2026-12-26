import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

function sessionRole(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token || !process.env.JWT_SECRET) return false;
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    return typeof user !== "string" && user.isActive === true ? user.role : null;
  } catch {
    return false;
  }
}

export async function routeWorkspace(request: NextRequest) {
  const url = request.nextUrl.clone();
  const path = url.pathname;
  const host = request.headers.get("host")?.split(":")[0].toLowerCase();
  const rewrite = (prefix: string) => {
    const target = new URL(url.toString());
    // Nginx terminates TLS and sends X-Forwarded-Proto: https; keep internal rewrites on HTTP loopback.
    if (request.headers.get("x-forwarded-proto") === "https" && (target.hostname === "localhost" || target.hostname === "127.0.0.1")) {
      target.protocol = "http:";
    }
    target.pathname = prefix + (path === "/" ? "" : path);
    return NextResponse.rewrite(target);
  };
  if (path === "/api/mcp" || path === "/api/mcp/health") return NextResponse.next();
  if (host === "mcp.kraviona.com" || /^\/(mcp|email\/mcp|api\/email\/(health|mcp)|api\/mcp\/login|oauth|authorize|register|token|revoke|\.well-known\/oauth-(authorization-server|protected-resource))(\/|$)/.test(path)) {
    return rewrite("/api/bridge/mcp");
  }
  if (host === "api.kraviona.com" || /^\/(health|api-docs|uploads)(\/|$)/.test(path)) {
    return rewrite("/api/bridge/backend");
  }
  if (/^\/api(\/|$)/.test(path)) return NextResponse.next();
  if (!/^\/admin(\/|$)/.test(path)) {
    if (host !== "admin.kraviona.com" && host !== "superadmin.kraviona.com") return null;
    if (path.startsWith("/_next/") || path.startsWith("/admin-assets/")) return NextResponse.next();
    url.pathname = path === "/auth" ? "/admin/login" : "/admin" + (path === "/" ? "" : path);
    return NextResponse.redirect(url);
  }
  const role = sessionRole(request);
  if (role && role !== "admin" && path !== "/admin/account") {
    url.pathname = "/admin/account";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (path === "/admin/posts" && role === "admin") {
    url.pathname = "/admin/blog";
    return NextResponse.redirect(url);
  }
  if (
    path === "/admin/login" ||
    path === "/admin/forgot-password" ||
    path === "/admin/reset-password" ||
    role === "admin" || (role && path === "/admin/account")
  ) {
    return NextResponse.next();
  }

  if (request.cookies.has("refreshToken")) {
    const response = await fetch("http://127.0.0.1:" + (process.env.PORT || "3000") + "/api/v1/auth/refresh", {
      method: "POST",
      headers: { cookie: request.headers.get("cookie") || "" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (response?.ok && response.headers.getSetCookie().length) {
      const retry = NextResponse.redirect(url);
      for (const cookie of response.headers.getSetCookie()) retry.headers.append("set-cookie", cookie);
      return retry;
    }
  }
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}
