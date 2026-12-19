const RAW_BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_URI ||
  process.env.PUBLIC_BACKEND_URI ||
  process.env.BACKEND_PROXY_URL ||
  (typeof window === "undefined" ? "http://127.0.0.1:" + (process.env.PORT || "3000") + "/api/v1" : "/api/v1");

export const normalizeBackendBaseUrl = (value = RAW_BASE_URL) => {
  const baseUrl = String(value || "").replace(/\/+$/, "");

  if (baseUrl.endsWith("/api/v1")) return baseUrl;
  if (baseUrl.endsWith("/api")) return `${baseUrl}/v1`;
  return `${baseUrl}/api/v1`;
};

export const API_URL = normalizeBackendBaseUrl(RAW_BASE_URL);
