"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* Hover spotlight: while `active`, the whole page (nav included) is dimmed except a soft oval around `target`,
   which gets a faint emerald light. It re-measures only when the page scrolls or resizes (no per-frame work). Rendered in a portal so no transformed parent can break `position: fixed`.
   It needs no change to the target's z-index and never blocks the pointer. */
export default function SpotDim({ active, target, rx = 280, ry = 240, yRatio = 0.5 }: { active: boolean; target: React.RefObject<HTMLElement | null>; rx?: number; ry?: number; yRatio?: number }) {
  const [ready, setReady] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => setReady(true), []);
  /* follow the target for the first 0.8s (its height spring settles in that time), then only on scroll/resize. No work after that. */
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const upd = () => {
      const r = target.current?.getBoundingClientRect(), o = el.current;
      if (r && o) { o.style.setProperty("--x", `${r.left + r.width / 2}px`); o.style.setProperty("--y", `${r.top + r.height * yRatio}px`); }
    };
    const t0 = performance.now();
    const loop = () => { upd(); if (performance.now() - t0 < 800) raf = requestAnimationFrame(loop); };
    loop();
    addEventListener("scroll", upd, { passive: true, capture: true }); addEventListener("resize", upd);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", upd, true); removeEventListener("resize", upd); };
  }, [active, target, yRatio]);
  if (!ready) return null;
  return createPortal(
    <div ref={el} aria-hidden className="spot-dim" style={{
      position: "fixed", inset: 0, zIndex: 60, pointerEvents: "none", willChange: "opacity", opacity: active ? 1 : 0, transition: active ? "opacity .35s ease" : "opacity .2s ease",
      background: `radial-gradient(ellipse ${rx}px ${ry}px at var(--x, 50%) var(--y, 50%), rgba(110,231,183,.10) 0%, rgba(110,231,183,0) 52%, rgba(2,4,3,.8) 100%)`,
    }} />,
    document.body,
  );
}