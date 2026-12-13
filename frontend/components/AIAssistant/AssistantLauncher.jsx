"use client";

import React, { useState, useEffect } from "react";
import { X, MessageCircle } from "lucide-react";
import { HumanAdvisorAvatar } from "@/components/Common/HumanAdvisorIcon";

/**
 * AssistantLauncher.jsx
 * Interactive Human Tech Advisor launcher in bottom-right corner.
 */
export default function AssistantLauncher({ isOpen = false, onToggle = () => {} }) {
  const FULL_TEXT = "Tech Advisor";
  const [typedText, setTypedText] = useState("");
  const [isTypingComplete, setIsTypingComplete] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTypedText(FULL_TEXT);
      setIsTypingComplete(true);
      return;
    }

    let charIndex = 0;
    const interval = setInterval(() => {
      charIndex++;
      if (charIndex <= FULL_TEXT.length) {
        setTypedText(FULL_TEXT.slice(0, charIndex));
      } else {
        clearInterval(interval);
        setIsTypingComplete(true);
      }
    }, 65);

    return () => clearInterval(interval);
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <div
      onClick={onToggle}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-expanded={isOpen}
      aria-label={isOpen ? "Close Kraviona Tech Advisor" : "Open Kraviona Tech Advisor"}
      className="group fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex items-center gap-2 sm:gap-2.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-full bg-gradient-to-r from-[#1A3840] via-[#16434d] to-[#0f5960] text-white shadow-[0_8px_24px_rgba(26,56,64,0.38)] border border-white/25 cursor-pointer select-none transition-all duration-300 hover:scale-105 hover:border-[#E8622A]/70 hover:shadow-[0_10px_28px_rgba(15,89,96,0.45)] active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#2D6E7A] focus:ring-offset-2 animate-in fade-in slide-in-from-bottom-3"
    >
      <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF3F5] border border-white/40 shadow-inner overflow-visible">
        {isOpen ? (
          <X className="w-4 h-4 text-[#1A3840] transition-transform duration-200 group-hover:rotate-90" />
        ) : (
          <HumanAdvisorAvatar className="w-7 h-7 transition-transform duration-200 group-hover:scale-105" />
        )}

        {!isOpen && (
          <span className="absolute -bottom-0.5 -right-0.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-1 ring-[#1A3840]" />
          </span>
        )}
      </div>

      <div className="flex items-center text-[13px] font-semibold tracking-wide text-white pr-0.5">
        <span className="relative inline-block whitespace-nowrap">
          <span className="invisible" aria-hidden="true">{FULL_TEXT}</span>
          <span className="absolute inset-0 left-0">{typedText}</span>
        </span>
        {isTypingComplete ? (
          <MessageCircle className="w-3.5 h-3.5 text-[#F28C5E] ml-1.5" />
        ) : (
          <span
            className="inline-block w-[1.5px] h-3.5 ml-1 bg-[#F28C5E] align-middle animate-pulse"
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}