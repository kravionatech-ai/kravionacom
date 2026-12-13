"use client";

import React from "react";

/**
 * Sleek geometric Kraviona Robot icon.
 * - variant="dark": crisp white silhouette + mint LED eyes + coral antenna node (for dark teal circular dock)
 * - variant="light": deep teal silhouette + glowing sky-mint visor eyes + coral antenna node (for light surfaces)
 */
export function KravionaRobotIcon({ className = "w-6 h-6", variant = "light" }) {
  const isDark = variant === "dark";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Antenna */}
      <path
        d="M16 4.5V8"
        stroke={isDark ? "#EAF3F5" : "#0F5960"}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="4" r="2" fill="#E8622A" />

      {/* Side Ear Sensors */}
      <rect
        x="3.5"
        y="13.5"
        width="2.5"
        height="7"
        rx="1.25"
        fill={isDark ? "#F28C5E" : "#E8622A"}
      />
      <rect
        x="26"
        y="13.5"
        width="2.5"
        height="7"
        rx="1.25"
        fill={isDark ? "#F28C5E" : "#E8622A"}
      />

      {/* Sleek Head Chassis */}
      <rect
        x="6"
        y="8"
        width="20"
        height="17"
        rx="7.5"
        fill={isDark ? "#FFFFFF" : "#1A3840"}
      />

      {/* Visor Glass */}
      <rect
        x="9"
        y="11.5"
        width="14"
        height="9.5"
        rx="4.2"
        fill={isDark ? "#0D2A31" : "#0B2228"}
      />

      {/* Glowing Pill Eyes */}
      <rect x="11.8" y="14.2" width="2.6" height="3.8" rx="1.3" fill="#38BDF8" />
      <rect x="17.6" y="14.2" width="2.6" height="3.8" rx="1.3" fill="#38BDF8" />

      {/* Subtle Bottom Accent Bar */}
      <rect
        x="12.5"
        y="22.3"
        width="7"
        height="1.5"
        rx="0.75"
        fill={isDark ? "#0F5960" : "#5EEAD4"}
      />
    </svg>
  );
}

export default KravionaRobotIcon;
