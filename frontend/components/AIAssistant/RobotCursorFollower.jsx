"use client";

import React, { useEffect, useState, useRef } from "react";
import RobotHead3D from "./RobotHead3D";

/**
 * RobotCursorFollower.jsx
 * Silky-smooth cursor-following Human Tech Advisor companion.
 * - Frame-rate-independent exponential damping (60Hz / 120Hz / 144Hz consistent)
 * - Zero React state updates inside requestAnimationFrame (pure DOM-ref GPU transforms)
 * - Trailing offset (+26px X, +22px Y) keeps the cursor pointer 100% unobstructed
 * - Smart collision avoidance around active tooltips and the bottom-right dock
 */
export default function RobotCursorFollower({
  expression = "idle",
  isSpeaking = false,
  viseme = 0,
  speechBubble = null,
  overrideGaze = null,
  activeTooltipBounds = null,
  onClick = () => {},
  isOpen = false,
}) {
  const followerRef = useRef(null);
  const tiltRef = useRef(null);
  const activeTooltipBoundsRef = useRef(activeTooltipBounds);

  useEffect(() => {
    activeTooltipBoundsRef.current = activeTooltipBounds;
  }, [activeTooltipBounds]);

  const targetPosRef = useRef({ x: 300, y: 300 });
  const currentPosRef = useRef({ x: 300, y: 300 });
  const prevPosRef = useRef({ x: 300, y: 300 });
  const smoothTiltRef = useRef({ rx: 0, ry: 0, rz: 0 });

  const [mounted, setMounted] = useState(false);
  const [isHoveredInteractive, setIsHoveredInteractive] = useState(false);
  const animFrameRef = useRef(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isMobile = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
      if (isMobile) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    }
    const timer = setTimeout(() => {
      setMounted(true);
      if (typeof window !== "undefined") {
        const initialX = Math.max(80, window.innerWidth - 200);
        const initialY = Math.max(80, window.innerHeight - 210);
        targetPosRef.current = { x: initialX, y: initialY };
        currentPosRef.current = { x: initialX, y: initialY };
        prevPosRef.current = { x: initialX, y: initialY };
        if (followerRef.current) {
          followerRef.current.style.transform = `translate3d(${initialX}px, ${initialY}px, 0px)`;
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const handlePointerMove = (e) => {
      const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
      const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY);
      if (clientX === undefined || clientY === undefined) return;
      targetPosRef.current = { x: clientX, y: clientY };
    };

    const handleMouseOver = (e) => {
      const target = e.target;
      if (!target || !(target instanceof HTMLElement)) return;
      const interactive = target.closest("a, button, input, textarea, select, [role='button'], .card");
      setIsHoveredInteractive(Boolean(interactive));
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
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const cur = currentPosRef.current;
      const target = targetPosRef.current;
      const prev = prevPosRef.current;

      // Frame-rate-independent silky follow (~0.13 at 60fps)
      const followFactor = 1 - Math.exp(-8.5 * dt);
      cur.x += (target.x - cur.x) * followFactor;
      cur.y += (target.y - cur.y) * followFactor;

      const vx = (cur.x - prev.x) / (dt * 60);
      const vy = (cur.y - prev.y) / (dt * 60);
      prev.x = cur.x;
      prev.y = cur.y;

      const time = now * 0.0024;
      const speed = Math.hypot(vx, vy);
      const isResting = speed < 0.7;
      const bobY = isResting ? Math.sin(time) * 3.8 : 0;
      const bobTilt = isResting ? Math.sin(time * 0.85) * 1.4 : 0;

      const targetRz = Math.max(-18, Math.min(18, vx * 1.15)) + bobTilt;
      const targetRx = Math.max(-14, Math.min(14, -vy * 0.95));
      const targetRy = Math.max(-18, Math.min(18, vx * 1.05));

      const tiltSmooth = 1 - Math.exp(-10 * dt);
      const st = smoothTiltRef.current;
      st.rx += (targetRx - st.rx) * tiltSmooth;
      st.ry += (targetRy - st.ry) * tiltSmooth;
      st.rz += (targetRz - st.rz) * tiltSmooth;

      let renderX = cur.x + 26;
      let renderY = cur.y + 22 + bobY;

      const tb = activeTooltipBoundsRef.current;
      if (tb && typeof window !== "undefined") {
        const SIZE = 74;
        const CLEARANCE = 24;
        const boxLeft = tb.left - CLEARANCE;
        const boxRight = tb.right + CLEARANCE;
        const boxTop = tb.top - CLEARANCE;
        const boxBottom = tb.bottom + CLEARANCE;

        const overlaps =
          renderX < boxRight &&
          renderX + SIZE > boxLeft &&
          renderY < boxBottom &&
          renderY + SIZE > boxTop;

        const cursorInside =
          cur.x >= boxLeft &&
          cur.x <= boxRight &&
          cur.y >= boxTop &&
          cur.y <= boxBottom;

        if (overlaps || cursorInside) {
          if (boxRight + SIZE <= window.innerWidth - 16) {
            renderX = boxRight + 4;
            renderY = Math.max(16, Math.min(tb.top, window.innerHeight - SIZE - 16)) + bobY;
          } else if (boxLeft - SIZE >= 16) {
            renderX = boxLeft - SIZE - 4;
            renderY = Math.max(16, Math.min(tb.top, window.innerHeight - SIZE - 16)) + bobY;
          } else if (boxBottom + SIZE <= window.innerHeight - 16) {
            renderX = Math.max(16, Math.min(tb.left, window.innerWidth - SIZE - 16));
            renderY = boxBottom + 8 + bobY;
          } else {
            renderX = Math.max(16, Math.min(tb.left, window.innerWidth - SIZE - 16));
            renderY = Math.max(16, boxTop - SIZE - 8) + bobY;
          }
        }
      }

      if (typeof window !== "undefined") {
        renderX = Math.max(12, Math.min(renderX, window.innerWidth - 84));
        renderY = Math.max(12, Math.min(renderY, window.innerHeight - 84));

        const cornerX = window.innerWidth - 230;
        const cornerY = window.innerHeight - 155;
        if (renderX > cornerX && renderY > cornerY) {
          renderY = cornerY - 12;
        }
      }

      if (followerRef.current) {
        followerRef.current.style.transform = `translate3d(${renderX.toFixed(2)}px, ${renderY.toFixed(2)}px, 0px)`;
      }

      if (tiltRef.current) {
        tiltRef.current.style.transform = `rotateY(${st.ry.toFixed(2)}deg) rotateX(${st.rx.toFixed(2)}deg) rotateZ(${st.rz.toFixed(2)}deg)`;
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [mounted]);

  const effectiveGaze = overrideGaze;

  if (!mounted || isOpen) return null;

  return (
    <div
      ref={followerRef}
      className="hidden md:block fixed top-0 left-0 z-40 pointer-events-none select-none will-change-transform"
      style={{ transform: "translate3d(calc(100vw - 120px), calc(100vh - 140px), 0px)" }}
      aria-hidden="true"
    >
      <div className="relative flex items-center justify-center pointer-events-auto bg-transparent border-0 shadow-none">
        <div ref={tiltRef} style={{ transformStyle: "preserve-3d" }} className="will-change-transform bg-transparent">
          <RobotHead3D
            expression={isHoveredInteractive && expression === "idle" ? "curious" : activeTooltipBounds ? "curious" : expression}
            isSpeaking={isSpeaking}
            viseme={viseme}
            speechBubble={speechBubble}
            overrideGaze={effectiveGaze}
            size="md"
            onClick={onClick}
          />
        </div>
      </div>
    </div>
  );
}