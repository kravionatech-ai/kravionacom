"use client";

import React from "react";

/**
 * Sleek Kraviona Robot Mascot icon matched to brand teal (#0F5960 / #1A3840)
 * and warm coral (#E8622A) with glowing expressive visor eyes.
 */
export function KravionaRobotIcon({ className = "w-7 h-7" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kravBotShell" x1="12" y1="14" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DCECEF" />
        </linearGradient>
        <linearGradient id="kravBotVisor" x1="16" y1="24" x2="48" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A3840" />
          <stop offset="100%" stopColor="#0A2026" />
        </linearGradient>
      </defs>

      {/* Antenna */}
      <path d="M32 10V17" stroke="#0F5960" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="8.5" r="4" fill="#E8622A" />
      <circle cx="31" cy="7.5" r="1.3" fill="#FFD6C4" />

      {/* Side Ear Pods */}
      <rect x="7" y="27" width="6" height="14" rx="3" fill="#E8622A" />
      <rect x="51" y="27" width="6" height="14" rx="3" fill="#E8622A" />

      {/* Robot Head Shell */}
      <rect
        x="11"
        y="17"
        width="42"
        height="34"
        rx="14"
        fill="url(#kravBotShell)"
        stroke="#0F5960"
        strokeWidth="2.2"
      />

      {/* Glossy Visor */}
      <rect x="16" y="23" width="32" height="22" rx="9" fill="url(#kravBotVisor)" />

      {/* Expressive Glowing Eyes */}
      <circle cx="25.5" cy="33" r="3.4" fill="#38BDF8" />
      <circle cx="38.5" cy="33" r="3.4" fill="#38BDF8" />
      <circle cx="26.5" cy="31.8" r="1.2" fill="#FFFFFF" />
      <circle cx="39.5" cy="31.8" r="1.2" fill="#FFFFFF" />

      {/* Friendly Smile */}
      <path
        d="M27.5 39.5C29.5 41.8 34.5 41.8 36.5 39.5"
        stroke="#5EEAD4"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Neck / Collar Base */}
      <rect x="24" y="51" width="16" height="5" rx="2.5" fill="#0F5960" />
    </svg>
  );
}

export default KravionaRobotIcon;
