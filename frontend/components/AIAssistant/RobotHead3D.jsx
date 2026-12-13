"use client";

import React, { useEffect, useState, useRef } from "react";

/**
 * RobotHead3D.jsx
 * Expressive 3D Kraviona Robot companion (zero external image assets).
 * - Smooth 60/120fps DOM-ref transforms (zero React setState inside RAF)
 * - Natural eyelid blinking, pointer-tracking glowing visor eyes, dynamic mouth & antenna pulse
 * - Sleek slate-teal & platinum Kraviona branding with warm coral accents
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

  useEffect(() => {
    let mounted = true;
    const triggerBlink = (canDouble = true) => {
      if (!mounted) return;
      setIsBlinking(true);
      setTimeout(() => {
        if (!mounted) return;
        setIsBlinking(false);
        if (canDouble && Math.random() < 0.25) {
          blinkTimerRef.current = setTimeout(() => triggerBlink(false), 170);
        } else {
          const nextInterval = 2600 + Math.random() * 2800;
          blinkTimerRef.current = setTimeout(() => triggerBlink(true), nextInterval);
        }
      }, 125);
    };

    blinkTimerRef.current = setTimeout(() => triggerBlink(true), 2200);
    return () => {
      mounted = false;
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    };
  }, []);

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
      const smooth = 1 - Math.exp(-9 * dt);

      cur.x += (target.x - cur.x) * smooth;
      cur.y += (target.y - cur.y) * smooth;

      const t = now * 0.0024;
      const idleBobY = Math.sin(t) * 3.6;
      const idleBobTilt = Math.sin(t * 0.85) * 1.8;
      const breatheScale = 1 + Math.sin(t * 1.1) * 0.016;

      const offsetX = cur.x * 8.5;
      const offsetY = cur.y * 7 + idleBobY;
      const rotateY = cur.x * 18;
      const rotateX = -cur.y * 14;
      const rotateZ = cur.x * 3.6 + idleBobTilt;

      if (headAssemblyRef.current) {
        headAssemblyRef.current.style.transform =
          `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0px) ` +
          `rotateY(${rotateY.toFixed(2)}deg) rotateX(${rotateX.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) ` +
          `scale(${breatheScale.toFixed(4)})`;
      }

      if (gazeGroupRef.current) {
        const pupilX = (cur.x * 4.2).toFixed(2);
        const pupilY = (cur.y * 2.8).toFixed(2);
        gazeGroupRef.current.setAttribute("transform", `translate(${pupilX}, ${pupilY})`);
      }

      if (glareRef.current) {
        glareRef.current.style.transform = `translate3d(${(-offsetX * 0.35).toFixed(2)}px, ${(-offsetY * 0.25).toFixed(2)}px, 0px)`;
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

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
      const maxDistance = Math.max(window.innerWidth, window.innerHeight) * 0.72;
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
      if (target.closest("a, button, input, textarea, select, [role='button'], .card")) {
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
    sm: "w-[56px] h-[56px] sm:w-[62px] sm:h-[62px]",
    md: "w-[64px] h-[64px] sm:w-[72px] sm:h-[72px]",
    lg: "w-[76px] h-[76px] sm:w-[86px] sm:h-[86px]",
  }[size] || "w-[64px] h-[64px] sm:w-[72px] sm:h-[72px]";

  const activeExpression = isHoveredInteractive && expression === "idle" ? "curious" : expression;
  const eyeScaleY = isBlinking ? 0.08 : 1;

  const renderVisorMouth = () => {
    if (isSpeaking) {
      const amp = 4 + (viseme || 0.5) * 5;
      return (
        <g>
          <rect x="39" y={62 - amp / 2} width="3" height={amp} rx="1.5" fill="#5EEAD4" />
          <rect x="44.5" y={62 - amp * 0.7} width="3" height={amp * 1.4} rx="1.5" fill="#38BDF8" />
          <rect x="50" y={62 - amp / 2} width="3" height={amp} rx="1.5" fill="#5EEAD4" />
          <rect x="55.5" y={62 - amp * 0.6} width="3" height={amp * 1.2} rx="1.5" fill="#E8622A" />
        </g>
      );
    }
    if (activeExpression === "happy") {
      return (
        <path
          d="M 41 61 Q 50 68 59 61"
          fill="none"
          stroke="#5EEAD4"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      );
    }
    if (activeExpression === "thinking") {
      return (
        <g>
          <circle cx="43" cy="62" r="1.8" fill="#5EEAD4" />
          <circle cx="50" cy="62" r="1.8" fill="#38BDF8" />
          <circle cx="57" cy="62" r="1.8" fill="#E8622A" />
        </g>
      );
    }
    if (activeExpression === "curious") {
      return (
        <path
          d="M 43 62 Q 51 64.5 57 60.5"
          fill="none"
          stroke="#5EEAD4"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      );
    }
    return (
      <path
        d="M 42.5 61.5 Q 50 66 57.5 61.5"
        fill="none"
        stroke="#5EEAD4"
        strokeWidth="2.5"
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
      aria-label="Kraviona AI Robot Companion"
    >
      {speechBubble && (
        <div className="pointer-events-none absolute bottom-full right-0 mb-2.5 w-52 rounded-2xl border border-[#0F5960]/20 bg-white/95 px-3 py-2 text-[11px] font-medium leading-snug text-[#1A3840] shadow-xl backdrop-blur-md">
          {speechBubble}
        </div>
      )}

      {/* Subtle Online Status Dot */}
      <span className="absolute top-2 right-1 z-20 pointer-events-none flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-white shadow-xs" />
      </span>

      <div
        ref={headAssemblyRef}
        className="relative w-full h-full will-change-transform bg-transparent"
        style={{ transformStyle: "preserve-3d" }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_12px_20px_rgba(26,56,64,0.28)]" aria-hidden="true">
          <defs>
            <linearGradient id="botHelmet3d" x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#EBF3F5" />
              <stop offset="100%" stopColor="#C8DDE2" />
            </linearGradient>
            <linearGradient id="botVisor3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1B3E47" />
              <stop offset="60%" stopColor="#0D252C" />
              <stop offset="100%" stopColor="#07171C" />
            </linearGradient>
            <radialGradient id="eyeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Antenna Stem + Glowing Coral Beacon */}
          <path d="M 50 13 L 50 23" stroke="#0F5960" strokeWidth="3.8" strokeLinecap="round" />
          <circle cx="50" cy="11" r="6" fill="#E8622A" />
          <circle cx="48.2" cy="9.2" r="2" fill="#FFE0D2" />

          {/* Ear Hubs */}
          <rect x="12" y="42" width="8.5" height="22" rx="4.25" fill="#0F5960" />
          <rect x="13.5" y="46" width="4" height="14" rx="2" fill="#E8622A" />
          <rect x="79.5" y="42" width="8.5" height="22" rx="4.25" fill="#0F5960" />
          <rect x="82.5" y="46" width="4" height="14" rx="2" fill="#E8622A" />

          {/* Robot Head Chassis */}
          <rect
            x="18"
            y="23"
            width="64"
            height="54"
            rx="22"
            fill="url(#botHelmet3d)"
            stroke="#0F5960"
            strokeWidth="2.6"
          />

          {/* Top Crown Accent */}
          <path d="M 38 26.5 H 62" stroke="#D5E7EB" strokeWidth="2.5" strokeLinecap="round" />

          {/* Dark Glossy Visor */}
          <rect
            x="24.5"
            y="32"
            width="51"
            height="36"
            rx="14"
            fill="url(#botVisor3d)"
            stroke="#2D6E7A"
            strokeWidth="1.5"
          />

          {/* Pointer-Tracking Glowing Eyes */}
          <g style={{ transform: `scaleY(${eyeScaleY})`, transformOrigin: "50px 47px", transition: "transform 85ms ease-out" }}>
            <g ref={gazeGroupRef}>
              {activeExpression === "happy" ? (
                <>
                  <path d="M 33 48 Q 38 41 43 48" fill="none" stroke="#38BDF8" strokeWidth="3.4" strokeLinecap="round" />
                  <path d="M 57 48 Q 62 41 67 48" fill="none" stroke="#38BDF8" strokeWidth="3.4" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="38" cy="46.5" r="8.5" fill="url(#eyeGlow)" />
                  <circle cx="62" cy="46.5" r="8.5" fill="url(#eyeGlow)" />
                  <ellipse cx="38" cy="46.5" rx="4.8" ry="5.6" fill="#38BDF8" />
                  <ellipse cx="62" cy="46.5" rx="4.8" ry="5.6" fill="#38BDF8" />
                  <circle cx="39.5" cy="44.3" r="1.7" fill="#FFFFFF" />
                  <circle cx="63.5" cy="44.3" r="1.7" fill="#FFFFFF" />
                </>
              )}
            </g>
          </g>

          {/* Animated LED Mouth */}
          {renderVisorMouth()}

          {/* Neck / Collar Base */}
          <rect x="37" y="77" width="26" height="8" rx="4" fill="#1A3840" />
          <rect x="44" y="79.5" width="12" height="3" rx="1.5" fill="#E8622A" />
        </svg>

        <div
          ref={glareRef}
          className="pointer-events-none absolute inset-2 rounded-2xl bg-gradient-to-tr from-transparent via-white/15 to-transparent"
        />
      </div>
    </div>
  );
}
