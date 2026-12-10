"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function GAPageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isInitialMount = useRef(true);

  useEffect(() => {
    // Initial page_view is pushed by ThirdPartyScripts on mount.
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const query = searchParams?.toString();
    const url = pathname + (query ? `?${query}` : "");

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "page_view",
      page_path: url,
      page_location: window.location.href,
      page_title: document.title,
      send_page_view: true,
    });

    if (typeof window.gtag === "function") {
      window.gtag("config", "G-WKDGR26N2Q", {
        page_path: url,
      });
    }
  }, [pathname, searchParams]);

  return null;
}
