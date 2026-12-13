"use client";

import React from "react";

/**
 * Crisp 24x24 geometric Robot icon designed for clean integer alignment.
 * - variant="dark": crisp white strokes/eyes on dark teal circular button
 * - variant="light": deep teal strokes/eyes on light card backgrounds
 */
export function KravionaRobotIcon({ className = "w-6 h-6", variant = "light" }) {
  const isDark = variant === "dark";
  const fg = isDark ? "#FFFFFF" : "#1A3840";
  const eye = isDark ? "#5EEAD4" : "#0F5960";

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Antenna */}
      <path
        d="M12 4.5V7"
        stroke={fg}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="12" cy="3.5" r="1.4" fill="#E8622A" />

      {/* Clean Rounded Robot Head */}
      <rect
        x="4.5"
        y="7"
        width="15"
        height="11.5"
        rx="4"
        stroke={fg}
        strokeWidth="1.9"
      />

      {/* Side Ears */}
      <path
        d="M2.5 11.5V14M21.5 11.5V14"
        stroke="#E8622A"
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* Expressive Glowing Eyes */}
      <circle cx="9.25" cy="12" r="1.35" fill={eye} />
      <circle cx="14.75" cy="12" r="1.35" fill={eye} />

      {/* Subtle Smile */}
      <path
        d="M9.5 15.25C10.3 15.95 13.7 15.95 14.5 15.25"
        stroke={fg}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default KravionaRobotIcon;
