"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** One-line, horizontally scrollable row: mouse wheel over the row, swipe, trackpad or the arrow buttons. */
export default function HScroll({ children, resetKey }: { children: React.ReactNode; resetKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const [can, setCan] = useState({ l: false, r: false });

  const update = useCallback(() => {
    const el = ref.current; if (!el) return;
    setCan({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update(); const el = ref.current!; const ro = new ResizeObserver(update); ro.observe(el);
    return () => ro.disconnect();
  }, [update, children]);

  useEffect(() => { stopRef.current(); ref.current?.scrollTo({ left: 0 }); }, [resetKey]);

  // Wheel over the row scrolls it sideways with easing. The animation keeps its own float position, always
  // finishes, and is cancelled by any other input (touch, drag, arrows), so it can never pull the row back.
  useEffect(() => {
    const el = ref.current!; let pos = 0, target = 0, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    stopRef.current = stop;
    const tick = () => {
      pos += (target - pos) * 0.2;
      if (Math.abs(target - pos) < 0.6) { el.scrollLeft = target; raf = 0; return; }
      el.scrollLeft = pos; raf = requestAnimationFrame(tick);
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // pinch zoom / native sideways gestures
      const max = el.scrollWidth - el.clientWidth; if (max <= 0) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      const base = raf ? target : el.scrollLeft;
      const next = Math.max(0, Math.min(max, base + dy));
      if (next === base) return; // at the edge: let the page scroll
      e.preventDefault();
      if (!raf) { pos = el.scrollLeft; raf = requestAnimationFrame(tick); }
      target = next;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", stop); el.addEventListener("touchstart", stop, { passive: true });
    return () => { stop(); el.removeEventListener("wheel", wheel); el.removeEventListener("pointerdown", stop); el.removeEventListener("touchstart", stop); };
  }, []);

  const by = (d: number) => {
    stopRef.current();
    const el = ref.current!; el.scrollBy({ left: d * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const btn = "absolute top-1/2 z-10 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full glass font-mono text-ember hover:shadow-glow active:scale-90";
  return (
    <div className="relative">
      <div ref={ref} onScroll={update} className="flex gap-5 overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] [@media(pointer:coarse)]:snap-x [@media(pointer:coarse)]:snap-proximity px-1 pt-3 pb-5 [scrollbar-width:thin] [scrollbar-color:rgba(255,77,94,.4)_transparent]">
        {children}
      </div>
      {can.l && <><div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-void to-transparent" /><button type="button" aria-label="Scroll left" onClick={() => by(-1)} className={`${btn} -left-2`}>&lt;</button></>}
      {can.r && <><div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-void to-transparent" /><button type="button" aria-label="Scroll right" onClick={() => by(1)} className={`${btn} -right-2`}>&gt;</button></>}
    </div>
  );
}