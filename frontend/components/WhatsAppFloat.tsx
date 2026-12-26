"use client";

import Link from "next/link";
import { SOCIAL_LINKS } from "@/lib/social";

export function WhatsAppFloat() {
  return (
    <Link
      href={SOCIAL_LINKS.whatsappCTA}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Kraviona on WhatsApp"
      className="kraviona-whatsapp-float group fixed bottom-[76px] sm:bottom-[86px] right-4 sm:right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_22px_rgba(37,211,102,0.38)] border border-white/20 transition-all duration-200 hover:scale-108 hover:bg-[#20BD5A] hover:shadow-[0_12px_28px_rgba(37,211,102,0.52)] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="white"
        className="h-6 w-6 transition-transform duration-200 group-hover:scale-105"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.98.58 3.82 1.58 5.37L2 22l4.78-1.54c1.5 1 3.28 1.58 5.26 1.58 5.53 0 10.02-4.49 10.02-10.02C22.06 6.49 17.57 2 12.04 2zm0 18.2c-1.76 0-3.4-.52-4.78-1.42l-.34-.21-2.84.91.93-2.77-.23-.36A8.17 8.17 0 0 1 3.84 12.02c0-4.52 3.68-8.2 8.2-8.2 4.52 0 8.2 3.68 8.2 8.2 0 4.52-3.68 8.18-8.2 8.18zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.64.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.55-1.34-.76-1.84-.2-.48-.4-.42-.55-.43h-.47c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.43 1.03 2.6.12.17 1.77 2.7 4.28 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.08.14-1.18-.06-.1-.23-.16-.48-.28z"
        />
      </svg>

      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg border border-white/10 bg-[#1A3840] px-3 py-1.5 text-xs font-semibold text-white shadow-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:inline-block">
        Chat on WhatsApp
      </span>
    </Link>
  );
}
