"use client";
import { motion } from "framer-motion";
import { useId, useState } from "react";
import Section, { fadeUp } from "./Section";
import Modal from "./Modal";
import HScroll from "./HScroll";
import type { Achievement } from "@/lib/content";

/* ───────── what kind of award is it? read from the honor and title text, so no new field is needed ─────────
   gold is the default. Write "2nd Place" / "Silver" or "3rd Place" / "Bronze" in the honor and the medal changes metal and ribbon. */
type Tier = "gold" | "silver" | "bronze";
type Emblem = "star" | "laurel" | "trophy";

const PAL: Record<Tier, { label: string; rimL: string; rimM: string; rimD: string; faceL: string; faceD: string; embL: string; embD: string; embS: string; ribL: string; ribD: string; stripe: string; tint: string }> = {
  gold:   { label: "Gold",   rimL: "#fff3bf", rimM: "#f2c230", rimD: "#9a6a0a", faceL: "#ffe9a0", faceD: "#dfa11d", embL: "#fff2b8", embD: "#a56c05", embS: "#6b4204", ribL: "#e0233f", ribD: "#8f0f26", stripe: "#ffffff", tint: "#f5c542" },
  silver: { label: "Silver", rimL: "#ffffff", rimM: "#cdd5df", rimD: "#6f7b8a", faceL: "#f4f7fa", faceD: "#aeb8c4", embL: "#ffffff", embD: "#76828f", embS: "#444f5c", ribL: "#2f64d8", ribD: "#14338f", stripe: "#e8efff", tint: "#cbd5e1" },
  bronze: { label: "Bronze", rimL: "#ffdcb8", rimM: "#d0803a", rimD: "#7a4313", faceL: "#f0b27a", faceD: "#b56a2a", embL: "#ffdcb8", embD: "#87470f", embS: "#4a2608", ribL: "#1f9a5c", ribD: "#0d5a33", stripe: "#eafff3", tint: "#cd7f32" },
};

const textOf = (a: Achievement) => `${a.honor} ${a.title}`.toLowerCase();
const tierOf = (a: Achievement): Tier => { const t = textOf(a); return /\b(2nd|second|silver|runner)/.test(t) ? "silver" : /\b(3rd|third|bronze)/.test(t) ? "bronze" : "gold"; };
/* school honors get a laurel wreath, contests and prizes a trophy, anything else a star */
const emblemOf = (a: Achievement): Emblem => {
  const t = textOf(a);
  if (/(dean|honor|laude|scholar|academic|excellence|graduat|valedictorian|salutatorian|distinction|lister|latin|president)/.test(t)) return "laurel";
  if (/(champion|place|winner|finalist|hackathon|contest|competition|best|top \d)/.test(t)) return "trophy";
  return "star";
};

const poly = (n: number, ro: number, ri: number) =>
  Array.from({ length: n * 2 }, (_, k) => { const t = -Math.PI / 2 + (k * Math.PI) / n, r = k % 2 ? ri : ro; return `${(r * Math.cos(t)).toFixed(2)},${(r * Math.sin(t)).toFixed(2)}`; }).join(" ");
const STAR = poly(5, 15, 6.4), MINI = poly(5, 6.4, 2.8);
/* one branch of the laurel: six leaves along an arc, each turned to follow it (the other branch is the mirror image) */
const LEAVES = [105, 130, 155, 180, 205, 230].map((a) => { const t = (a * Math.PI) / 180; return [18.5 * Math.cos(t), 18.5 * Math.sin(t), a + 90] as const; });

/* ───────── the medal: ribbon, clasp, ring, then a real disc (bevelled rim, beaded edge, groove, embossed emblem, gloss, and a sheen that sweeps on hover) ───────── */
function Medal({ tier, emblem, className = "h-48" }: { tier: Tier; emblem: Emblem; className?: string }) {
  const id = useId().replace(/:/g, ""), p = PAL[tier], u = (k: string) => `url(#${id}${k})`;
  const emb = { fill: u("e"), stroke: p.embS, strokeWidth: 1.3, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 100 152" aria-hidden className={`aw-medal w-auto overflow-visible ${className}`} style={{ transformOrigin: "50% 0%", filter: "drop-shadow(0 7px 7px rgba(0,0,0,.45))" }}>
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.ribL} /><stop offset="1" stopColor={p.ribD} /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.rimL} /><stop offset=".5" stopColor={p.rimM} /><stop offset="1" stopColor={p.rimD} /></linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={p.rimD} /><stop offset=".45" stopColor={p.rimL} /><stop offset="1" stopColor={p.rimM} /></linearGradient>
        <radialGradient id={`${id}f`} cx=".35" cy=".3" r=".85"><stop offset="0" stopColor={p.faceL} /><stop offset="1" stopColor={p.faceD} /></radialGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.embL} /><stop offset="1" stopColor={p.embD} /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><circle cx="50" cy="112" r="34" /></clipPath>
      </defs>

      {/* ribbon: two straps that cross, each with a centre stripe; they start above the top edge so the swing never shows a gap */}
      <polygon points="17,-14 43,-14 66,64 40,64" fill={u("a")} />
      <polygon points="27,-14 33,-14 56,64 50,64" fill={p.stripe} opacity=".88" />
      <polygon points="57,-14 83,-14 60,64 34,64" fill={u("a")} />
      <polygon points="57,-14 83,-14 60,64 34,64" fill="#000" opacity=".16" />
      <polygon points="67,-14 73,-14 50,64 44,64" fill={p.stripe} opacity=".8" />
      <path d="M17 -14L40 64M43 -14L66 64M57 -14L34 64M83 -14L60 64" stroke="#000" strokeOpacity=".22" fill="none" />

      {/* clasp and ring */}
      <rect x="39" y="56" width="22" height="14" rx="4" fill={u("m")} stroke={p.embS} strokeOpacity=".5" />
      <circle cx="50" cy="76" r="6" fill="none" stroke={u("r")} strokeWidth="3" />

      {/* the disc */}
      <circle cx="50" cy="112" r="34" fill={u("r")} stroke={p.embS} strokeOpacity=".55" />
      <circle cx="50" cy="112" r="30.4" fill="none" stroke={p.rimL} strokeOpacity=".75" strokeWidth="1.8" strokeDasharray="0.1 3.373" strokeLinecap="round" />
      <circle cx="50" cy="112" r="27.6" fill="none" stroke="#000" strokeOpacity=".35" />
      <circle cx="50" cy="112" r="26.8" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".8" />
      <circle cx="50" cy="112" r="26" fill={u("f")} />

      {/* the emblem, pressed into the face: a soft shadow under it, then the lit shape */}
      <g transform="translate(50 112)">
        {emblem === "star" && <><polygon points={STAR} transform="translate(.9 1.2)" fill="#000" opacity=".3" /><polygon points={STAR} transform="translate(-.7 -.8)" fill="#fff" opacity=".55" /><polygon points={STAR} {...emb} /></>}
        {emblem === "laurel" && (
          <>
            {[1, -1].map((s) => (
              <g key={s} transform={`scale(${s} 1)`} fill={u("e")} stroke={p.embS} strokeWidth=".9">
                {LEAVES.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="5.2" ry="2.3" transform={`rotate(${r} ${x} ${y})`} />)}
              </g>
            ))}
            <polygon points={MINI} transform="translate(.6 .9)" fill="#000" opacity=".3" /><polygon points={MINI} transform="translate(-.5 -.6)" fill="#fff" opacity=".55" /><polygon points={MINI} {...emb} />
          </>
        )}
        {emblem === "trophy" && (
          <g transform="translate(0 -1)">
            <g transform="translate(.8 1.1)" fill="#000" opacity=".3"><path d="M-7.5 -11H7.5V-3.5C7.5 2.5 4 6 0 6S-7.5 2.5-7.5 -3.5Z" /><rect x="-6" y="11" width="12" height="3.2" rx="1.2" /></g>
            <g transform="translate(-.6 -.7)" fill="#fff" opacity=".5"><path d="M-7.5 -11H7.5V-3.5C7.5 2.5 4 6 0 6S-7.5 2.5-7.5 -3.5Z" /><rect x="-6" y="11" width="12" height="3.2" rx="1.2" /></g>
            <path d="M-7.5 -8H-12.5C-12.5 -2 -10 .5 -6.5 1M7.5 -8H12.5C12.5 -2 10 .5 6.5 1" fill="none" stroke={p.embS} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M-7.5 -8H-12.5C-12.5 -2 -10 .5 -6.5 1M7.5 -8H12.5C12.5 -2 10 .5 6.5 1" fill="none" stroke={u("e")} strokeWidth="1.2" strokeLinecap="round" />
            <path d="M-7.5 -11H7.5V-3.5C7.5 2.5 4 6 0 6S-7.5 2.5-7.5 -3.5Z" {...emb} />
            <path d="M-1.6 6H1.6V11H-1.6Z" {...emb} /><rect x="-6" y="11" width="12" height="3.2" rx="1.2" {...emb} />
          </g>
        )}
      </g>

      {/* gloss + the sheen that sweeps across when the card is hovered */}
      <g clipPath={`url(#${id}c)`}>
        <ellipse cx="40" cy="96" rx="22" ry="11" transform="rotate(-35 40 96)" fill={u("g")} />
        <rect className="aw-sheen" x="20" y="70" width="18" height="90" fill={u("s")} style={{ transform: "translateX(-90px) skewX(-20deg)", opacity: 0 }} />
      </g>
    </svg>
  );
}

const CSS = `
@keyframes aw-swing{0%{transform:rotate(0)}22%{transform:rotate(5deg)}52%{transform:rotate(-3.5deg)}78%{transform:rotate(1.6deg)}100%{transform:rotate(0)}}
@keyframes aw-shine{0%{transform:translateX(-90px) skewX(-20deg);opacity:0}15%{opacity:1}100%{transform:translateX(120px) skewX(-20deg);opacity:0}}
.aw-card:hover .aw-medal,.aw-card:focus-visible .aw-medal{animation:aw-swing 1.15s ease-out}
.aw-card:hover .aw-sheen,.aw-card:focus-visible .aw-sheen,.aw-once .aw-sheen{animation:aw-shine .95s ease-out .1s both}
.aw-once .aw-sheen{animation-delay:.45s}
@media (prefers-reduced-motion:reduce){.aw-medal,.aw-sheen{animation:none!important}}`;

const stage = (tint: string) => ({ background: `radial-gradient(ellipse 62% 78% at 50% 66%, ${tint}30, transparent 72%), linear-gradient(180deg, rgba(255,255,255,.04), transparent)` });

function Card({ a, first, last, onOpen }: { a: Achievement; first: boolean; last: boolean; onOpen: () => void }) {
  const tier = tierOf(a), p = PAL[tier], excerpt = a.body.trim();
  return (
    <motion.div variants={fadeUp} className="relative flex w-[17rem] shrink-0 flex-col pt-9 sm:w-72">
      {/* the timeline rail: every card draws its own piece, and it reaches across the gap so the line never breaks */}
      <i aria-hidden className={`absolute top-[14px] h-px ${last ? "left-0 right-8 bg-gradient-to-r from-ember/45 to-transparent" : "-right-5 left-0 bg-ember/30"}`} />
      <i aria-hidden className="absolute left-5 top-[14px] z-10 h-3 w-3 -translate-y-1/2 rounded-full border-2 bg-void" style={{ borderColor: p.rimM, ...(first ? { background: p.rimM } : null) }} />
      {first && a.year && <span className="absolute left-10 top-[14px] z-10 -translate-y-1/2 bg-void px-2 font-mono text-sm font-bold text-ember">{a.year}</span>}

      <motion.button type="button" onClick={onOpen} whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 380, damping: 26 }} aria-label={`${a.title}, ${p.label} award, view details`}
        className="aw-card glass group relative flex h-full min-h-[26rem] flex-col overflow-hidden rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ember">
        {/* the medal hangs from the top edge of the card, on its own spotlight */}
        <div className="relative flex h-48 shrink-0 justify-center overflow-hidden border-b border-white/[0.07]" style={stage(p.tint)}>
          <Medal tier={tier} emblem={emblemOf(a)} />
          {a.year && <span className="absolute left-3 top-3 font-mono text-xs font-bold text-stone-400">{a.year}</span>}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <span className="mb-3 inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase leading-tight tracking-widest text-stone-300">
            <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: `radial-gradient(circle at 30% 30%, ${p.rimL}, ${p.rimM} 55%, ${p.rimD})` }} />
            <span className="truncate">{a.honor || p.label}</span>
          </span>
          <h3 className="line-clamp-2 font-serif text-xl font-bold leading-snug text-white">{a.title}</h3>
          {a.issuer && <p className="mt-1 text-sm text-stone-400">{a.issuer}</p>}
          {excerpt && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone-400">{excerpt}</p>}
          <span className="mt-auto flex items-center gap-1.5 pt-5 font-mono text-xs text-ember">View details <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span></span>
        </div>
      </motion.button>
    </motion.div>
  );
}

export default function AchievementsSection({ items }: { items: Achievement[] }) {
  const [sel, setSel] = useState<Achievement | null>(null);
  if (items.length === 0) return null;

  const years = items.map((a) => parseInt(a.year, 10)).filter((y) => !Number.isNaN(y));
  const lo = Math.min(...years), hi = Math.max(...years);
  const range = years.length ? (lo === hi ? `${hi}` : `${lo} – ${hi}`) : "";
  const selTier = sel ? tierOf(sel) : "gold";

  return (
    <Section id="achievements" title="Honors & Distinctions">
      <style>{CSS}</style>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 font-mono text-xs text-stone-500">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <p><span className="text-base font-bold text-ember">{String(items.length).padStart(2, "0")}</span> {items.length === 1 ? "honor" : "honors"}{range && <> · {range}</>}</p>
        </div>
      </div>

      <HScroll>
        {items.map((a, i) => (
          <Card key={a.slug} a={a} first={!!a.year && (i === 0 || a.year !== items[i - 1].year)} last={i === items.length - 1} onOpen={() => setSel(a)} />
        ))}
      </HScroll>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.title ?? ""} wide={false}>
        {sel && (
          <div className="aw-once">
            <div className="flex justify-center overflow-hidden border-b border-white/10" style={stage(PAL[selTier].tint)}>
              <Medal tier={selTier} emblem={emblemOf(sel)} className="h-52" />
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                {sel.year && <span className="rounded border border-ember/40 px-2 py-0.5 text-ember">{sel.year}</span>}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-0.5 uppercase tracking-widest text-stone-300">
                  <i className="h-2 w-2 rounded-full" style={{ background: `radial-gradient(circle at 30% 30%, ${PAL[selTier].rimL}, ${PAL[selTier].rimM} 55%, ${PAL[selTier].rimD})` }} />{sel.honor || PAL[selTier].label}
                </span>
              </div>
              <h3 className="mt-3 font-serif text-2xl font-bold leading-snug text-white">{sel.title}</h3>
              {sel.issuer && <p className="mt-1 text-stone-400">{sel.issuer}</p>}
              <div className="mt-5 whitespace-pre-line border-t border-white/10 pt-5 leading-relaxed text-stone-300">{sel.body.trim() || "No additional details."}</div>
            </div>
          </div>
        )}
      </Modal>
    </Section>
  );
}