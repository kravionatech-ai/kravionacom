"use client";

import React from "react";
import { X, ArrowUpRight } from "lucide-react";
import { KravionaRobotIcon } from "@/components/Common/KravionaRobotIcon";

/**
 * AssistantLauncher.jsx
 * Clean floating Kraviona AI Robot trigger docked neatly below WhatsAppFloat.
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
      className="group fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#132B31] via-[#1A3840] to-[#0F5960] pl-2 pr-4 py-1.5 text-white shadow-[0_10px_28px_rgba(15,89,96,0.38)] border border-white/15 cursor-pointer select-none transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8622A]/60 hover:shadow-[0_14px_32px_rgba(15,89,96,0.48)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5960] focus-visible:ring-offset-2"
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF3F5] shadow-inner">
        {isOpen ? (
          <X className="w-4 h-4 text-[#1A3840] transition-transform duration-200 group-hover:rotate-90" />
        ) : (
          <KravionaRobotIcon className="w-7 h-7 transition-transform duration-200 group-hover:scale-105" />
        )}
      </span>

      <span className="flex items-center gap-2 whitespace-nowrap text-[13px] font-bold tracking-tight">
        <span>{isOpen ? "Close AI" : "Ask Kraviona AI"}</span>
        {!isOpen && (
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <ArrowUpRight className="w-3 h-3 text-[#F28C5E]" />
          </span>
        )}
      </span>
    </button>
  );
}
