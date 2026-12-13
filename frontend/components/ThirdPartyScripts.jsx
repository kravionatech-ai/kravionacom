"use client";

import { useEffect } from "react";

const DEFAULT_GTM_ID = "GTM-5LX2JWGD";
const DEFAULT_ADSENSE_ACCOUNT = "ca-pub-2639855770462648";
const DEFAULT_SWG_PRODUCT_ID = "CAow_su3DA:openaccess";
const CONSENT_STORAGE_KEY = "kraviona_cookie_consent_v1";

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

function ensureGtagAndConsent(gaId) {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  let analyticsGranted = true;
  let functionalGranted = true;
  try {
    const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      analyticsGranted = parsed?.analytics !== false;
      functionalGranted = parsed?.functional !== false;
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }

  window.gtag("consent", "default", {
    analytics_storage: analyticsGranted ? "granted" : "denied",
    ad_storage: functionalGranted ? "granted" : "denied",
    functionality_storage: functionalGranted ? "granted" : "denied",
    security_storage: "granted",
  });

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
        window.gtag("config", gaId);
      }
    },
  });
}

function loadGoogleAdsense(adsenseAccount) {
  if (!adsenseAccount) return;
  if (window.location.pathname === "/") return;
  loadScript({
    id: "google-adsense",
    crossOrigin: "anonymous",
    src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseAccount)}`,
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

function trackInitialPageView() {
  if (typeof window === "undefined") return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "page_view",
    page_location: window.location.href,
    page_path: window.location.pathname + window.location.search,
    page_title: document.title,
    send_page_view: true,
  });
}

function injectHeadMarkup(html) {
  if (!html || !html.trim()) return [];
  const markerAttr = "data-kraviona-head-injected";
  document.head.querySelectorAll(`[${markerAttr}]`).forEach((el) => el.remove());

  const template = document.createElement("template");
  template.innerHTML = html;
  const added = [];

  Array.from(template.content.childNodes).forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.tagName === "SCRIPT") {
      const script = document.createElement("script");
      Array.from(node.attributes).forEach((attr) => script.setAttribute(attr.name, attr.value));
      script.textContent = node.textContent;
      script.setAttribute(markerAttr, "1");
      document.head.appendChild(script);
      added.push(script);
    } else {
      const clone = node.cloneNode(true);
      clone.setAttribute(markerAttr, "1");
      document.head.appendChild(clone);
      added.push(clone);
    }
  });

  return added;
}

export default function ThirdPartyScripts({ analyticsConfig = {}, headerCode = "" }) {
  useEffect(() => {
    const gtmId = (analyticsConfig?.googleTagManagerId ?? DEFAULT_GTM_ID).trim();
    const gtmEnabled = analyticsConfig?.googleTagManagerEnabled !== false && Boolean(gtmId);
    const gaId = (analyticsConfig?.googleAnalyticsId ?? "G-WKDGR26N2Q").trim();
    const adsenseEnabled = analyticsConfig?.googleAdsenseEnabled !== false;
    const adsenseAccount = adsenseEnabled
      ? (analyticsConfig?.googleAdsenseAccount ?? DEFAULT_ADSENSE_ACCOUNT).trim()
      : "";
    const swgEnabled = analyticsConfig?.googleNewsSwgEnabled !== false;
    const swgProductId = swgEnabled
      ? (analyticsConfig?.googleNewsSwgProductId ?? DEFAULT_SWG_PRODUCT_ID).trim()
      : "";
    const clarityId = (analyticsConfig?.microsoftClarityId || "").trim();

    ensureGtagAndConsent(gaId);
    if (gtmEnabled) {
      loadGoogleTagManager(gtmId);
    } else {
      loadGoogleAnalyticsGtag(gaId, false);
    }
    trackInitialPageView();

    const injectedNodes = injectHeadMarkup(headerCode);

    let deferredLoaded = false;
    const loadOnInteraction = () => {
      if (deferredLoaded) return;
      deferredLoaded = true;
      loadGoogleAdsense(adsenseAccount);
      loadGoogleNewsSwg(swgProductId);
      loadMicrosoftClarity(clarityId);
      removeInteractionListeners();
    };

    const removeInteractionListeners = () => {
      window.removeEventListener("pointerdown", loadOnInteraction);
      window.removeEventListener("keydown", loadOnInteraction);
      window.removeEventListener("touchstart", loadOnInteraction);
      window.removeEventListener("scroll", loadOnInteraction);
    };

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
      removeInteractionListeners();
      injectedNodes.forEach((node) => node.remove());
    };
  }, [analyticsConfig, headerCode]);

  return null;
}