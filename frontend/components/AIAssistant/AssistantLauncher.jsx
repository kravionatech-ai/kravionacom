"use client";

import React from "react";
import { X } from "lucide-react";
import { KravionaRobotIcon } from "@/components/Common/KravionaRobotIcon";

/**
 * AssistantLauncher.jsx
 * Minimal circular Kraviona AI launcher symmetrically aligned below WhatsAppFloat.
 */
export default function AssistantLauncher({ isOpen = false, onToggle = () => {} }) {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <button
      type="button"
      onClick={onToggle}
      onKeyDown={handleKeyDown}
      aria-expanded={isOpen}
      aria-label={isOpen ? "Close Kraviona AI Assistant" : "Open Kraviona AI Assistant"}
      className="kraviona-assistant-float group fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-[#132B31] via-[#1A3840] to-[#0F5960] text-white shadow-[0_8px_22px_rgba(15,89,96,0.36)] border border-white/20 cursor-pointer select-none transition-all duration-200 hover:scale-108 hover:border-[#E8622A]/60 hover:shadow-[0_12px_28px_rgba(15,89,96,0.48)] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5960] focus-visible:ring-offset-2"
    >
      {isOpen ? (
        <X className="h-5 w-5 text-white transition-transform duration-200 group-hover:rotate-90" />
      ) : (
        <KravionaRobotIcon variant="dark" className="h-6 w-6 transition-transform duration-200 group-hover:scale-105" />
      )}

      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg border border-white/10 bg-[#1A3840] px-3 py-1.5 text-xs font-semibold text-white shadow-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:inline-block">
        {isOpen ? "Close AI" : "Ask Kraviona AI"}
      </span>
    </button>
  );
}
