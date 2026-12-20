"use client";

import { useEffect, useRef } from "react";
import { STORAGE_KEY } from "@/lib/consent.mjs";
import { usePathname } from "next/navigation";

export default function GAPageTracker({ measurementId = "G-WKDGR26N2Q" }) {
  const pathname = usePathname();
  const isInitialMount = useRef(true);
  const activeId = (typeof measurementId === "string" ? measurementId : "G-WKDGR26N2Q").trim();

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    try {
      if (JSON.parse(localStorage.getItem(STORAGE_KEY))?.analytics !== true) return;
    } catch {
      return;
    }
    const url = pathname;

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "page_view",
      page_path: url,
      page_location: window.location.origin + pathname,
      page_title: document.title,
      send_page_view: true,
    });

    if (activeId && typeof window.gtag === "function") {
      window.gtag("config", activeId, {
        page_path: url,
      });
    }
  }, [pathname, activeId]);

  return null;
}