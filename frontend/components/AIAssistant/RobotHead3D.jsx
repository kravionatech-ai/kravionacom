"use client";

import React, { useEffect, useState, useRef } from "react";

/**
 * RobotHead3D.jsx
 * Expressive, warm human-like 3D advisor companion (zero external image files).
 * - Smooth 60/120fps DOM-ref transforms (zero React setState inside RAF)
 * - Natural eyelid blinking, cursor-tracking eye gaze, and expressive eyebrows
 * - Idle floating bob, gentle 3D tilt, and warm Kraviona brand styling
 */
export default function RobotHead3D({
  expression = "idle",
  isSpeaking = false,
  viseme = 0,
  speechBubble = null,
  onClick = () => {},
  size = "md",
  overrideGaze = null,
}) {
  const containerRef = useRef(null);
  const headAssemblyRef = useRef(null);
  const gazeGroupRef = useRef(null);
  const glareRef = useRef(null);

  const targetGazeRef = useRef({ x: 0, y: 0 });
  const currentGazeRef = useRef({ x: 0, y: 0 });
  const overrideGazeRef = useRef(overrideGaze);

  const [isBlinking, setIsBlinking] = useState(false);
  const [isHoveredInteractive, setIsHoveredInteractive] = useState(false);

  const idleTimerRef = useRef(null);
  const blinkTimerRef = useRef(null);
  const animFrameRef = useRef(null);

  useEffect(() => {
    overrideGazeRef.current = overrideGaze;
  }, [overrideGaze]);

  // Natural eyelid blinking loop with occasional quick double-blink
  useEffect(() => {
    let mounted = true;
    const triggerBlink = (canDouble = true) => {
      if (!mounted) return;
      setIsBlinking(true);
      setTimeout(() => {
        if (!mounted) return;
        setIsBlinking(false);
        if (canDouble && Math.random() < 0.25) {
          blinkTimerRef.current = setTimeout(() => triggerBlink(false), 180);
        } else {
          const nextInterval = 2800 + Math.random() * 2800;
          blinkTimerRef.current = setTimeout(() => triggerBlink(true), nextInterval);
        }
      }, 130);
    };

    blinkTimerRef.current = setTimeout(() => triggerBlink(true), 2400);
    return () => {
      mounted = false;
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    };
  }, []);

  // Frame-rate-independent DOM-ref animation loop (zero React re-renders per frame)
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = overrideGazeRef.current || targetGazeRef.current;
      const cur = currentGazeRef.current;
      const smooth = 1 - Math.exp(-8.5 * dt);

      cur.x += (target.x - cur.x) * smooth;
      cur.y += (target.y - cur.y) * smooth;

      const t = now * 0.0022;
      const idleBobY = Math.sin(t) * 3.4;
      const idleBobTilt = Math.sin(t * 0.85) * 1.6;
      const breatheScale = 1 + Math.sin(t * 1.1) * 0.015;

      const offsetX = cur.x * 8;
      const offsetY = cur.y * 7 + idleBobY;
      const rotateY = cur.x * 16;
      const rotateX = -cur.y * 13;
      const rotateZ = cur.x * 3.2 + idleBobTilt;

      if (headAssemblyRef.current) {
        headAssemblyRef.current.style.transform =
          `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0px) ` +
          `rotateY(${rotateY.toFixed(2)}deg) rotateX(${rotateX.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) ` +
          `scale(${breatheScale.toFixed(4)})`;
      }

      if (gazeGroupRef.current) {
        const pupilX = (cur.x * 3.8).toFixed(2);
        const pupilY = (cur.y * 2.6).toFixed(2);
        gazeGroupRef.current.setAttribute("transform", `translate(${pupilX}, ${pupilY})`);
      }

      if (glareRef.current) {
        glareRef.current.style.transform = `translate3d(${(-offsetX * 0.3).toFixed(2)}px, ${(-offsetY * 0.2).toFixed(2)}px, 0px)`;
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Global pointer & interactive element hover tracking
  useEffect(() => {
    const resetToNeutral = () => {
      targetGazeRef.current = { x: 0, y: 0 };
      setIsHoveredInteractive(false);
    };

    const handlePointerMove = (e) => {
      if (!containerRef.current) return;
      const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
      const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY);
      if (clientX === undefined || clientY === undefined) return;

      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = clientX - centerX;
      const deltaY = clientY - centerY;
      const distance = Math.hypot(deltaX, deltaY) || 1;
      const maxDistance = Math.max(window.innerWidth, window.innerHeight) * 0.75;
      const intensity = Math.min(1, Math.max(0.15, distance / maxDistance));

      targetGazeRef.current = {
        x: (deltaX / distance) * intensity,
        y: (deltaY / distance) * intensity,
      };

      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(resetToNeutral, 3000);
    };

    const handleMouseOver = (e) => {
      const target = e.target;
      if (!target || !(target instanceof HTMLElement)) return;
      const interactive = target.closest("a, button, input, textarea, select, [role='button'], .card");
      if (interactive) {
        setIsHoveredInteractive(true);
      }
    };

    const handleMouseOut = (e) => {
      const target = e.target;
      if (target && target.closest && target.closest("a, button, input, textarea, select, [role='button'], .card")) {
        setIsHoveredInteractive(false);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseover", handleMouseOver, { passive: true });
    document.addEventListener("mouseout", handleMouseOut, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  const sizeClasses = {
    sm: "w-[54px] h-[54px] sm:w-[60px] sm:h-[60px]",
    md: "w-[62px] h-[62px] sm:w-[70px] sm:h-[70px]",
    lg: "w-[74px] h-[74px] sm:w-[84px] sm:h-[84px]",
  }[size] || "w-[62px] h-[62px] sm:w-[70px] sm:h-[70px]";

  const activeExpression = isHoveredInteractive && expression === "idle" ? "curious" : expression;
  const eyeScaleY = isBlinking ? 0.08 : 1;

  const renderMouth = () => {
    if (isSpeaking) {
      const openAmount = 66 + (viseme || 0.45) * 6;
      return (
        <path
          d={`M 43 65 Q 50 ${openAmount} 57 65 Q 50 63 43 65 Z`}
          fill="#B54629"
        />
      );
    }
    if (activeExpression === "happy") {
      return (
        <path
          d="M 41 64 Q 50 73 59 64"
          fill="none"
          stroke="#B54629"
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    }
    if (activeExpression === "curious") {
      return (
        <path
          d="M 44 65 Q 51 69 57 64"
          fill="none"
          stroke="#B54629"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      );
    }
    if (activeExpression === "thinking") {
      return (
        <path
          d="M 45 66 Q 50 64 55 66"
          fill="none"
          stroke="#B54629"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
    }
    return (
      <path
        d="M 43 64.5 Q 50 70 57 64.5"
        fill="none"
        stroke="#B54629"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    );
  };

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      className={`relative cursor-pointer select-none transition-transform duration-200 hover:scale-108 active:scale-95 bg-transparent border-0 shadow-none ${sizeClasses}`}
      style={{ perspective: "600px" }}
      role="button"
      tabIndex={0}
      aria-label="Kraviona Human Tech Advisor"
    >
      {/* Contextual Speech Bubble */}
      {speechBubble && (
        <div className="pointer-events-none absolute bottom-full right-0 mb-2.5 w-52 rounded-xl border border-[#2D6E7A]/25 bg-white/95 px-3 py-2 text-[11px] font-medium leading-snug text-[#1A3840] shadow-lg backdrop-blur-md">
          {speechBubble}
        </div>
      )}

      {/* Online Status Beacon */}
      <span className="absolute -top-0.5 -right-0.5 z-20 pointer-events-none flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white shadow-xs" />
      </span>

      {/* 3D Floating Human Advisor Assembly */}
      <div
        ref={headAssemblyRef}
        className="relative w-full h-full will-change-transform bg-transparent"
        style={{ transformStyle: "preserve-3d" }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_18px_rgba(26,56,64,0.22)]" aria-hidden="true">
          <defs>
            <linearGradient id="advisorSkin" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FBE0C6" />
              <stop offset="100%" stopColor="#F0BC91" />
            </linearGradient>
            <linearGradient id="advisorHair" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E3F48" />
              <stop offset="100%" stopColor="#12272D" />
            </linearGradient>
            <linearGradient id="advisorSuit" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#146770" />
              <stop offset="100%" stopColor="#0C454B" />
            </linearGradient>
          </defs>

          {/* Subtle Halo Ring */}
          <circle cx="50" cy="50" r="46" fill="#FEFCF9" stroke="#D5E5E8" strokeWidth="2.5" />

          {/* Shoulders / Collar */}
          <path d="M 22 89 C 27 76, 37 71, 50 71 C 63 71, 73 76, 78 89" fill="url(#advisorSuit)" />
          <path d="M 41 71.5 L 50 82 L 59 71.5" fill="#FEFCF9" />

          {/* Neck */}
          <rect x="43" y="62" width="14" height="12" rx="6" fill="#EEB98D" />

          {/* Ears */}
          <circle cx="26.5" cy="50" r="5.5" fill="#EEB98D" />
          <circle cx="73.5" cy="50" r="5.5" fill="#EEB98D" />

          {/* Hair Crown */}
          <path d="M 24 46 C 24 25, 36 16, 50 16 C 64 16, 76 25, 76 46 L 76 50 L 24 50 Z" fill="url(#advisorHair)" />

          {/* Face */}
          <rect x="27" y="25" width="46" height="45" rx="22" fill="url(#advisorSkin)" />

          {/* Hair Fringe */}
          <path d="M 26.5 41 C 28 28, 37 22, 51 22 C 63 22, 71.5 27.5, 73.5 38 C 67 32.5, 58 31.5, 49 32.5 C 40 33.5, 32 36.5, 26.5 41 Z" fill="url(#advisorHair)" />

          {/* Expressive Eyebrows */}
          <path
            d={activeExpression === "curious" ? "M 34 40 Q 39 36.5 44 39.5" : "M 34 41 Q 39 38.5 44 41"}
            fill="none"
            stroke="#1A3840"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d={activeExpression === "curious" ? "M 56 39.5 Q 61 36.5 66 40" : "M 56 41 Q 61 38.5 66 41"}
            fill="none"
            stroke="#1A3840"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Eyes (Natural sclera + tracking iris/pupil + blink) */}
          <g style={{ transform: `scaleY(${eyeScaleY})`, transformOrigin: "50px 49px", transition: "transform 90ms ease-out" }}>
            {activeExpression === "happy" ? (
              <>
                <path d="M 34 50 Q 39 44 44 50" fill="none" stroke="#1A3840" strokeWidth="3" strokeLinecap="round" />
                <path d="M 56 50 Q 61 44 66 50" fill="none" stroke="#1A3840" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="39" cy="49" rx="5.2" ry="5.6" fill="#FFFFFF" />
                <ellipse cx="61" cy="49" rx="5.2" ry="5.6" fill="#FFFFFF" />
                <g ref={gazeGroupRef}>
                  <circle cx="39" cy="49" r="3.1" fill="#1A3840" />
                  <circle cx="61" cy="49" r="3.1" fill="#1A3840" />
                  <circle cx="40.1" cy="47.8" r="1.1" fill="#FFFFFF" />
                  <circle cx="62.1" cy="47.8" r="1.1" fill="#FFFFFF" />
                </g>
              </>
            )}
          </g>

          {/* Warm Cheeks */}
          <ellipse cx="33" cy="57" rx="4" ry="2.3" fill="#E88A6E" opacity="0.35" />
          <ellipse cx="67" cy="57" rx="4" ry="2.3" fill="#E88A6E" opacity="0.35" />

          {/* Nose */}
          <path d="M 49.5 52 Q 51.5 56 49 57.5" fill="none" stroke="#D99B6C" strokeWidth="1.8" strokeLinecap="round" />

          {/* Mouth */}
          {renderMouth()}

          {/* Sleek Support Headset */}
          <path d="M 24.5 48 C 24.5 27, 36 18, 50 18 C 64 18, 75.5 27, 75.5 48" fill="none" stroke="#2D6E7A" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="20.5" y="43.5" width="5.5" height="12" rx="2.75" fill="#C85A3C" />
          <rect x="74" y="43.5" width="5.5" height="12" rx="2.75" fill="#2D6E7A" />
          <path d="M 23.5 54.5 C 25.5 62, 32 65.5, 40 65.5" fill="none" stroke="#2D6E7A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="40.5" cy="65.5" r="2.2" fill="#C85A3C" />
        </svg>

        {/* Subtle glare layer */}
        <div
          ref={glareRef}
          className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-transparent via-white/15 to-transparent"
        />
      </div>
    </div>
  );
}