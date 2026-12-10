"use client";

import { useEffect } from "react";

const GTM_ID = "GTM-5LX2JWGD";
const CONSENT_STORAGE_KEY = "kraviona_cookie_consent_v1";

const loadScript = ({ id, src, onLoad }) => {
  if (document.getElementById(id)) return;

  const script = document.createElement("script");
  script.id = id;
  script.src = src;
  script.async = true;
  script.defer = true;
  if (onLoad) script.onload = onLoad;
  document.body.appendChild(script);
};

function ensureGtagAndConsent() {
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
}

function loadGoogleTagManager() {
  window.dataLayer = window.dataLayer || [];

  if (!document.getElementById("google-tag-manager-src")) {
    window.dataLayer.push({
      "gtm.start": new Date().getTime(),
      event: "gtm.js",
    });

    const script = document.createElement("script");
    script.id = "google-tag-manager-src";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.body.appendChild(script);
  }
}

function loadGoogleAdsense() {
  if (window.location.pathname === "/") return;
  if (document.getElementById("google-adsense")) return;

  const script = document.createElement("script");
  script.id = "google-adsense";
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src =
    "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2639855770462648";
  document.body.appendChild(script);
}

function loadGoogleNewsSwg() {
  loadScript({
    id: "google-news-swg",
    src: "https://news.google.com/swg/js/v1/swg-basic.js",
    onLoad: () => {
      window.SWG_BASIC = window.SWG_BASIC || [];
      window.SWG_BASIC.push((basicSubscriptions) => {
        basicSubscriptions.init({
          type: "NewsArticle",
          isPartOfType: ["Product"],
          isPartOfProductId: "CAow_su3DA:openaccess",
          clientOptions: { theme: "light", lang: "en-GB" },
        });
      });
    },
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

export default function ThirdPartyScripts() {
  useEffect(() => {
    // Load GTM immediately on mount so passive/bounced visits are accurately measured in GA4.
    ensureGtagAndConsent();
    loadGoogleTagManager();
    trackInitialPageView();

    let deferredLoaded = false;
    const loadOnInteraction = () => {
      if (deferredLoaded) return;
      deferredLoaded = true;
      loadGoogleAdsense();
      loadGoogleNewsSwg();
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
    };
  }, []);

  return null;
}
