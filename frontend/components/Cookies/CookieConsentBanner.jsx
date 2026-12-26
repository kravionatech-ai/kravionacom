"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Cookie, ShieldCheck, X, Sliders, ChevronDown, ChevronUp, Lock } from "lucide-react";

import { STORAGE_KEY, googleConsent } from "@/lib/consent.mjs";

const DEFAULT_PREFERENCES = {
  necessary: true,
  analytics: false,
  functional: false,
  advertising: false,
  timestamp: null,
};

export default function CookieConsentBanner() {
  const bannerRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);

  const applyConsent = useCallback((prefs) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      const all = prefs.analytics && prefs.functional && prefs.advertising;
      document.cookie = `kraviona_cookie_consent=${all ? "all" : "essential"}; path=/; max-age=31536000; SameSite=Lax; Secure`;

      // Update Google Analytics Consent Mode if present
      if (typeof window !== "undefined" && typeof window.gtag === "function") {
        window.gtag("consent", "update", googleConsent(prefs));
      }

      window.dispatchEvent(new CustomEvent("kraviona_consent_updated", { detail: prefs }));
    } catch {
      // Storage access might be restricted in private browsing mode
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setMounted(true);
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setPreferences({ ...DEFAULT_PREFERENCES, ...parsed });
          setIsVisible(typeof parsed?.advertising !== "boolean" && parsed?.analytics === true);
        } else {
          setIsVisible(true);
        }
      } catch {
        setIsVisible(true);
      }
    }, 80);

    const handleOpenPreferences = () => {
      setIsVisible(true);
      setIsCustomizing(true);
    };

    window.addEventListener("open_cookie_preferences", handleOpenPreferences);
    return () => {
      clearTimeout(t);
      window.removeEventListener("open_cookie_preferences", handleOpenPreferences);
    };
  }, []);

  const handleAcceptAll = () => {
    const updated = {
      necessary: true,
      analytics: true,
      functional: true,
      advertising: true,
      timestamp: Date.now(),
    };
    setPreferences(updated);
    applyConsent(updated);
    setIsVisible(false);
    setIsCustomizing(false);
  };

  const handleRejectNonEssential = () => {
    const updated = {
      necessary: true,
      analytics: false,
      functional: false,
      advertising: false,
      timestamp: Date.now(),
    };
    setPreferences(updated);
    applyConsent(updated);
    setIsVisible(false);
    setIsCustomizing(false);
  };

  const handleSaveCustom = () => {
    const updated = {
      ...preferences,
      necessary: true,
      timestamp: Date.now(),
    };
    applyConsent(updated);
    setIsVisible(false);
    setIsCustomizing(false);
  };

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const open = Boolean(mounted && isVisible && !isCustomizing);
    root.classList.toggle("kraviona-cookie-open", open);

    const syncHeight = () => {
      const h = bannerRef.current?.getBoundingClientRect().height || 0;
      if (open && h > 0) {
        root.style.setProperty("--kraviona-cookie-h", `${Math.ceil(h)}px`);
      } else {
        root.style.removeProperty("--kraviona-cookie-h");
      }
    };

    syncHeight();
    let ro = null;
    if (open && typeof ResizeObserver !== "undefined" && bannerRef.current) {
      ro = new ResizeObserver(syncHeight);
      ro.observe(bannerRef.current);
    }
    window.addEventListener("resize", syncHeight);

    return () => {
      window.removeEventListener("resize", syncHeight);
      if (ro) ro.disconnect();
      root.classList.remove("kraviona-cookie-open");
      root.style.removeProperty("--kraviona-cookie-h");
    };
  }, [mounted, isVisible, isCustomizing]);

  if (!mounted || !isVisible) {
    return null;
  }

  return (
    <div
      ref={bannerRef}
      role="dialog"
      style={{ maxHeight: "calc(100dvh - 2rem)", overflowY: "auto" }}
      aria-live="polite"
      aria-label="Cookie Consent & Privacy Preferences"
      className={
        isCustomizing
          ? "fixed bottom-3 left-3 right-3 z-[9999] max-w-lg sm:left-6 sm:right-auto sm:bottom-5 shadow-2xl rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md p-4 text-slate-800 transition-all duration-300"
          : "fixed bottom-0 inset-x-0 z-[9999] border-t border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.08)] text-slate-800"
      }
    >
      <div
        className={
          isCustomizing
            ? "flex items-start gap-3"
            : "mx-auto max-w-7xl px-3 py-2 sm:px-6 sm:py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4"
        }
      >
        {isCustomizing ? (
          <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0f5960]/10 text-[#0f5960]">
            <Cookie className="h-5 w-5" />
          </div>
        ) : null}

        <div className={isCustomizing ? "flex-1 space-y-2.5" : "flex items-start sm:items-center justify-between gap-2 min-w-0"}>
          <div className="min-w-0">
            {isCustomizing ? (
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="sm:hidden text-[#0f5960]">
                    <Cookie className="h-4 w-4" />
                  </span>
                  We value your privacy &amp; cookie choices
                </h3>
                <button
                  type="button"
                  onClick={() => setIsVisible(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  aria-label="Close cookie banner"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            <p className={isCustomizing ? "mt-1 text-xs text-slate-600 leading-relaxed" : "text-[11px] sm:text-xs text-slate-600 leading-snug"}>
              Essential cookies keep this site secure. Optional analytics, preferences &amp; ads help measure traffic.{" "}
              <Link
                href="/privacy-policy#cookies"
                className="font-semibold text-[#0f5960] hover:text-[#e8622a] underline transition-colors whitespace-nowrap"
              >
                Privacy Policy
              </Link>
            </p>
          </div>

          {!isCustomizing ? (
            <button
              type="button"
              onClick={() => setIsVisible(false)}
              className="sm:hidden shrink-0 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Close cookie banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}

          {/* Granular Preferences Drawer */}
          {isCustomizing && (
            <div className="mt-2 space-y-2.5 pt-2.5 border-t border-slate-100">
              {/* Essential */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="pr-3">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                    <Lock className="w-3.5 h-3.5 text-[#0f5960]" />
                    <span>Essential &amp; Security (Required)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Required for anti-bot CAPTCHA protection, CSRF prevention, and basic site navigation.
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-200/80 px-2 py-1 rounded">
                  Always Active
                </span>
              </div>

              {/* Analytics */}
              <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-100 cursor-pointer hover:bg-slate-100/70 transition-colors">
                <div className="pr-3">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#e8622a]" />
                    <span>Performance &amp; Analytics</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Helps us understand aggregated user traffic via Google Analytics 4.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.analytics}
                  onChange={(e) =>
                    setPreferences((prev) => ({ ...prev, analytics: e.target.checked }))
                  }
                  className="h-4 w-4 rounded text-[#0f5960] focus:ring-[#0f5960]"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-100 cursor-pointer">
                <span className="pr-3 text-xs text-slate-700">
                  <strong className="block text-slate-900">Advertising</strong>
                  Allow ad partners to use cookies and data to personalise and measure ads.
                </span>
                <input
                  type="checkbox"
                  checked={preferences.advertising}
                  onChange={(e) => setPreferences((prev) => ({ ...prev, advertising: e.target.checked }))}
                  className="h-4 w-4 rounded text-[#0f5960]"
                />
              </label>
              {/* Functional */}
              <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-100 cursor-pointer hover:bg-slate-100/70 transition-colors">
                <div className="pr-3">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                    <Sliders className="w-3.5 h-3.5 text-[#047857]" />
                    <span>Functional &amp; AI Assistant Memory</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Remembers your AI assistant chat window status, language, and form guidance state.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.functional}
                  onChange={(e) =>
                    setPreferences((prev) => ({ ...prev, functional: e.target.checked }))
                  }
                  className="h-4 w-4 rounded text-[#0f5960] focus:ring-[#0f5960]"
                />
              </label>
            </div>
          )}

          {isCustomizing ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0f5960] transition-colors py-1.5 px-2 rounded-lg hover:bg-slate-100"
              >
                <Sliders className="w-3.5 h-3.5" />
                Hide Options
                <ChevronUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleSaveCustom}
                className="rounded-xl bg-[#0f5960] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0a454b] transition-all"
              >
                Save Preferences
              </button>
            </div>
          ) : null}
        </div>

        {!isCustomizing ? (
          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCustomizing(true)}
              className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-[#0f5960] transition-colors py-1.5 px-2 rounded-lg hover:bg-slate-100"
            >
              <Sliders className="w-3 h-3" />
              Customize
              <ChevronDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={handleRejectNonEssential}
              className="rounded-lg border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Only Essential
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className="rounded-lg bg-[#0f5960] px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm hover:bg-[#0a454b] transition-all whitespace-nowrap"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => setIsVisible(false)}
              className="hidden sm:inline-flex p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Close cookie banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
