"use client";

import { useEffect } from "react";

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
    script.defer = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-5LX2JWGD";
    document.body.appendChild(script);
  }
}

// function loadChatbase() {
//   if (document.getElementById("FPeMkwsan4E1m6g8IGtSQ")) return;

//   window.chatbaseConfig = {
//     chatbotId: "FPeMkwsan4E1m6g8IGtSQ",
//     theme: { primaryColor: "#2A4A52" },
//     chatWindow: { width: "360px", height: "540px" },
//     launcher: { position: "bottom-right", size: "56px" },
//   };

//   if (!window.chatbase || window.chatbase("getState") !== "initialized") {
//     window.chatbase = (...args) => {
//       window.chatbase.q = window.chatbase.q || [];
//       window.chatbase.q.push(args);
//     };

//     window.chatbase = new Proxy(window.chatbase, {
//       get(target, prop) {
//         if (prop === "q") return target.q;
//         return (...args) => target(prop, ...args);
//       },
//     });
//   }

//   const script = document.createElement("script");
//   script.src = "https://www.chatbase.co/embed.min.js";
//   script.id = "FPeMkwsan4E1m6g8IGtSQ";
//   script.async = true;
//   script.defer = true;
//   document.body.appendChild(script);
// }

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

function trackPageView() {
  if (typeof window === "undefined") return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "page_view",
    page_location: window.location.href,
    page_path: window.location.pathname,
    send_page_view: true,
  });
}

export default function ThirdPartyScripts() {
  useEffect(() => {
    const onHistoryChange = () => trackPageView();
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function patchedPushState(...args) {
      const result = originalPushState.apply(this, args);
      onHistoryChange();
      return result;
    };

    window.history.replaceState = function patchedReplaceState(...args) {
      const result = originalReplaceState.apply(this, args);
      onHistoryChange();
      return result;
    };

    window.addEventListener("popstate", onHistoryChange);

    let loaded = false;
    const loadOnInteraction = () => {
      if (loaded) return;
      loaded = true;
      loadGoogleTagManager();
      trackPageView();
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
      window.removeEventListener("popstate", onHistoryChange);
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, []);

  return null;
}
