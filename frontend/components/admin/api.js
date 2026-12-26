export const API_BASE_URL = "/api/admin";

export function apiUrl(path = "") {
  const cleanPath = String(path).replace(/^\/+/, "");
  return `${API_BASE_URL}/${cleanPath}`;
}

export async function readJson(response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

const ADMIN_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const DEFAULT_GET_CACHE_TTL_MS = 25 * 1000;
const getResponseCache = new Map();
const inFlightGetRequests = new Map();
let activeRefreshPromise = null;
let hasTriggeredAuthRedirect = false;

export function clearApiCache(prefix) {
  if (!prefix) {
    getResponseCache.clear();
    return;
  }
  const cleanPrefix = String(prefix).replace(/^\/+/, "");
  for (const key of getResponseCache.keys()) {
    if (key.startsWith(cleanPrefix)) {
      getResponseCache.delete(key);
    }
  }
}

export function setClientAuthMarker() {
  if (typeof document === "undefined") return;
  document.cookie = `adminSession=1; path=/; SameSite=Lax; Max-Age=${ADMIN_SESSION_MAX_AGE_SECONDS}`;
  hasTriggeredAuthRedirect = false;
}

export function clearClientAuthCookies() {
  if (typeof document === "undefined") return;
  document.cookie = "adminSession=; path=/; SameSite=Lax; Max-Age=0";
  document.cookie = "accessToken=; path=/; SameSite=Lax; Max-Age=0";
  document.cookie = "refreshToken=; path=/; SameSite=Lax; Max-Age=0";
  clearApiCache();
}

function redirectToLoginOnce() {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/admin/login") || hasTriggeredAuthRedirect) {
    return;
  }
  hasTriggeredAuthRedirect = true;
  window.location.replace("/admin/login");
}

export async function refreshAuthSession() {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(apiUrl("/auth/refresh"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const data = await readJson(response);

      if (!response.ok || data?.success === false) {
        return false;
      }

      setClientAuthMarker();
      return true;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export async function apiRequest(path, options = {}) {
  const {
    _skipAuthRefresh = false,
    fresh = false,
    cacheTtlMs = DEFAULT_GET_CACHE_TTL_MS,
    ...fetchOptions
  } = options;
  const method = String(fetchOptions.method || "GET").toUpperCase();
  const cacheKey = String(path || "").replace(/^\/+/, "");
  const normalizedPath = cacheKey.split("?")[0];
  const cacheable = normalizedPath !== "me";
  const isAuthEndpoint =
    normalizedPath === "login" ||
    normalizedPath === "auth/refresh" ||
    normalizedPath === "refresh-token" ||
    normalizedPath === "auth/logout";

  if (method !== "GET") {
    clearApiCache();
  } else if (cacheable && !fresh && cacheTtlMs > 0 && !isAuthEndpoint) {
    const cached = getResponseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const existingFlight = inFlightGetRequests.get(cacheKey);
    if (existingFlight) {
      return existingFlight;
    }
  }

  const runRequest = async () => {
    const body = fetchOptions.body;
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;

    const headers = {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(fetchOptions.headers || {}),
    };

    const executeFetch = () =>
      fetch(apiUrl(path), {
        credentials: "include",
        ...fetchOptions,
        ...(!cacheable ? { cache: "no-store" } : {}),
        headers,
      });

    let response = await executeFetch();

    if (response.status === 401 && !_skipAuthRefresh && !isAuthEndpoint) {
      const refreshed = await refreshAuthSession();
      if (refreshed) {
        response = await executeFetch();
      } else {
        clearClientAuthCookies();
        redirectToLoginOnce();
      }
    }

    const data = await readJson(response);

    if (!response.ok || data?.success === false) {
      const err = new Error(
        data?.message || data?.error || `Request failed with ${response.status}`,
      );
      err.status = response.status;
      err.isAuthError = response.status === 401 || response.status === 403;
      throw err;
    }

    if (method === "GET" && cacheable && cacheTtlMs > 0 && !isAuthEndpoint) {
      if (getResponseCache.size >= 40) getResponseCache.delete(getResponseCache.keys().next().value);
        getResponseCache.set(cacheKey, {
        data,
        expiresAt: Date.now() + cacheTtlMs,
      });
    } else if (
      method !== "GET" &&
      !isAuthEndpoint &&
      !normalizedPath.startsWith("notifications/admin") &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new Event("kraviona-notifications-updated"));
    }

    return data;
  };

  if (method === "GET" && cacheable && !isAuthEndpoint) {
    const promise = runRequest().finally(() => {
      inFlightGetRequests.delete(cacheKey);
    });
    inFlightGetRequests.set(cacheKey, promise);
    return promise;
  }

  return runRequest();
}

export function formatDate(value, fallback = "-") {
  if (!value) return fallback;
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return fallback;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value, fallback = "-") {
  if (!value) return fallback;
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return fallback;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrency(value, currency = "INR") {
  const number = Number(value || 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(number);
}