"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { STORAGE_KEY, defaultGoogleConsentRules } from "@/lib/consent.mjs";

const DEFAULT_GTM_ID = "GTM-5LX2JWGD";
const DEFAULT_SWG_PRODUCT_ID = "CAow_su3DA:openaccess";

const loadScript = ({ id, src, crossOrigin, onLoad }) => {
  if (document.getElementById(id)) return;

  const script = document.createElement("script");
  script.id = id;
  script.src = src;
  script.async = true;
  script.defer = true;
  if (crossOrigin) script.crossOrigin = crossOrigin;
  if (onLoad) script.onload = onLoad;
  document.body.appendChild(script);
};

function readPreferences() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function ensureGtagAndConsent(gaId) {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  for (const rule of defaultGoogleConsentRules(readPreferences())) {
    window.gtag(
      "consent",
      "default",
      rule.region ? { ...rule.consent, region: rule.region } : rule.consent,
    );
  }

  if (gaId) {
    window.gtag("js", new Date());
  }
}

function loadGoogleTagManager(gtmId) {
  if (!gtmId) return;
  window.dataLayer = window.dataLayer || [];

  if (!document.getElementById("google-tag-manager-src")) {
    window.dataLayer.push({
      "gtm.start": new Date().getTime(),
      event: "gtm.js",
    });

    const script = document.createElement("script");
    script.id = "google-tag-manager-src";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.body.appendChild(script);
  }
}

function loadGoogleAnalyticsGtag(gaId, gtmEnabled) {
  if (!gaId || gtmEnabled) return;
  loadScript({
    id: "google-analytics-gtag",
    src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`,
    onLoad: () => {
      if (typeof window.gtag === "function") {
        window.gtag("config", gaId, { send_page_view: false });
      }
    },
  });
}

function loadGoogleNewsSwg(productId) {
  if (!productId) return;
  loadScript({
    id: "google-news-swg",
    src: "https://news.google.com/swg/js/v1/swg-basic.js",
    onLoad: () => {
      window.SWG_BASIC = window.SWG_BASIC || [];
      window.SWG_BASIC.push((basicSubscriptions) => {
        basicSubscriptions.init({
          type: "NewsArticle",
          isPartOfType: ["Product"],
          isPartOfProductId: productId,
          clientOptions: { theme: "light", lang: "en-GB" },
        });
      });
    },
  });
}

function loadMicrosoftClarity(clarityId) {
  if (!clarityId || document.getElementById("ms-clarity-script")) return;
  window.clarity =
    window.clarity ||
    function clarity() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
  loadScript({
    id: "ms-clarity-script",
    src: `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`,
  });
}

function loadMetaPixel(pixelId) {
  if (!pixelId || document.getElementById("meta-pixel-script")) return;
  if (typeof window.fbq !== "function") {
    const n = (window.fbq = function fbq() {
      if (n.callMethod) {
        n.callMethod.apply(n, arguments);
      } else {
        n.queue.push(arguments);
      }
    });
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
  }
  loadScript({
    id: "meta-pixel-script",
    src: "https://connect.facebook.net/en_US/fbevents.js",
  });
  window.fbq("init", pixelId);
  window.fbq("track", "PageView");
}

function trackInitialPageView(gtmEnabled, gaId) {
  if (typeof window === "undefined") return;

  const payload = {
    page_location: window.location.href,
    page_path: window.location.pathname + window.location.search,
    page_title: document.title,
  };

  if (gtmEnabled) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "page_view",
      ...payload,
    });
    return;
  }

  if (gaId && typeof window.gtag === "function") {
    window.gtag("event", "page_view", payload);
  }
}

export default function ThirdPartyScripts({ analyticsConfig = {} }) {
  const pathname = usePathname();
  const analyticsInitialized = useRef(false);
  const previousAnalyticsConsent = useRef(false);

  useEffect(() => {
    if (analyticsInitialized.current) return;
    analyticsInitialized.current = true;

    const gtmId = (
      typeof analyticsConfig?.googleTagManagerId === "string"
        ? analyticsConfig.googleTagManagerId
        : DEFAULT_GTM_ID
    ).trim();
    const gtmEnabled = analyticsConfig?.googleTagManagerEnabled !== false && Boolean(gtmId);
    const gaId = (
      typeof analyticsConfig?.googleAnalyticsId === "string"
        ? analyticsConfig.googleAnalyticsId
        : "G-WKDGR26N2Q"
    ).trim();

    ensureGtagAndConsent(gaId);
    if (gtmEnabled) {
      loadGoogleTagManager(gtmId);
    } else {
      loadGoogleAnalyticsGtag(gaId, false);
    }
    trackInitialPageView(gtmEnabled, gaId);
  }, [analyticsConfig]);

  useEffect(() => {
    previousAnalyticsConsent.current = readPreferences().analytics === true;

    const swgEnabled = analyticsConfig?.googleNewsSwgEnabled !== false;
    const swgProductId = swgEnabled
      ? (
          typeof analyticsConfig?.googleNewsSwgProductId === "string"
            ? analyticsConfig.googleNewsSwgProductId
            : DEFAULT_SWG_PRODUCT_ID
        ).trim()
      : "";
    const clarityId = (analyticsConfig?.microsoftClarityId || "").trim();
    const metaPixelId = (analyticsConfig?.metaPixelId || "").trim();

    const loadOnInteraction = () => {
      const preferences = readPreferences();
      if (preferences.advertising === true) {
        loadMetaPixel(metaPixelId);
      }
      if (preferences.functional === true) loadGoogleNewsSwg(swgProductId);
      if (preferences.analytics === true) loadMicrosoftClarity(clarityId);
      removeInteractionListeners();
    };

    const onConsentChange = ({ detail }) => {
      const nextAnalytics = detail?.analytics === true;
      const withdrewAnalytics = previousAnalyticsConsent.current && !nextAnalytics;
      previousAnalyticsConsent.current = nextAnalytics;

      // Reload on withdrawal to stop third-party scripts or cookies already active.
      if ((!detail?.advertising && (document.getElementById("google-adsense") || document.getElementById("meta-pixel-script"))) ||
          (!nextAnalytics && (document.getElementById("ms-clarity-script") || withdrewAnalytics)) ||
          (!detail?.functional && document.getElementById("google-news-swg"))) {
        window.location.reload();
        return;
      }
      loadOnInteraction();
    };

    const removeInteractionListeners = () => {
      window.removeEventListener("pointerdown", loadOnInteraction);
      window.removeEventListener("keydown", loadOnInteraction);
      window.removeEventListener("touchstart", loadOnInteraction);
      window.removeEventListener("scroll", loadOnInteraction);
    };

    window.addEventListener("kraviona_consent_updated", onConsentChange);
    window.addEventListener("pointerdown", loadOnInteraction, {
      once: true,
      passive: true,
    });
    window.addEventListener("keydown", loadOnInteraction, { once: true });
    window.addEventListener("touchstart", loadOnInteraction, {
      once: true,
      passive: true,
    });
    window.addEventListener("scroll", loadOnInteraction, {
      once: true,
      passive: true,
    });

    return () => {
      window.removeEventListener("kraviona_consent_updated", onConsentChange);
      removeInteractionListeners();
    };
  }, [analyticsConfig, pathname]);

  return null;
}
