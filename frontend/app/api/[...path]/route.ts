import { dispatch } from "@/lib/dispatch";
import backend from "@/lib/backend/src/apps/app";
import { createHttpApp } from "@/lib/mcp/src/http-app";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const mcp = createHttpApp({
  apiBaseUrl: process.env.KRAVIONA_API_URL || process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URI ||
    "http://127.0.0.1:" + (process.env.PORT || "3000") + "/api/v1",
});

type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context): Promise<Response> {
  const { path } = await context.params;
  const [prefix, target, ...rest] = path;
  const encode = (parts: string[]) => "/" + parts.map(encodeURIComponent).join("/");
  if (prefix === "bridge" && ["backend", "mcp"].includes(target)) {
    return dispatch(target === "mcp" ? mcp : backend, request, encode(rest)) as Promise<Response>;
  }
  if (prefix === "mcp") return dispatch(mcp, request, encode(path)) as Promise<Response>;
  const segments = prefix === "admin" ? ["v1", ...path.slice(1)] : path;
  return dispatch(backend, request, "/api" + encode(segments)) as Promise<Response>;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE, handle as HEAD, handle as OPTIONS };
