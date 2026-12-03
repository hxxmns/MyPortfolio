"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sound";

const NS = 18;
const TAU = Math.PI * 2;
const ease = (p: number) => 1 - (1 - p) * (1 - p);
const easeIO = (u: number) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const SAY = ["Hi there!", "Beep boop!", "Hello, world!", "Nice click!", "Whee!", "Let's build!", "404: boredom not found"];
const HYPE = ["", "", "Combo x3!", "Combo x4!", "Unstoppable!"];

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const mkPal = (s: number[][]) => Array.from({ length: 8 }, (_, i) => {
  const t = (i + 0.5) / 8, c = t < 0.5 ? mix(s[0], s[1], t * 2) : mix(s[1], s[2], (t - 0.5) * 2);
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3].toFixed(2)})`;
});
const PAL = {
  dark: mkPal([[255, 255, 255, 0.28], [255, 255, 255, 0.7], [255, 255, 255, 1]]),
  light: mkPal([[20, 16, 36, 0.28], [20, 16, 36, 0.7], [20, 16, 36, 1]]),
};

type Dot = { ux: number; uy: number; uz: number; x: number; y: number; nx: number; ny: number; z: number; r: number; ph: number; qx: number; qy: number; vx: number; vy: number };
const mkDot = (ux: number, uy: number, uz: number, r: number): Dot =>
  ({ ux, uy, uz, x: ux, y: uy, nx: ux, ny: uy, z: uz, r, ph: Math.random() * TAU, qx: 0, qy: 0, vx: 0, vy: 0 });

const HR = 1; // sphere radius (in R units)
const VW = 0.625, VH = 0.39, VY = 0.07, VN = 4; // visor: rounded rectangle, where the grid dims out
const fv = (x: number, y: number) => Math.pow(Math.abs(x / VW), VN) + Math.pow(Math.abs((y - VY) / VH), VN);

function build() {
  // Full dotted globe with even spacing: 8deg latitude rows, and each row gets as many dots as its circumference
  // allows (fewer toward the poles) so nothing bunches up. Only the front half is drawn.
  const head: Dot[] = [], st = (8 * Math.PI) / 180;
  for (let j = -10; j <= 10; j++) {
    const phi = j * st, cp = Math.cos(phi), sp = Math.sin(phi), n = Math.max(1, Math.round(45 * cp));
    for (let i = 0; i < n; i++) { const lam = ((i + (j & 1 ? 0.5 : 0)) / n) * TAU; head.push(mkDot(cp * Math.sin(lam), sp, cp * Math.cos(lam), 0.011)); }
  }
  const visor = Array.from({ length: 96 }, (_, k) => {
    const a = (k / 96) * TAU, c = Math.cos(a), n = Math.sin(a);
    return { x: VW * Math.sign(c) * Math.pow(Math.abs(c), 2 / VN), y: VY + VH * Math.sign(n) * Math.pow(Math.abs(n), 2 / VN) };
  });
  return { head, visor };
}

export default function DotMascot({ className = "" }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null), cvs = useRef<HTMLCanvasElement>(null);
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 1900); return () => clearTimeout(id); }, [msg]);

  useEffect(() => {
    const el = wrap.current!, cv = cvs.current!, ctx = cv.getContext("2d");
    if (!ctx) return;
    const c: CanvasRenderingContext2D = ctx;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const M = build(), body = M.head;
    let S = 0, R = 0, cx = 0, cy = 0, pad = 0, dpr = 1, raf = 0, visible = true, lastMove = -1e9, t0 = -1e9, lastT = 0, lastSay = -1;
    const GAZE_DELAY = 450, GAZE_RATE = 2.2; // ms before the eyes react, and follow speed (higher = faster)
    const trail: { t: number; x: number; y: number }[] = [];
    let px = 0, py = 0, gx = 0, gy = 0, happy = 0, blinkAt = 2400, blink = 1, combo = 0, lastClick = -1e9, n = 0, burst = false;

    const fit = () => {
      S = el.clientWidth; if (!S) return;
      R = (S * 0.41) / HR; cx = S / 2; cy = S / 2; pad = S * 0.15; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round((S + 2 * pad) * dpr);
    };
    const dot = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, Math.max(0.3, r), 0, TAU); c.fill(); };
    const sq = (x: number, y: number, hw: number, hh: number) => c.fillRect(x - hw, y - hh, hw * 2, hh * 2);

    const trigger = () => {
      const now = performance.now();
      combo = now - lastClick < 1500 ? Math.min(combo + 1, 5) : 1; lastClick = now; t0 = now; burst = false;
      try { sfx.pip(combo); } catch {  }
      let i = Math.floor(Math.random() * SAY.length); if (i === lastSay) i = (i + 1) % SAY.length; lastSay = i;
      setMsg({ id: ++n, text: combo >= 3 ? HYPE[combo - 1] : SAY[i] });
    };
    const scatter = () => {
      const k = 0.9 + 0.12 * combo;
      for (const d of body) {
        const ang = Math.atan2(d.y, d.x) + (Math.random() - 0.5) * 1.3, mag = R * (1.8 + Math.random() * 3) * k;
        d.vx += Math.cos(ang) * mag; d.vy += Math.sin(ang) * mag;
      }
    };
    const near = (cxp: number, cyp: number, rad: number) => { const b = el.getBoundingClientRect(); return Math.hypot(cxp - (b.left + cx), cyp - (b.top + cy)) < rad; };
    const onMove = (e: PointerEvent) => { px = e.clientX; py = e.clientY; lastMove = performance.now(); trail.push({ t: lastMove, x: px, y: py }); if (trail.length > 300) trail.shift(); el.style.cursor = near(e.clientX, e.clientY, R * HR) ? "pointer" : "default"; };
    const onDown = (e: PointerEvent) => { if (near(e.clientX, e.clientY, R * HR)) trigger(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); trigger(); } };
    const ro = new ResizeObserver(() => { fit(); draw(performance.now()); }); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !reduce) loop(performance.now()); }); io.observe(el);
    const mo = new MutationObserver(() => draw(performance.now())); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("pointermove", onMove, { passive: true }); el.addEventListener("pointerdown", onDown); el.addEventListener("keydown", onKey);

    function draw(t: number) {
      if (!S) return;
      const dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000)); lastT = t;
      const b = el.getBoundingClientRect(), cut = t - GAZE_DELAY;
      while (trail.length > 1 && trail[1].t <= cut) trail.shift();
      const seen = trail.length > 0 && trail[0].t <= cut ? trail[0] : null;
      const look = !reduce && !!seen && t - lastMove < 3500 + GAZE_DELAY, light = document.documentElement.dataset.theme === "light";
      const pal = light ? PAL.light : PAL.dark, mo_ = reduce ? 0 : 1;
      const W = light ? "20,16,36" : "255,255,255";
      let tx: number, ty: number;
      if (look) { const dx = seen!.x - (b.left + cx), dy = seen!.y - (b.top + cy), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300); tx = (dx / d) * k; ty = (dy / d) * k; }
      else { tx = reduce ? 0 : Math.sin(t / 1900) * 0.7; ty = reduce ? 0 : Math.cos(t / 1500) * 0.4; }
      const ge = 1 - Math.exp(-GAZE_RATE * dt); gx += (tx - gx) * ge; gy += (ty - gy) * ge;
      if (!reduce && t > blinkAt) { const p = (t - blinkAt) / 170; blink = Math.max(0.1, Math.abs(1 - p * 2)); if (p >= 1) { blink = 1; blinkAt = t + 2400 + Math.random() * 3000; } }

      const tau = (t - t0) / 1000, roll = combo >= 3 ? 720 : 360, hJ = R * (0.3 + 0.04 * combo);
      let jy = 0, sx = 1, sy = 1, boost = 0, rot = 0, squint = 0, land = 0;
      if (!reduce && tau >= 0 && tau < 1.5) {
        if (tau < 0.14) { const s = tau / 0.14; sy = 1 - 0.22 * s; sx = 1 + 0.16 * s; jy = R * 0.07 * s; squint = s; }
        else if (tau < 0.78) { const u = (tau - 0.14) / 0.64, st = 0.16 * Math.abs(2 * u - 1); jy = -hJ * 4 * u * (1 - u); sy = 1 + st; sx = 1 - st * 0.8; boost = 1; rot = roll * easeIO(u); }
        else { const v = (tau - 0.78) / 0.72, e = Math.exp(-4.5 * v) * Math.cos(11 * v); sy = 1 - 0.2 * e; sx = 1 + 0.15 * e; land = Math.exp(-5 * (tau - 0.78)); }
      }
      happy += ((tau >= 0 && tau < 1.7 ? 1 : 0) - happy) * 0.25;

      const bobN = mo_ * Math.sin(t / 650), rigX = 0, rigY = bobN * R * 0.035 + jy;

      if (!reduce) {
        if (!burst && tau >= 0.14 && tau < 1.4) { burst = true; scatter(); }
        for (const d of body) {
          d.vx += (-45 * d.qx - 7 * d.vx) * dt; d.vy += (-45 * d.qy - 7 * d.vy) * dt;
          d.qx += d.vx * dt; d.qy += d.vy * dt;
        }
      }

      c.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr); c.clearRect(-pad, -pad, S + 2 * pad, S + 2 * pad);



      const oX = cx, oY = cy;
      c.save(); c.translate(oX + rigX, oY + rigY); c.rotate((rot * Math.PI) / 180); c.scale(sx, sy); c.translate(-oX, -oY);

      const Lx = -0.5, Ly = -0.6, Lz = 0.65, Ll = Math.hypot(Lx, Ly, Lz);
      const vgx = gx * 0.2, vgy = gy * 0.15; // face window slides further than the globe turns
      const yaw = gx * 0.12, pit = gy * 0.09, cyw = Math.cos(yaw), syw = Math.sin(yaw), cpt = Math.cos(pit), spt = Math.sin(pit);
      for (const d of M.head) {
        const x1 = d.ux * cyw + d.uz * syw, z1 = -d.ux * syw + d.uz * cyw;
        d.nx = x1; d.ny = d.uy * cpt + z1 * spt; d.z = -d.uy * spt + z1 * cpt; d.x = HR * d.nx; d.y = HR * d.ny;
      }
      const shade = (d: Dot) => { const lit = Math.max(0, ((d.nx * Lx + d.ny * Ly + d.z * Lz) / Ll + 0.45) / 1.45); return clamp01(0.3 + 0.6 * lit + 0.4 * Math.pow(1 - d.z, 2.5)); };
      const headDot = (d: Dot, L: number, k: number) => {
        const X = cx + d.x * R + d.qx, Y = cy + d.y * R + d.qy;
        const sz = R * d.r * (0.3 + 0.8 * L) * (1 + mo_ * 0.07 * Math.sin(t / 600 + d.ph)) * (0.9 + 0.2 * d.z) * k;
        sq(X, Y, sz, sz);
      };
      for (const d of M.head) {
        if (d.z < 0.12 || fv(d.x - vgx, d.y - vgy) < 1) continue;
        const L = shade(d); c.fillStyle = pal[Math.min(7, (L * 8) | 0)]; headDot(d, L, 1);
      }

      const vsx = vgx * R, vsy = vgy * R;
      if (light) { c.fillStyle = "rgba(12,10,30,.94)"; c.beginPath(); M.visor.forEach((p, i) => { const X = cx + p.x * R + vsx, Y = cy + p.y * R + vsy; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); }
      c.fillStyle = "rgb(255,255,255)";
      for (const d of M.head) { if (d.z < 0.12 || fv(d.x - vgx, d.y - vgy) >= 1) continue; const L = shade(d); c.globalAlpha = 0.12 + 0.2 * L; headDot(d, L, 0.4); }
      c.globalAlpha = 1;

      const fxs = vgx * 1.3, fys = vgy * 1.3, E = 0.4; // E scales my eye layout down to the reference's eye size
      const bs = blink * (1 - squint * 0.55);
      for (const sg of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
          const r5 = Math.floor(i / 2), c2 = i % 2, u = r5 / 4;
          const x = lerp((c2 - 0.5) * 0.065, (u - 0.5) * 0.26, happy) * E, y = lerp((r5 - 2) * 0.065 * bs, -0.09 * Math.sin(Math.PI * u) + c2 * 0.055 + 0.04, happy) * E;
          const X = cx + (sg * 0.2 + x + fxs) * R, Y = cy + (0.03 + y + fys) * R, rr = R * 0.025 * E * 0.95;
          c.fillStyle = "rgba(255,255,255,.45)"; sq(X, Y, rr * 1.25, rr * 1.25);
          c.fillStyle = "#fff"; sq(X, Y, rr, rr);
        }
      }

      c.restore();

      const WT = [0.12, 0.42, 0.8], WC = [W, W, W];
      for (let k = 0; k < 2; k++) {
        const wp = (tau - WT[k]) / 0.75; if (wp < 0 || wp >= 1) continue;
        const rr = R * (HR + 0.38 * ease(wp)), wx = cx + rigX, wy = cy + rigY, fy2 = 1, wN = 40;
        c.fillStyle = `rgba(${WC[k]},${(1 - wp) * 0.9})`;
        for (let i = 0; i < wN; i++) { const an = (i / wN) * TAU + k; dot(wx + Math.cos(an) * rr, wy + Math.sin(an) * rr * fy2, R * 0.03 * (1 - wp * 0.4)); }
      }

      for (let i = 0; i < NS; i++) {
        const launch = i < 9, p = launch ? (tau - 0.12) / 1.0 : (tau - 0.8) / 0.9;
        if (reduce || p < 0 || p > 1) continue;
        const k = launch ? i : i - 9, ang = launch ? -Math.PI / 2 + (k - 4) * 0.55 : -Math.PI * ((k + 0.5) / 9), dist = launch ? R * (HR + (0.12 + (k % 3) * 0.05) * ease(p)) : R * (0.15 + (k % 3) * 0.1) * ease(p);
        const z = Math.max(4, R * 0.075), bx0 = cx + rigX, by0 = launch ? cy + rigY : cy + R * HR;
        const X = bx0 + Math.cos(ang) * dist, Y = by0 + Math.sin(ang) * dist + R * (launch ? 0.35 : 0.25) * p * p;
        c.globalAlpha = 1 - p;
        if (i % 3 === 0) {
          const u = z * 2.4 * (1 - p * 0.45), arm = u * 0.32, ph = p * 200 * Math.PI / 180, cs = Math.cos(ph) * arm, sn = Math.sin(ph) * arm;
          c.fillStyle = `rgb(${W})`;
          dot(X, Y, u * 0.13); dot(X + cs, Y + sn, u * 0.11); dot(X - cs, Y - sn, u * 0.11); dot(X - sn, Y + cs, u * 0.11); dot(X + sn, Y - cs, u * 0.11);
        } else { c.fillStyle = `rgb(${W})`; dot(X, Y, z * 0.5 * (1 - p * 0.45)); }
      }
      c.globalAlpha = 1;
    }
    function loop(t: number) { draw(t); if (!reduce && visible) raf = requestAnimationFrame(loop); }
    fit(); loop(performance.now());
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect(); removeEventListener("pointermove", onMove); el.removeEventListener("pointerdown", onDown); el.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <div ref={wrap} role="button" tabIndex={0} aria-label="A friendly floating robot made of dots. It looks toward your cursor. Click it to say hi." className={`relative aspect-square w-full touch-manipulation select-none outline-none focus-visible:ring-2 focus-visible:ring-ember ${className}`}>
      <canvas ref={cvs} aria-hidden className="pointer-events-none absolute" style={{ left: "-15%", top: "-15%", width: "130%", height: "130%" }} />
      <AnimatePresence>
        {msg && (
          <motion.span key={msg.id} role="status" initial={{ opacity: 0, scale: 0.4, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: -8 }} transition={{ type: "spring", stiffness: 420, damping: 20 }}
            className="pointer-events-none absolute right-[2%] top-[4%] origin-bottom-left whitespace-nowrap rounded-2xl rounded-bl-sm border border-ember/50 px-3.5 py-2 font-mono text-xs font-semibold text-white shadow-glow sm:text-sm"
            style={{ background: "rgba(14,9,32,.92)" }}>
            <span className="mr-1.5 text-ember">▸</span>{msg.text}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}