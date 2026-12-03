"use client";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { sfx, setMuted } from "@/lib/sound";
import IntroBadge from "@/components/IntroBadge";

/* Startup screen. Plays on a first visit, then is skipped for 7 days (see the gate script in app/layout.tsx).
   Look: a faint honeycomb of hexagon outlines. It opens at the MIDDLE of the screen and one soft ring (a "blossom") travels out to the edges; each cell fades away
   just after the ring passes it, so the middle empties first and the edges last, leaving almost nothing behind (see RESIDUAL below).
   The FIRST blossom plays at the "hold to begin" screen and is a bit faster. Once the visitor holds to begin, blossoms CONTINUE one after another, slower,
   until the page is revealed. The first blossom always finishes before the loop starts. Cells still spring away from your cursor (the mascot's spring),
   and whatever is left fades out when the page is revealed.
   Smoothness: ONE progress value drives everything (ring, number, orbiting spark). It is a framer-motion value, so nothing re-renders
   per frame. Only transform and opacity are animated, and there are no blurs or backdrop filters, so it stays on the GPU.
   While it runs <html data-intro> is "on"; during the reveal "reveal"; afterwards "off" (the CSS for this lives in app/layout.tsx). */

const DURATION = 3400;   // loading time in ms
const STEPS = [
  { at: 0, text: "initializing" },
  { at: 0.22, text: "loading experiences" },
  { at: 0.4, text: "loading projects" },
  { at: 0.58, text: "linking tech stack" },
  { at: 0.76, text: "verifying certificates" },
  { at: 0.9, text: "arranging gallery" },
  { at: 1, text: "ready" },
];
const HOLD_MS = 1100;   // how long the visitor holds to begin
const EASE = [0.22, 1, 0.36, 1] as const;     // the easing the sections use
const SOFT = [0.4, 0, 0.2, 1] as const;       // a gentle in-out for fades
const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/* Honeycomb tuning: change these numbers to taste */
const PEAK = 0.2;          // how bright the cells are for the moment the ring passes them (0 to 1)
const RESIDUAL = 0.035;    // what stays behind once the ring has passed. 0 = the honeycomb vanishes completely
const SPEED_FIRST = 0.62;  // the first blossom (at the "hold to begin" screen): a bit faster
const SPEED_LOOP = 0.4;    // every blossom after the intro begins: slower and continuous (lower = slower)
const TAIL = 0.4;          // how long a cell takes to fade behind the ring (in ring-distance units)
const wAppear = (x: number) => smooth(clamp01(x / 0.1));                 // opens as the ring arrives
const wPulse = (x: number) => 1 - smooth(clamp01((x - 0.1) / 0.3));      // then fades away behind the ring: the middle vanishes first

/** the honeycomb: a faint ring of hexagon outlines that opens at the middle and travels out to the edges.
    Cells appear as the ring reaches them and fade away just after it passes, so the middle empties first and the edges last.
    First blossom = faster, at the gate. After the hold completes, blossoms repeat continuously and slower. */
function HoneyField({ burstAt, enteredAt }: { p?: MotionValue<number>; burstAt: MutableRefObject<number>; enteredAt: MutableRefObject<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext("2d")!;
    type Cell = { x: number; y: number; d: number; qx: number; qy: number; vx: number; vy: number };
    let W = 0, H = 0, dpr = 1, s = 36, R = 1, cells: Cell[] = [], raf = 0, mx = -9999, my = -9999;

    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      s = Math.max(26, Math.min(44, Math.min(W, H) / 14));                       // bigger cells = fewer of them = a simpler look
      const cx = W / 2, cy = H * 0.47;
      R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + s;             // distance to the far corner
      const n = Math.ceil(R / (s * 1.5)) + 2;
      cells = [];
      for (let q = -n; q <= n; q++) for (let r = -2 * n; r <= 2 * n; r++) {
        const x = s * 1.5 * q, y = s * Math.sqrt(3) * (r + q / 2), d = Math.hypot(x, y);
        if (d > R) continue;
        const px = cx + x, py = cy + y;
        if (px < -s || px > W + s || py < -s || py > H + s) continue;              // no cells off screen
        cells.push({ x: px, y: py, d: d / R, qx: 0, qy: 0, vx: 0, vy: 0 });
      }
    };
    const hex = (path: Path2D, x: number, y: number, r: number) => {
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, px = x + r * Math.cos(a), py = y + r * Math.sin(a); i ? path.lineTo(px, py) : path.moveTo(px, py); }
      path.closePath();
    };

    const t0 = performance.now(); let last = t0;
    const firstEnd = (1 + TAIL) / SPEED_FIRST;          // seconds until the first blossom has fully finished
    const PERIOD = 1 / SPEED_LOOP;                      // a new blossom starts each time the last one reaches the far corner
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const nowS = (now - t0) / 1000;
      const front1 = nowS * SPEED_FIRST;                // the first blossom (0 = middle, 1 = the far corner)

      // looping blossoms: they start once the intro has begun AND the first blossom is done
      const fronts: number[] = [];
      if (enteredAt.current > 0) {
        const loopStart = Math.max((enteredAt.current - t0) / 1000, firstEnd);
        const el = nowS - loopStart;
        if (el >= 0) {
          const k = Math.floor(el / PERIOD);
          const cur = (el % PERIOD) * SPEED_LOOP;
          fronts.push(cur);                             // the current blossom
          if (k >= 1) fronts.push(cur + 1);             // the previous one, still fading at the edges (not on the very first loop)
        }
      }

      const br = burstAt.current > 0 ? clamp01((now - burstAt.current) / 1000) : 0, fade = Math.pow(1 - br, 1.4);   // the rest fades out when the page is revealed
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.strokeStyle = "rgb(110,231,183)"; c.lineWidth = 1;
      const levels: Path2D[] = [];
      for (const o of cells) {
        // the mascot's spring: cells are nudged away from the cursor and settle back
        const ex = o.x + o.qx - mx, ey = o.y + o.qy - my, dd = Math.hypot(ex, ey);
        let near = 0;
        if (dd < 150) { near = 1 - dd / 150; const f = near * near * 1100 * dt / (dd || 1); o.vx += ex * f; o.vy += ey * f; }
        o.vx += (-38 * o.qx - 7 * o.vx) * dt; o.vy += (-38 * o.qy - 7 * o.vy) * dt;
        o.qx += o.vx * dt; o.qy += o.vy * dt;

        const x = front1 - o.d;                                                    // how far the first ring is past this cell
        let appear = wAppear(x);
        let val = appear * (RESIDUAL + (PEAK - RESIDUAL) * wPulse(x));
        for (const f of fronts) {                                                  // the looping rings take over: the brightest one wins
          const xx = f - o.d, ap = wAppear(xx), v = ap * (RESIDUAL + (PEAK - RESIDUAL) * wPulse(xx));
          if (v > val) val = v;
          if (ap > appear) appear = ap;
        }
        if (appear <= 0 || fade <= 0.002) continue;                                // no ring has reached it yet
        const calm = 0.5 + 0.5 * clamp01((o.d * R) / 260);                         // calmer right behind the text
        const a = (val + near * 0.25 * appear) * calm * fade;
        if (a < 0.006) continue;
        const k = Math.min(64, Math.ceil(a * 160)), path = (levels[k] ||= new Path2D());
        hex(path, o.x + o.qx, o.y + o.qy, s * 0.92 * (0.75 + 0.25 * appear) * (1 + 0.1 * near));
      }
      levels.forEach((path, k) => { c.globalAlpha = k / 160; c.stroke(path); });
      c.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; };
    const leave = () => { mx = my = -9999; };
    build(); raf = requestAnimationFrame(draw);
    addEventListener("resize", build); addEventListener("pointermove", move, { passive: true }); document.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", build); removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); };
  }, [burstAt, enteredAt]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}

type Phase = "boot" | "reveal" | "done";
type Live = { revealed: boolean; armed: boolean; t0: number; stop: () => void; swell: (fade?: number) => void; stage: number };

export default function Intro({ onReveal }: { onReveal: () => void }) {
  const [phase, setPhase] = useState<Phase>("boot");
  const [label, setLabel] = useState(STEPS[0].text);
  const [entered, setEntered] = useState(false);                 // sound is compulsory: nothing loads until the person presses Enter (that press also unlocks the browser's audio)
  const p = useMotionValue(0);                                   // 0 -> 1, drives everything
  const pctText = useTransform(p, (v) => String(Math.round(v * 100)).padStart(3, "0"));
  const headLeft = useTransform(p, (v) => `${v * 100}%`);       // the dot at the tip of the progress line
  const orbit = useTransform(p, (v) => v * 360);
  const glow = useTransform(p, [0, 1], [0.35, 1]);
  const wipe = useTransform(p, [0.62, 1], ["circle(0% at 50% 50%)", "circle(75% at 50% 50%)"]);   // the badge starts as a dark medallion and a disc of colour spreads out from its centre as loading completes (like the honeycomb ring)...
  const hold = useMotionValue(0);                                // 0 -> 1 while the visitor holds to begin
  const holdOn = useTransform(hold, (v): number => (v > 0.003 ? 1 : 0));
  const holdLeft = useTransform(hold, (v) => `${v * 100}%`);
  const press = useTransform(hold, [0, 1], [1, 1.06]);          // the badge swells a little as it charges
  const holding = useRef(false);
  const holdAnim = useRef<ReturnType<typeof animate> | null>(null);
  const holdStop = useRef<(fade?: number) => void>(() => {});
  const burstAt = useRef(0);
  const enteredAt = useRef(0);                                   // set when the hold completes: the honeycomb starts looping from here
  const live = useRef<Live>({ revealed: false, armed: false, t0: 0, stop: () => {}, swell: () => {}, stage: 0 });
  const revealCb = useRef(onReveal);
  revealCb.current = onReveal;

  useMotionValueEvent(p, "change", (v) => {
    let idx = 0; STEPS.forEach((s, i) => { if (v >= s.at) idx = i; });
    const t = STEPS[idx].text; setLabel((prev) => (prev === t ? prev : t));
    // each loader stage is a quiet bell, a step higher than the last (the "ready" stage is left silent: the signature answers it)
    const s = live.current;
    if (idx > s.stage) { if (s.armed && !s.revealed && idx <= 5) try { sfx.step(idx - 1); } catch {} s.stage = idx; }
  });

  const reveal = useCallback(() => {
    const s = live.current;
    if (s.revealed) return;
    s.revealed = true; s.stop();
    const d = document.documentElement;
    if (p.get() < 1) animate(p, 1, { duration: 0.5, ease: "easeOut" });
    d.dataset.intro = "reveal";          // the page becomes visible under the fading overlay
    try { localStorage.setItem("intro-seen", String(Date.now())); } catch {}   // repeat visitors skip the intro for 7 days
    revealCb.current();                  // remounts the page so its entrance animations start now
    window.scrollTo(0, 0);
    try { if ((navigator as any).userActivation?.hasBeenActive) { s.swell(0.5); sfx.signature(); } } catch {}
    // wait two frames so mounting the page never stutters the first frames of the fade
    requestAnimationFrame(() => requestAnimationFrame(() => { burstAt.current = performance.now(); setPhase("reveal"); }));
    window.setTimeout(() => { d.dataset.intro = "off"; setPhase("done"); }, 1300);
  }, [p]);

  /** the gate: press and hold anywhere (or hold Space / Enter). The press is the user gesture that unlocks audio, and the sound
      starts at once: a note rises while the badge ring fills. Let go early and it drains back; hold it to the end and the intro begins. */
  const startHold = useCallback(() => {
    if (holding.current) return;
    holding.current = true;
    try { setMuted(false); sfx.warm(); holdStop.current = sfx.holdCharge(HOLD_MS); } catch {}
    holdAnim.current = animate(hold, 1, {
      duration: HOLD_MS / 1000, ease: "linear",
      onComplete: () => {
        holding.current = false;
        try { holdStop.current(0.4); sfx.done(); } catch {}
        animate(hold, 0, { duration: 0.7, ease: SOFT });
        enteredAt.current = performance.now();   // the slower, continuous blossoms start from here (after the first one has finished)
        setEntered(true);
      },
    });
  }, [hold]);
  const endHold = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    holdAnim.current?.stop();
    try { holdStop.current(0.25); } catch {}
    animate(hold, 0, { duration: 0.45, ease: SOFT });
  }, [hold]);

  useEffect(() => {
    const d = document.documentElement, s = live.current;
    if (d.dataset.intro === "off" && !entered) { setPhase("done"); return; }   // the gate script decided to skip it (repeat visit, crawler, reduced motion)
    s.revealed = false; s.armed = false; s.t0 = performance.now(); s.stage = 0; s.swell = () => {};
    d.dataset.intro = "on"; p.set(0);

    if (!entered) {   // waiting at the gate: nothing runs until the hold completes (pointer handlers are on the overlay; these are the keyboard equivalent)
      const isKey = (e: KeyboardEvent) => e.key === "Enter" || e.key === " ";
      const down = (e: KeyboardEvent) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) startHold(); } };
      const up = (e: KeyboardEvent) => { if (isKey(e)) endHold(); };
      window.addEventListener("keydown", down); window.addEventListener("keyup", up);
      s.stop = () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
      return () => s.stop();
    }

    // sound is on from the first frame: the pad swells for the whole loading time (+ the 500ms pause) and hands over to the signature at the reveal
    s.armed = true;
    try { s.swell = sfx.introSwell(DURATION + 500); } catch {}
    let timer = 0;
    const run = animate(p, 1, { duration: DURATION / 1000, ease: [0.65, 0, 0.35, 1], onComplete: () => { timer = window.setTimeout(reveal, 500); } });
    const key = (e: KeyboardEvent) => { if (e.repeat) return; if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(); } };
    window.addEventListener("keydown", key);
    s.stop = () => { run.stop(); clearTimeout(timer); window.removeEventListener("keydown", key); };
    return () => { s.stop(); s.swell(0.1); };
  }, [p, reveal, entered, startHold, endHold]);

  if (phase === "done") return null;
  const revealing = phase === "reveal";
  const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } } };

  return (
    <motion.div
      role="status" aria-label="Loading portfolio. Press and hold to begin."
      onPointerDown={entered ? undefined : startHold} onPointerUp={entered ? undefined : endHold}
      onPointerCancel={entered ? undefined : endHold} onPointerLeave={entered ? undefined : endHold}
      onContextMenu={entered ? undefined : (e) => e.preventDefault()}
      initial={false} animate={{ opacity: revealing ? 0 : 1 }} transition={{ duration: 0.9, ease: SOFT }}
      className="intro-root fixed inset-0 z-[100] touch-none select-none overflow-hidden bg-black will-change-[opacity]"
    >
      <motion.div aria-hidden style={{ opacity: glow }} className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_44%,rgba(16,185,129,.08),transparent_70%)]" />
      <HoneyField p={p} burstAt={burstAt} enteredAt={enteredAt} />

      <motion.div
        initial={false} animate={revealing ? { opacity: 0, scale: 1.08, y: -10 } : { opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.7, ease: SOFT }}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-8 text-center will-change-transform"
      >
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { delayChildren: 0.25, staggerChildren: 0.13 } } }} className="flex flex-col items-center">
          {/* the badge (design in IntroBadge.tsx): it swells while you hold, then the dot orbits with the loading */}
          <motion.div variants={item} style={{ scale: press }} className="relative h-[clamp(180px,min(60vw,34vh),260px)] w-[clamp(180px,min(60vw,34vh),260px)]">
            <IntroBadge hold={hold} holdOn={holdOn} progress={p} orbit={orbit} wipe={wipe} />
          </motion.div>

          {/* name and tagline */}
          <div className="relative mt-8 flex w-fit max-w-full flex-col items-center">
            <motion.p variants={item} className="flex items-center justify-center gap-x-4 whitespace-nowrap text-[clamp(1.05rem,3.4vw,1.6rem)] font-light tracking-[0.08em] text-stone-200">
              <span aria-hidden className="h-px w-6 bg-gradient-to-r from-transparent to-ember/60 sm:w-10" />
              <span>Engineered to <span className="text-ember">outperform.</span></span>
              <span aria-hidden className="h-px w-6 bg-gradient-to-l from-transparent to-ember/60 sm:w-10" />
            </motion.p>
          </div>

          {/* the loader: one short hairline that fills with progress (its tip is the dot the section dividers use). The gate and the loader share
              this slot, so nothing shifts when the loader takes over. */}
          <motion.div variants={item} className="relative mt-8 h-12 w-[min(72vw,300px)]">
            {!entered && (
              <div className="absolute inset-x-0 top-0">
                <div aria-hidden className="relative h-px w-full bg-white/10">
                  <motion.span style={{ scaleX: hold }} className="absolute inset-0 origin-left bg-gradient-to-r from-ember/20 to-ember" />
                  <motion.span style={{ left: holdLeft }} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember shadow-glow" />
                </div>
                <motion.p animate={{ opacity: [0.4, 0.95, 0.4] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.34em] text-ember/80">hold to begin</motion.p>
              </div>
            )}
            {entered && (
              <div className="absolute inset-x-0 top-0">
                <div aria-hidden className="relative h-px w-full bg-gradient-to-r from-white/5 via-white/15 to-white/5">
                  <motion.span style={{ scaleX: p }} className="absolute inset-0 origin-left bg-gradient-to-r from-ember/20 to-ember" />
                  <motion.span style={{ left: headLeft }} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember shadow-glow" />
                </div>
                <div className="mt-4 flex items-baseline justify-between font-mono text-[10px] sm:text-[11px]">
                  <motion.span key={label} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="uppercase tracking-[0.18em] text-ember/70">{label}</motion.span>
                  <span className="tabular-nums text-stone-300"><motion.span>{pctText}</motion.span><span className="text-ember/70">%</span></span>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      </motion.div>

      {/* one quiet line at the bottom: why you are asked to hold, then skip once the intro is running */}
      <div className="absolute inset-x-0 bottom-7 flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.24em] text-stone-500 sm:bottom-10">
        {entered ? (
          <motion.button key="skip" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} onClick={reveal}
            className="group inline-flex items-center gap-2 text-stone-400 transition-colors duration-300 hover:text-white">
            skip <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
          </motion.button>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 1.1 }} className="inline-flex items-center gap-2.5">
            <svg viewBox="0 0 16 16" aria-hidden className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6v4h2.6L9 13V3L5.1 6z" /><path d="M11.2 5.6a3.6 3.6 0 0 1 0 4.8M13 3.9a6 6 0 0 1 0 8.2" /></svg>
            best with sound on
          </motion.p>
        )}
      </div>
    </motion.div>
  );
}