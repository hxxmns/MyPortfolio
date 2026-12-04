"use client";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type Transition, type Variants } from "framer-motion";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import Section from "./Section";
import PopStar from "./PopStar";
import SpotDim from "./SpotDim";
import { sfx } from "@/lib/sound";
import { centerOn } from "@/lib/centerOn";
import type { TechGroup } from "@/lib/content";

const ICONS: Record<string, React.ReactNode> = {
  code: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 10l-2.5 2.5L8 15M16 10l2.5 2.5L16 15M13 9l-2 7" /></>,
  design: <><path d="M12 20l7-7-4-4-7 7z" /><path d="M15 9l2-2 3 3-2 2M6 18l-2 3 3-2" /></>,
  database: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  tools: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  cloud: <path d="M7 18a4 4 0 0 1-.6-7.9A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-.5 8.5z" />,
  mobile: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
  spark: <path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z" />,
  layers: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
};

/* Layers are positioned from the stack's CENTRE, so every move radiates out from the middle layer. */
const S = 0.8; /* overall stack scale: lower = smaller section */
/* SLOW -> FAST, copied from the reference: a slow wind-up where the layers squeeze together, the star pops while they are still squeezed (HOLD),
   then the layers fly apart fast. */
const ANTICIPATION_MS = 480, HOLD = 0.1;
const W = 220 * S, LH = 142 * S, GAP_IDLE = 26 * S, GAP_HOVER = 46 * S, GAP_PRESS = 6 * S;
const TOP_FACE = (56 - 71) * S; /* top-face centre of a slab, relative to the slab's centre */
const rand = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };

type C = { o: number; d: number }; /* o = signed offset from the middle layer, d = distance from the middle */

/* the top face lights up in a wave that travels OUT from the middle layer */
const lit: Variants = {
  idle: { opacity: 0, transition: { duration: 0.4 } },
  hover: { opacity: 0.2 },
  press: { opacity: 0.4, transition: { duration: ANTICIPATION_MS / 1000, ease: [0.55, 0, 1, 0.45] } },
  open: (d: number) => ({ opacity: [0, 0.85, 0.2], transition: { delay: HOLD + d * 0.04, duration: 0.45, times: [0, 0.25, 1], ease: "easeOut" } }),
  calm: { opacity: 0.2 },
  focus: { opacity: 0.55, transition: { duration: 0.2 } } /* the layer under the cursor lights up */,
  dim: { opacity: 0, transition: { duration: 0.2 } },
  close: { opacity: 0, transition: { duration: 0.2 } },
  wind: { opacity: 0.35, transition: { duration: ANTICIPATION_MS / 1000, ease: [0.55, 0, 1, 0.45] } },
};

/* the hover dim lives in the BODY of the layer: a dark skin over the slab's fills (sides + top face).
   The outline strokes, corner dots and the icon are drawn on top of it, so a dimmed layer stays crisp, just darker inside. */
const bodyDim: Variants = {
  idle: { opacity: 0 }, hover: { opacity: 0 }, press: { opacity: 0 }, open: { opacity: 0 },
  calm: { opacity: 0, transition: { duration: 0.15 } }, focus: { opacity: 0, transition: { duration: 0.15 } }, dim: { opacity: 0.68, transition: { duration: 0.15 } }, close: { opacity: 0, transition: { duration: 0.15 } }, wind: { opacity: 0, transition: { duration: 0.15 } },
};
const SILHOUETTE = "110,2 218,56 218,78 110,132 2,78 2,56";

function Slab({ icon, d }: { icon: string; d: number }) {
  return (
    <svg viewBox="0 0 220 142" className="pointer-events-none h-full w-full overflow-visible">
      {/* 1 fills */}
      <polygon points="2,56 110,110 110,132 2,78" fill="url(#ts-side-l)" />
      <polygon points="218,56 110,110 110,132 218,78" fill="url(#ts-side-r)" />
      <polygon points="110,2 218,56 110,110 2,56" fill="url(#ts-top)" />
      <motion.polygon custom={d} variants={lit} points="110,2 218,56 110,110 2,56" fill="#6ee7b7" />
      {/* 2 the dim: only darkens the body */}
      <motion.polygon variants={bodyDim} points={SILHOUETTE} fill="#020605" />
      {/* 3 outlines, dots and icon stay on top */}
      <polygon points="2,56 110,110 110,132 2,78" fill="none" stroke="rgba(52,211,153,.45)" />
      <polygon points="218,56 110,110 110,132 218,78" fill="none" stroke="rgba(52,211,153,.45)" />
      <polygon points="110,2 218,56 110,110 2,56" fill="none" stroke="rgba(52,211,153,.85)" strokeWidth="1.4" />
      <polygon points="110,12 198,56 110,100 22,56" fill="none" stroke="rgba(52,211,153,.25)" />
      {[[110, 9], [206, 56], [110, 103], [14, 56]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#6ee7b7" />)}
      <g transform="translate(110 56) matrix(1.5 .75 -1.5 .75 0 0) translate(-12 -12)" fill="none" stroke="#a7f3d0" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">{ICONS[icon] ?? ICONS.layers}</g>
    </svg>
  );
}

/* logos that are pure black glyphs: flipped to white so they stay visible with no background */
const DARK_LOGOS = new Set(["express", "flask", "markdown", "render", "rust", "vercel", "railway", "github", "miro"]);

/* logos drawn in white only: turned dark in light mode */
const WHITE_LOGOS = new Set(["capcut"]);

/* glow=false for the moving marquee: filters on moving elements are expensive */
function Logo({ src, size = "h-7 w-7", glow = true }: { src?: string; size?: string; glow?: boolean }) {
  if (!src) return null;
  const slug = src.split("/").pop()?.replace(/\.[a-z]+$/i, "") ?? "";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" decoding="async" className={`${size} shrink-0 object-contain ${glow ? "drop-shadow-[0_0_6px_rgba(255,255,255,.18)]" : ""} ${DARK_LOGOS.has(slug) ? "brightness-0 invert" : ""} ${WHITE_LOGOS.has(slug) ? "logo-white" : ""}`} />;
}

const Chips = memo(function Chips({ items, delay, logos = {} }: { items: string[]; delay: number; logos?: Record<string, string> }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5">
      {items.map((t, k) => (
        <li key={t} style={{ "--d": `${delay + k * 0.03}s` } as React.CSSProperties} className="ts-chip inline-flex cursor-default items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1.5 pr-3 text-xs text-stone-300 transition duration-150 hover:-translate-y-0.5 hover:scale-110 hover:border-ember/60 hover:bg-ember/10 hover:text-white"><Logo src={logos[t]} />{t}</li>
      ))}
    </ul>
  );
});

/* branches are positioned from the stack centre; the ones next to the middle layer appear first, the rest follow outward */
/* The cards are mounted from the start (hidden) so the pop never has to build ~300 DOM nodes mid-animation. `open` only fades/slides them in. */
function Branch({ g, i, mid, gap, dim, open, onHover }: { g: TechGroup; i: number; mid: number; gap: number; dim: boolean; open: boolean; onHover: (on: boolean) => void }) {
  const left = i % 2 === 0, o = i - mid, top = `calc(50% + ${o * gap + TOP_FACE}px)`, d = HOLD + 0.12 + Math.abs(o) * 0.04;
  /* closing = the old look: the card just fades where it is (0.18s); it is only moved back to its start pose after it is invisible */
  const fade = { opacity: !open ? 0 : dim ? 0.25 : 1, transition: `opacity ${open ? 0.15 : 0.12}s ease` };
  const reset = { duration: 0, delay: 0.12 };
  const pe = open ? "auto" : "none";
  return (
    <>
      <div onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)} className="absolute h-px w-14" style={{ top, pointerEvents: pe, ...(left ? { right: `calc(50% + ${W / 2}px)` } : { left: `calc(50% + ${W / 2}px)` }) }}>
        <div className="h-full w-full" style={fade}>
          <motion.div className={`h-full w-full ${left ? "bg-gradient-to-l" : "bg-gradient-to-r"} from-ember to-ember/10`} style={{ transformOrigin: left ? "100% 50%" : "0% 50%" }} initial={false} animate={{ scaleX: open ? 1 : 0 }} transition={open ? { delay: d, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] } : reset} />
        </div>
      </div>
      <div onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)} className={`absolute ${open ? "ts-in" : ""}`} style={{ top, transform: "translateY(-50%)", pointerEvents: pe, width: `min(400px, calc(50% - ${W / 2 + 70}px))`, ...(left ? { right: `calc(50% + ${W / 2 + 56}px)` } : { left: `calc(50% + ${W / 2 + 56}px)` }) }}>
        <div style={fade}>
          <motion.div initial={false} animate={open ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: left ? 50 : -50, scale: 0.9 }} transition={open ? { delay: d + 0.1, type: "spring", stiffness: 140, damping: 18 } : reset} className="p-1 [will-change:transform,opacity]">
            <div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-white">{g.title}</h3><span className="font-mono text-[10px] text-ember">{String(i + 1).padStart(2, "0")} · {g.items.length}</span></div>
            <Chips items={g.items} delay={d + 0.3} logos={g.logos} />
          </motion.div>
        </div>
      </div>
    </>
  );
}

/* THE POP (copied from the reference): the big star + ring at the centre of the squeezed stack. Nothing else. */
function Burst() {
  return (
    <motion.div aria-hidden initial="rest" animate="burst" className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-0 w-0">
      <PopStar dur={0.95} />
    </motion.div>
  );
}

/* ---------- starfield only: tiny stars, brighter bigger stars with a soft halo. CSS-only twinkle, paused off-screen, faded out when the stack opens ---------- */
const CSS = `
@keyframes ts-tw{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes ts-marq{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
@keyframes ts-marq-rev{from{transform:translate3d(-50%,0,0)}to{transform:translate3d(0,0,0)}}
@keyframes ts-pulse{from{transform:scale(.6);opacity:.7}to{transform:scale(1.7);opacity:0}}
@keyframes ts-chip{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:scale(1)}}
.ts-in .ts-chip{animation:ts-chip .28s cubic-bezier(.2,.8,.2,1) var(--d,0s) backwards}
[data-live=false] .ts-anim{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.ts-anim,.ts-in .ts-chip{animation:none!important}}`;

/* Stars are placed in px around the stack's centre in a soft ellipse: dense in the middle, and each star fades out the further it is,
   reaching 0 at the rim. There is no box, no clamp and no clipping, so there is no visible edge anywhere. */
const RX = 380, RY = 150;
const stars = (n: number, k: number, rMin: number, rMax: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = Math.pow(rand(i, k) + 0.5, 1.6), a = (rand(i, k + 1) + 0.5) * Math.PI * 2, r = rMin + (rand(i, k + 2) + 0.5) * (rMax - rMin);
    const q = (v: number) => Math.round(v * 100) / 100;   // rounded so the server and the browser print identical numbers (no hydration mismatch)
    return { x: q(Math.cos(a) * d * RX), y: q(Math.sin(a) * d * RY), r: q(r * (1 - 0.35 * d)), o: q(Math.pow(1 - d, 0.8)), c: i % 4 === 0 ? "#a7f3d0" : "#ffffff" };
  });
const FAR = stars(130, 10, 0.7, 1.2), MIDS = stars(34, 20, 1.4, 2.1), MIDS_B = stars(34, 30, 1.4, 2.1), BIG = stars(16, 40, 2.4, 3.4);

/* same value on the server and on the first client render, so a visitor with "reduce motion" on no longer breaks hydration */
function useReduce() {
  const r = !!useReducedMotion(), [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m && r;
}

function Stars({ list, halo, style }: { list: typeof FAR; halo?: boolean; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden width="1" height="1" className={`absolute left-0 top-0 overflow-visible ${style ? "ts-anim" : ""}`} style={style}>
      {list.map((s, i) => (
        <g key={i} opacity={s.o}>
          {halo && <circle cx={s.x} cy={s.y} r={s.r * 6} fill="url(#ts-halo)" />}
          <circle cx={s.x} cy={s.y} r={s.r} fill={s.c} />
        </g>
      ))}
    </svg>
  );
}

function Backdrop() {
  return (
    <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: "easeInOut" }} style={{ willChange: "transform, opacity" }}>
      <Stars list={FAR} />
      <Stars list={MIDS} style={{ animation: "ts-tw 5s ease-in-out infinite", willChange: "opacity" }} />
      <Stars list={MIDS_B} style={{ animation: "ts-tw 7s ease-in-out -3s infinite", willChange: "opacity" }} />
      <Stars list={BIG} halo style={{ animation: "ts-tw 6s ease-in-out -1.5s infinite", willChange: "opacity" }} />
    </motion.div>
  );
}

const BackdropM = memo(Backdrop);

function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null), inView = useInView(ref, { once: true }), mv = useMotionValue(0), txt = useTransform(mv, (v) => Math.round(v));
  useEffect(() => { if (!inView) return; const c = animate(mv, to, { duration: 1.6, ease: "easeOut" }); return () => c.stop(); }, [inView, to, mv]);
  return <span ref={ref}><motion.span>{txt}</motion.span></span>;
}

const Marquee = memo(function Marquee({ items, rev, logos }: { items: string[]; rev?: boolean; logos: Record<string, string> }) {
  const shown = items.filter((t) => logos[t]);
  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <ul className="ts-anim flex w-max items-center gap-8 py-2 pr-8 will-change-transform" style={{ animation: `${rev ? "ts-marq-rev" : "ts-marq"} ${Math.max(26, shown.length * 3.5)}s linear infinite` }}>
        {[...shown, ...shown].map((t, i) => <li key={i} title={t} aria-label={t} className="grid shrink-0 place-items-center"><Logo src={logos[t]} size="h-9 w-9" glow={false} /></li>)}
      </ul>
    </div>
  );
});

/* the three stat cards, looking exactly as before; they just sit on their own GPU layer so the section growing never repaints them */
const Stats = memo(function Stats({ n, total }: { n: number; total: number }) {
  return (
    <div className="relative mx-auto mt-8 grid max-w-5xl grid-cols-3 gap-2.5 text-center [will-change:transform]">
      {([[n, "Layers"], [total, "Technologies"], [null, "Still learning"]] as const).map(([v, l]) => (
        <div key={l} className="glass rounded-xl py-3"><p className="font-mono text-2xl font-bold text-white">{v === null ? "∞" : <Count to={v} />}</p><p className="mt-0.5 text-[11px] text-stone-400">{l}</p></div>
      ))}
    </div>
  );
});

export default function TechStackSection({ groups }: { groups: TechGroup[] }) {
  const n = groups.length, mid = (n - 1) / 2, reduce = useReduce(), all = useMemo(() => groups.flatMap((g) => g.items), [groups]), logos = useMemo(() => Object.assign({}, ...groups.map((g) => g.logos ?? {})) as Record<string, string>, [groups]),
    evens = useMemo(() => all.filter((_, i) => i % 2 === 0), [all]), odds = useMemo(() => all.filter((_, i) => i % 2 === 1), [all]);
  const [open, setOpen] = useState(false), [hover, setHover] = useState(false), [press, setPress] = useState(false), [wide, setWide] = useState(true), [burst, setBurst] = useState(0), [hoverIdx, setHoverIdx] = useState<number | null>(null), [calm, setCalm] = useState(false), [closing, setClosing] = useState(false), [winding, setWinding] = useState(false);
  const box = useRef<HTMLDivElement>(null), wasOpen = useRef(false), pressAt = useRef(0), openedAt = useRef(0), closeT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null), stackRef = useRef<HTMLDivElement>(null), live = useInView(wrap, { margin: "200px" });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { const f = () => setWide(innerWidth >= 900); f(); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(closeT.current); }, []);
  const collapse = () => { clearTimeout(timer.current); timer.current = undefined; pressAt.current = 0; setWinding(false); sfx.stackClose(n); setOpen(false); setClosing(true); clearTimeout(closeT.current); closeT.current = setTimeout(() => setClosing(false), 520); setHover(false); setPress(false); setHoverIdx(null); setCalm(false); };
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") toggle(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [open]);
  const gapOpen = (wide ? 132 : 64) * S;

  /* when the stack opens or closes, glide the screen so the stack sits in the middle of it: no scrolling needed to see it.
     It is aimed at the height the stack is about to have, because it is still growing/shrinking when this runs. */
  useEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    if (box.current) centerOn(box.current, (n - 1) * (open ? gapOpen : GAP_IDLE) + LH + 24);
  }, [open, n, gapOpen]);

  /* 1 ANTICIPATION (press: squash + pull toward the middle)  2 ACTION (open: spring from the middle, delay grows with distance)
     3 FOLLOW-THROUGH (slight overshoot + stretch, then settle)  4 SLOW-IN/SLOW-OUT (springs and eased tweens only) */
  const layerV = useMemo<Variants>(() => {
    const sp = (stiffness: number, damping: number, delay = 0): Transition => reduce ? { duration: 0.2 } : { type: "spring", stiffness, damping, delay };
    const squash = (d: number): Transition => ({ duration: 0.32, times: [0, 0.4, 1], ease: "easeOut", delay: HOLD + d * 0.02 });
    const settled = (op: number) => ({ o }: C) => ({ y: o * gapOpen, scaleX: 1, scaleY: 1, opacity: op, transition: { opacity: { duration: 0.15 } } });
    return {
      idle: ({ o }: C) => ({ y: o * GAP_IDLE, scaleX: 1, scaleY: 1, opacity: 1, transition: sp(180, 24) }),
      hover: ({ o, d }: C) => ({ y: o * GAP_HOVER, scaleX: 1, scaleY: 1, opacity: 1, transition: sp(220, 22, d * 0.02) }),
      /* wind-up: slow, accelerating squeeze (ease-in), so the next move feels fast */
      press: ({ o }: C) => ({ y: o * GAP_PRESS, scaleX: 1.05, scaleY: 0.9, opacity: 1, transition: reduce ? { duration: 0.2 } : { duration: ANTICIPATION_MS / 1000, ease: [0.55, 0, 1, 0.45] } }),
      /* release: the star pops first (HOLD), then the layers fly apart from the middle, outer layers a beat later */
      open: ({ o, d }: C) => ({
        y: o * gapOpen, scaleX: [1.05, 0.985, 1], scaleY: [0.9, 1.07, 1], opacity: 1,
        transition: reduce ? { duration: 0.2 } : ({ y: { type: "spring", stiffness: 340, damping: 22, delay: HOLD + d * 0.02 }, scaleX: squash(d), scaleY: squash(d) } as Transition),
      }),
      /* un-reveal: fast and smooth. A stiff, well-damped spring (no wobble), and the outer layers start first so the stack folds in toward the middle */
      /* closing wind-up (the opposite of the closing move): the layers stretch slightly apart, slowly then faster, exactly as long as the opening wind-up */
      wind: ({ o }: C) => ({ y: o * gapOpen * 1.1, scaleX: 0.97, scaleY: 1.05, opacity: 1, transition: reduce ? { duration: 0.2 } : { duration: ANTICIPATION_MS / 1000, ease: [0.55, 0, 1, 0.45] } }),
      close: ({ o, d }: C) => ({ y: o * GAP_IDLE, scaleX: 1, scaleY: 1, opacity: 1, transition: reduce ? { duration: 0.2 } : { type: "spring", stiffness: 600, damping: 44, delay: (mid - d) * 0.012 } }),
      calm: settled(1), focus: settled(1), dim: settled(1),
    };
  }, [gapOpen, reduce, mid]);
  if (n === 0) return null;

  const stateOf = (i: number) => open ? (winding ? "wind" : hoverIdx === null ? (calm ? "calm" : "open") : hoverIdx === i ? "focus" : "dim") : closing ? "close" : press ? "press" : hover ? "hover" : "idle";
  const height = (n - 1) * (open ? gapOpen : press ? GAP_PRESS : hover ? GAP_HOVER : GAP_IDLE) + LH + 24;
  const expand = () => { sfx.stackOpen(n); setBurst((b) => b + 1); setPress(false); setOpen(true); pressAt.current = 0; openedAt.current = performance.now(); };
  /* The wind-up works the same way for opening and closing: it starts on pointer down (or right away for keyboard), the click then only waits
     for whatever is left of it, a rising/falling sound plays during it, and the move itself fires when it ends. */
  const startPress = () => {
    if (timer.current || pressAt.current) return;
    pressAt.current = performance.now();
    if (open) { setHoverIdx(null); setCalm(true); setWinding(true); } else setPress(true);
  };
  const toggle = () => {
    if (timer.current) return;
    if (reduce) return open ? collapse() : expand();
    startPress();
    const left = Math.max(0, ANTICIPATION_MS - (performance.now() - pressAt.current));
    if (open) sfx.closeCharge(Math.max(left, 120)); else sfx.charge(Math.max(left, 120));
    timer.current = setTimeout(() => { timer.current = undefined; open ? collapse() : expand(); }, left);
  };
  const cancelPress = () => { if (!timer.current) { pressAt.current = 0; setPress(false); setWinding(false); } };
  /* hover a SECTION (its card on the side): that section's layer lights up, every other section's card and layer body dims
     (ignored while the pop is still playing) */
  const hoverSection = (i: number, on: boolean) => {
    if (!open || performance.now() - openedAt.current < 600) return;
    if (on) { if (hoverIdx !== i) sfx.layerTick(); setCalm(true); setHoverIdx(i); } else setHoverIdx((h) => (h === i ? null : h));
  };

  return (
    <Section id="stack" title="Tech Stack">
      <div ref={wrap} data-live={String(live)} className="relative [overflow-x:clip]">
      <style>{CSS}</style>
      <SpotDim active={(hover || press) && !open} target={stackRef} rx={260} ry={230} />
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <radialGradient id="ts-halo"><stop offset="0" stopColor="#d1fae5" stopOpacity=".5" /><stop offset="1" stopColor="#d1fae5" stopOpacity="0" /></radialGradient>
          <linearGradient id="ts-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#134e3a" stopOpacity=".9" /><stop offset="1" stopColor="#050a08" /></linearGradient>
          <linearGradient id="ts-side-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b2a20" /><stop offset="1" stopColor="#040807" /></linearGradient>
          <linearGradient id="ts-side-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f3d2d" /><stop offset="1" stopColor="#050c09" /></linearGradient>
        </defs>
      </svg>
      <motion.div ref={box} animate={{ height }} transition={reduce ? { duration: 0.2 } : open ? { type: "spring", stiffness: 280, damping: 30, delay: HOLD } : { type: "spring", stiffness: 600, damping: 44 }} className="relative mx-auto mt-10 w-full max-w-5xl">
        <AnimatePresence>{!open && <BackdropM key="stars" />}</AnimatePresence>
        {!open && !hover && !press && !reduce && <i aria-hidden className="ts-anim pointer-events-none absolute left-1/2 -ml-12 -mt-6 h-12 w-24 rounded-[50%] border border-ember" style={{ top: `calc(50% + ${TOP_FACE}px)`, animation: "ts-pulse 2s ease-out infinite" }} />}
        {burst > 0 && !reduce && <Burst key={burst} />}
        <div ref={stackRef} role="button" tabIndex={0} aria-expanded={open} aria-label={open ? "Click the stack to close it" : `Open the tech stack, ${n} layers`} onClick={toggle}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}
          onPointerDown={startPress}
          onPointerEnter={() => { sfx.warm(); if (!open) setHover(true); }} onPointerLeave={() => { setHover(false); cancelPress(); }} onPointerCancel={cancelPress}
          onFocus={(e) => { if (!open && e.currentTarget.matches(":focus-visible")) setHover(true); }} onBlur={() => setHover(false)}
          style={{ width: W, marginLeft: -W / 2 }} className="absolute left-1/2 top-0 h-full cursor-pointer touch-manipulation !outline-none">
          {groups.map((g, i) => {
            const o = i - mid, d = Math.abs(o);
            return (
              <motion.div key={g.slug} custom={{ o, d }} variants={layerV} initial="idle" animate={stateOf(i)} style={{ zIndex: n - i, top: "50%", marginTop: -LH / 2, width: W, height: LH, willChange: "transform" }} className="absolute left-0">
                <Slab icon={g.icon} d={d} />
              </motion.div>
            );
          })}
        </div>
        {wide && groups.map((g, i) => <Branch key={g.slug} g={g} i={i} mid={mid} gap={gapOpen} open={open} dim={hoverIdx !== null && hoverIdx !== i} onHover={(on) => hoverSection(i, on)} />)}
      </motion.div>

      {open && !wide && (
        <ul className="mx-auto mt-6 max-w-md space-y-3">
          {groups.map((g, i) => (
            <motion.li key={g.slug} className="ts-in px-1" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1, duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}>
              <h3 className="font-semibold text-white">{g.title}</h3>
              <Chips items={g.items} delay={0.6 + i * 0.1} logos={g.logos} />
            </motion.li>
          ))}
        </ul>
      )}
      <Stats n={n} total={all.length} />
      <div className="relative mt-4 space-y-0.5">
        <Marquee items={evens} logos={logos} />
        <Marquee items={odds} rev logos={logos} />
      </div>
      <p className="relative mt-4 text-center font-mono text-[11px] text-stone-500">{open ? "Click the stack (or press Esc) to stack it again" : "Hover to peek · click the stack to open it"}</p>
      </div>
    </Section>
  );
}