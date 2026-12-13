import React from "react";

/**
 * HumanAdvisorAvatar
 * Warm, approachable human tech advisor avatar used across Kraviona's
 * assistant launcher, chat panel, and companion surfaces.
 */
export function HumanAdvisorAvatar({ className = "w-5 h-5" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {/* Background circle */}
      <circle cx="20" cy="20" r="19" fill="#EAF3F5" stroke="#2D6E7A" strokeWidth="1.5" />

      {/* Shoulders / Teal Blazer Collar */}
      <path
        d="M8.5 34.5C10.4 29.2 14.8 27 20 27C25.2 27 29.6 29.2 31.5 34.5"
        fill="#0F5960"
      />
      <path d="M16.5 27.3L20 31.5L23.5 27.3" fill="#FEFCF9" />

      {/* Neck */}
      <rect x="17.2" y="22.8" width="5.6" height="5" rx="2.5" fill="#F2C29B" />

      {/* Ears */}
      <circle cx="11.8" cy="17.8" r="2.1" fill="#E8B088" />
      <circle cx="28.2" cy="17.8" r="2.1" fill="#E8B088" />

      {/* Hair back / top */}
      <path
        d="M11.2 16.2C11.2 10.6 15.1 7.2 20 7.2C24.9 7.2 28.8 10.6 28.8 16.2V17.5H11.2V16.2Z"
        fill="#1A3840"
      />

      {/* Face */}
      <rect x="12.2" y="10.2" width="15.6" height="14.5" rx="7.6" fill="#F7CFAF" />

      {/* Styled Hair Fringe */}
      <path
        d="M12.1 15.2C12.8 11 16 9.1 20.5 9.1C24.5 9.1 27.2 11.1 27.9 14.5C25.8 12.6 22.8 12.2 19.6 12.6C16.7 13 14.1 14 12.1 15.2Z"
        fill="#1A3840"
      />

      {/* Warm Human Eyes */}
      <circle cx="16.5" cy="17.3" r="1.25" fill="#1A3840" />
      <circle cx="23.5" cy="17.3" r="1.25" fill="#1A3840" />
      <circle cx="16.9" cy="16.9" r="0.4" fill="#FFFFFF" />
      <circle cx="23.9" cy="16.9" r="0.4" fill="#FFFFFF" />

      {/* Eyebrows */}
      <path d="M14.7 14.9C15.6 14.3 17.2 14.3 18 14.8" stroke="#1A3840" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M22 14.8C22.8 14.3 24.4 14.3 25.3 14.9" stroke="#1A3840" strokeWidth="1.1" strokeLinecap="round" />

      {/* Subtle Warm Cheeks */}
      <circle cx="14.4" cy="19.7" r="1.3" fill="#E88A6E" opacity="0.35" />
      <circle cx="25.6" cy="19.7" r="1.3" fill="#E88A6E" opacity="0.35" />

      {/* Friendly Smile */}
      <path
        d="M17.2 20.8C18.3 22 21.7 22 22.8 20.8"
        stroke="#B54629"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Sleek Support Headset Band & Mic */}
      <path
        d="M11.3 17.2C11.3 11.4 15.2 7.8 20 7.8C24.8 7.8 28.7 11.4 28.7 17.2"
        stroke="#2D6E7A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <rect x="9.8" y="15.8" width="2.4" height="4.2" rx="1.2" fill="#C85A3C" />
      <path d="M11.2 19.6C12 21.6 14.2 22.4 16.2 22.4" stroke="#2D6E7A" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="16.6" cy="22.4" r="1" fill="#C85A3C" />
    </svg>
  );
}

export default HumanAdvisorAvatar;