"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function GAPageTracker({
  measurementId = "G-WKDGR26N2Q",
  gtmEnabled = true,
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isInitialMount = useRef(true);
  const activeId = (typeof measurementId === "string" ? measurementId : "G-WKDGR26N2Q").trim();

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const query = searchParams?.toString();
    const url = pathname + (query ? `?${query}` : "");
    const payload = {
      page_path: url,
      page_location: window.location.href,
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

    if (activeId && typeof window.gtag === "function") {
      window.gtag("event", "page_view", payload);
    }
  }, [pathname, searchParams, activeId, gtmEnabled]);

  return null;
}
