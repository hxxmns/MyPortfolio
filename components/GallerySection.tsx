"use client";
import { AnimatePresence, motion, useReducedMotion, type PanInfo, type Variants } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import Section from "./Section";
import { sfx } from "@/lib/sound";
import type { ImageItem } from "@/lib/content";

const EASE = [0.22, 1, 0.36, 1] as const;
const pad = (v: number) => String(v).padStart(2, "0");

const SLIDE: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * 70, scale: 0.96 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (d: number) => ({ opacity: 0, x: d * -70, scale: 0.98 }),
};

const CSS = `.kt-strip::-webkit-scrollbar{display:none}`;

function Arrow({ dir, onClick, className = "" }: { dir: -1 | 1; onClick: () => void; className?: string }) {
  return (
    <button
      type="button" aria-label={dir === 1 ? "Next photo" : "Previous photo"}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={`absolute top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/45 text-stone-200 backdrop-blur-sm transition hover:border-ember hover:text-white sm:h-11 sm:w-11 ${dir === 1 ? "right-3 sm:right-4" : "left-3 sm:left-4"} ${className}`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir === 1 ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"} />
      </svg>
    </button>
  );
}

type FullProps = { photos: ImageItem[]; index: number; dir: 1 | -1; go: (to: number, d?: 1 | -1) => void; onClose: () => void; reduce: boolean };

function FullView({ photos, index, dir, go, onClose, reduce }: FullProps) {
  const root = useRef<HTMLDivElement>(null);
  const goRef = useRef(go);
  goRef.current = go;
  const idxRef = useRef(index);
  idxRef.current = index;
  const hideTimer = useRef(0);
  const [ui, setUi] = useState(true);
  const n = photos.length;
  const photo = photos[index];
  const custom = reduce ? 0 : dir;

  const poke = useCallback(() => {
    setUi(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setUi(false), 2600);
  }, []);

  useEffect(() => {
    const el = root.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (el && !document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {});
    const onFs = () => { if (!document.fullscreenElement) onClose(); };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); goRef.current(idxRef.current + 1, 1); poke(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goRef.current(idxRef.current - 1, -1); poke(); }
      else if (e.key === "Escape" && !document.fullscreenElement) onClose();
    };
    document.addEventListener("fullscreenchange", onFs);
    window.addEventListener("keydown", onKey);
    poke();
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(hideTimer.current);
      document.body.style.overflow = prevOverflow;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [onClose, poke]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -500) go(index + 1, 1);
    else if (info.offset.x > 70 || info.velocity.x > 500) go(index - 1, -1);
  };

  const fade = `transition-opacity duration-500 ${ui ? "opacity-100" : "pointer-events-none opacity-0"}`;

  return createPortal(
    <div
      ref={root} role="dialog" aria-modal="true" aria-label="Photo full screen"
      onPointerMove={poke} onPointerDown={poke}
      className="fixed inset-0 z-[300] h-[100dvh] w-screen select-none overflow-hidden bg-black"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} alt="" aria-hidden draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-3xl" />
      <div aria-hidden className="absolute inset-0 bg-black/55" />

      <motion.div
        drag={n > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} dragSnapToOrigin onDragEnd={onDragEnd}
        className="absolute inset-0"
      >
        <AnimatePresence initial={false} custom={custom}>
          <motion.div
            key={index} custom={custom} variants={SLIDE} initial="enter" animate="center" exit="exit"
            transition={{ duration: reduce ? 0.3 : 0.55, ease: EASE }}
            className="absolute inset-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.label} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 bg-gradient-to-b from-black/70 to-transparent px-4 pb-10 pt-4 sm:px-6 sm:pt-5 ${fade}`}>
        <div className="min-w-0">
          <p className="font-mono text-xs tabular-nums text-stone-400"><span className="text-ember">{pad(index + 1)}</span> / {pad(n)}</p>
          {photo.label && <p className="mt-1 truncate font-serif text-lg italic text-stone-100 sm:text-xl">{photo.label}</p>}
        </div>
        <button
          type="button" aria-label="Close full screen" onClick={onClose}
          className="pointer-events-auto grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-black/50 text-stone-200 backdrop-blur-sm transition hover:border-ember hover:text-white"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>
      </div>

      {n > 1 && (
        <>
          <Arrow dir={-1} onClick={() => go(index - 1, -1)} className={fade} />
          <Arrow dir={1} onClick={() => go(index + 1, 1)} className={fade} />
        </>
      )}
    </div>,
    document.body,
  );
}

export default function GallerySection({ photos }: { photos: ImageItem[] }) {
  const reduce = !!useReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [open, setOpen] = useState(false);
  const n = photos.length;
  const cur = Math.min(index, Math.max(n - 1, 0));

  const go = useCallback((to: number, d?: 1 | -1) => {
    if (!n) return;
    const t = ((to % n) + n) % n;
    setDir(d ?? (t >= cur ? 1 : -1));
    setIndex(t);
    try { sfx.step(t % 5); } catch {}
  }, [n, cur]);

  const close = useCallback(() => setOpen(false), []);

  const drag = useRef({ down: false, moved: false, startX: 0, startLeft: 0, lastX: 0, lastT: 0, vx: 0, raf: 0 });

  const stripDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = strip.current, d = drag.current;
    if (!el || e.pointerType === "touch" || e.button !== 0) return;
    cancelAnimationFrame(d.raf);
    d.down = true; d.moved = false; d.startX = e.clientX; d.startLeft = el.scrollLeft; d.lastX = e.clientX; d.lastT = performance.now(); d.vx = 0;
  };
  const stripMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = strip.current, d = drag.current;
    if (!el || !d.down) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) > 4) { d.moved = true; el.setPointerCapture(e.pointerId); }
    if (!d.moved) return;
    el.scrollLeft = d.startLeft - dx;
    const now = performance.now(), dt = Math.max(now - d.lastT, 1);
    d.vx = 0.8 * d.vx + 0.2 * ((d.lastX - e.clientX) / dt);
    d.lastX = e.clientX; d.lastT = now;
  };
  const stripUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = strip.current, d = drag.current;
    if (!el || !d.down) return;
    d.down = false;
    if (!d.moved) return;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    let v = d.vx * 16;
    const glide = () => {
      el.scrollLeft += v; v *= 0.95;
      if (Math.abs(v) > 0.3) d.raf = requestAnimationFrame(glide);
    };
    d.raf = requestAnimationFrame(glide);
  };
  const stripClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false; }
  };


  useEffect(() => {
    if (n < 2) return;
    [1, -1].forEach((k) => { const im = new Image(); im.src = photos[(((cur + k) % n) + n) % n].src; });
  }, [cur, n, photos]);

  useEffect(() => {
    const el = strip.current;
    const t = el?.querySelector<HTMLElement>(`[data-i="${cur}"]`);
    if (!el || !t) return;
    el.scrollTo({ left: t.offsetLeft - el.clientWidth / 2 + t.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
  }, [cur, reduce]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1, -1); }
    else if (e.key === "Enter") { e.preventDefault(); setOpen(true); }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -500) go(cur + 1, 1);
    else if (info.offset.x > 70 || info.velocity.x > 500) go(cur - 1, -1);
  };

  const photo = photos[cur];
  const custom = reduce ? 0 : dir;

  return (
    <Section id="gallery" title="Gallery">
      <style>{CSS}</style>
      {n === 0 ? <p className="font-mono text-stone-500">Photos will appear here soon.</p> : (
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.9, ease: EASE }}>
          <div
            tabIndex={0} role="region" aria-label="Photo viewer" onKeyDown={onKey}
            className="relative mx-auto h-[clamp(260px,38vw,440px)] w-full outline-none focus-visible:ring-1 focus-visible:ring-ember"
          >
            <motion.div
              drag={n > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} dragSnapToOrigin
              onDragEnd={onDragEnd}
              onTap={(e) => { if ((e.target as HTMLElement).closest("[data-frame]")) setOpen(true); }}
              className="absolute inset-0"
            >
              <AnimatePresence initial={false} custom={custom}>
                <motion.div
                  key={cur} custom={custom} variants={SLIDE} initial="enter" animate="center" exit="exit"
                  transition={{ duration: reduce ? 0.3 : 0.6, ease: EASE }}
                  className="absolute inset-0 flex items-center justify-center px-14 sm:px-16"
                >
                  <div data-frame className="relative h-full max-w-full cursor-zoom-in overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_80px_-35px_rgba(16,185,129,.45)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.src} alt={photo.label} draggable={false} className="pointer-events-none block h-full w-auto max-w-full object-contain" />
                    <button
                      type="button" aria-label="View full screen" onClick={(e) => { e.stopPropagation(); setOpen(true); }}
                      className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/45 text-stone-200 backdrop-blur-sm transition hover:border-ember hover:text-white"
                    >
                      <svg viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" /></svg>
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {n > 1 && (
              <>
                <Arrow dir={-1} onClick={() => go(cur - 1, -1)} />
                <Arrow dir={1} onClick={() => go(cur + 1, 1)} />
              </>
            )}
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={cur} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}
                className="min-w-0 truncate font-serif text-lg italic text-stone-200 sm:text-xl"
              >
                {photo.label || " "}
              </motion.p>
            </AnimatePresence>
            <p className="shrink-0 font-mono text-xs tabular-nums text-stone-500"><span className="text-ember">{pad(cur + 1)}</span> / {pad(n)}</p>
          </div>

          <div className="relative mt-3">
            <div
              ref={strip} onPointerDown={stripDown} onPointerMove={stripMove} onPointerUp={stripUp} onPointerCancel={stripUp} onClickCapture={stripClick}
              className="kt-strip h-[84px] cursor-grab select-none overflow-x-auto overflow-y-hidden rounded-lg border border-white/10 bg-black/50 [scrollbar-width:none] active:cursor-grabbing"
            >
              <div className="flex h-full min-w-full items-center justify-center gap-2 px-3" style={{ width: "max-content" }}>
                {photos.map((ph, i) => (
                  <button
                    key={ph.src} type="button" data-i={i} aria-label={`Photo ${i + 1}${ph.label ? `: ${ph.label}` : ""}`} aria-current={i === cur} onClick={() => go(i)}
                    className={`relative h-[60px] w-[88px] shrink-0 overflow-hidden rounded-md transition duration-300 ${i === cur ? "scale-105 opacity-100 ring-2 ring-ember" : "opacity-45 hover:-translate-y-0.5 hover:opacity-90"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.src} alt="" draggable={false} loading="lazy" decoding="async" className="pointer-events-none h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <span aria-hidden className="pointer-events-none absolute inset-y-px left-px w-8 rounded-l-lg bg-gradient-to-r from-black/70 to-transparent" />
            <span aria-hidden className="pointer-events-none absolute inset-y-px right-px w-8 rounded-r-lg bg-gradient-to-l from-black/70 to-transparent" />
          </div>
        </motion.div>
      )}
      {open && n > 0 && <FullView photos={photos} index={cur} dir={dir} go={go} onClose={close} reduce={reduce} />}
    </Section>
  );
}