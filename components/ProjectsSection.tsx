"use client";
import { motion, type Transition } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Section from "./Section";
import Lightbox from "./Lightbox";
import { sfx } from "@/lib/sound";
import type { Project } from "@/lib/content";

type Tab = "demo" | "shots" | "about";
const accentOf = (p: Project) => p.accent || "#34d399";
const mix = (c: string, pct: number, w = "transparent") => `color-mix(in srgb, ${c} ${pct}%, ${w})`;
const Chip = ({ t }: { t: string }) => <li className="acc-text rounded-full border px-3 py-1 font-mono text-[11px]" style={{ borderColor: mix("var(--acc,#34d399)", 45), background: mix("var(--acc,#34d399)", 12), color: mix("var(--acc,#34d399)", 60, "white") }}>{t}</li>;
const ytEmbed = (u: string) => { const m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/); return m ? `https://www.youtube.com/embed/${m[1]}` : null; };
const Arrow = ({ dir }: { dir: "l" | "r" }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d={dir === "l" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>;
const toolBtn = "grid h-7 min-w-7 place-items-center rounded-md border border-white/10 px-2 font-mono text-[11px] text-stone-300 transition hover:border-ember hover:text-white";
const roundBtn = "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-black/30 text-ember transition hover:border-ember hover:shadow-glow disabled:opacity-30 disabled:hover:border-white/15 disabled:hover:shadow-none";

/* browser-style frame shared by demo + screenshots */
function Frame({ url, tools, children, frameRef, full }: { url: string; tools?: React.ReactNode; children: React.ReactNode; frameRef?: React.Ref<HTMLDivElement>; full?: boolean }) {
  return (
    <div ref={frameRef} className={`overflow-hidden border border-white/10 bg-black/50 shadow-[0_30px_80px_-30px_rgba(16,185,129,.55)] ${full ? "flex h-full flex-col" : "rounded-2xl"}`}>
      <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.04] px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden><i className="h-2.5 w-2.5 rounded-full bg-rouge/70" /><i className="h-2.5 w-2.5 rounded-full bg-ember/60" /><i className="h-2.5 w-2.5 rounded-full bg-white/20" /></span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-black/40 px-3 py-1 font-mono text-[11px] text-stone-400">{url}</span>
        {tools}
      </div>
      {children}
    </div>
  );
}

/* live demo / video */
function DemoViewer({ p }: { p: Project }) {
  const [run, setRun] = useState(false), [phone, setPhone] = useState(false), [k, setK] = useState(0);
  const [mode, setMode] = useState<"app" | "video">(p.demo ? "app" : "video");
  const box = useRef<HTMLDivElement>(null), [fs, setFs] = useState(false);
  useEffect(() => { const f = () => setFs(document.fullscreenElement === box.current); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  const goFull = () => { if (document.fullscreenElement) document.exitFullscreen(); else box.current?.requestFullscreen?.(); };
  const yt = p.video ? ytEmbed(p.video) : null;
  const src = mode === "app" ? p.demo! : p.video!;
  const external = /^https?:/.test(src);
  return (
    <div>
      <Frame url={src} frameRef={box} full={fs} tools={<>
        {p.demo && p.video && <button onClick={() => { setMode(mode === "app" ? "video" : "app"); setRun(false); }} className={toolBtn}>{mode === "app" ? "Video" : "App"}</button>}
        {mode === "app" && p.device !== "desktop" && <button aria-label="Phone or desktop width" onClick={() => setPhone(!phone)} className={toolBtn}>{phone ? "Desktop" : "Phone"}</button>}
        {mode === "app" && run && <button aria-label="Reload" onClick={() => setK(k + 1)} className={toolBtn}>↻</button>}
        <button aria-label="Full screen" title="Full screen" onClick={goFull} className={toolBtn}>{fs ? "✕" : "⛶"}</button>
        <a href={src} target="_blank" rel="noopener noreferrer" aria-label="Open in new tab" className={toolBtn}>↗</a>
      </>}>
        <div className={`relative grid place-items-center overflow-hidden bg-[#000000] ${fs ? "min-h-0 flex-1" : "h-[420px] sm:h-[520px] lg:h-[600px]"}`}>
          {!run ? (
            <button onClick={() => { sfx.open(); setRun(true); }} className="group absolute inset-0 grid place-items-center">
              {p.cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 blur-[2px] transition group-hover:opacity-45" />}
              <span className="relative flex flex-col items-center gap-3">
                <span className="grid h-16 w-16 place-items-center rounded-full border border-ember bg-ember/20 text-2xl text-white shadow-glow transition group-hover:scale-110">▶</span>
                <span className="font-mono text-xs text-stone-200">{mode === "app" ? "Try the sample" : "Play the demo video"}</span>
              </span>
            </button>
          ) : mode === "video" && !yt ? (
            <video key={k} src={src} controls autoPlay playsInline poster={p.cover} className="h-full w-full object-contain" />
          ) : (
            <iframe key={`${mode}${k}`} src={yt ?? src} title={`${p.title} demo`} loading="lazy" allow="fullscreen; autoplay" allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
              style={{ width: phone && mode === "app" ? 390 : "100%" }} className="h-full max-w-full border-0 bg-white" />
          )}
        </div>
      </Frame>
      <p className="mt-3 font-mono text-[11px] text-stone-500">{external && mode === "app" ? "Some sites block embedding. If it stays blank, use ↗ to open it in a new tab." : "This is a sandboxed sample. Nothing you do here is saved."}</p>
    </div>
  );
}

/* screenshots */
function ShotsViewer({ p }: { p: Project }) {
  const [cur, setI] = useState(0), [lb, setLb] = useState<number | null>(null), n = p.images.length;
  const i = Math.max(0, Math.min(cur, n - 1));   // never points past the last screenshot, so the viewer can never come up empty
  const go = (d: number) => { setI((i + d + n) % n); };
  const a = p.images[i];
  if (!a) return <p className="font-mono text-sm text-stone-500">No screenshots yet.</p>;
  return (
    <div>
      <Frame url={a.label || p.title} tools={<span className="font-mono text-[11px] text-stone-500">{i + 1}/{n}</span>}>
        <div className="relative grid aspect-video place-items-center bg-[#000000]">
          {/* no exit animation here, so it can never stall the project switch */}
          <motion.button key={a.src} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}
            onClick={() => setLb(i)} aria-label={`Enlarge ${a.label}`} className="h-full w-full cursor-zoom-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.src} alt={a.label} className="h-full w-full object-contain" />
          </motion.button>
          {n > 1 && (<>
            <button aria-label="Previous screenshot" onClick={() => go(-1)} className={`${roundBtn} glass absolute left-3 top-1/2 -translate-y-1/2`}><Arrow dir="l" /></button>
            <button aria-label="Next screenshot" onClick={() => go(1)} className={`${roundBtn} glass absolute right-3 top-1/2 -translate-y-1/2`}><Arrow dir="r" /></button>
          </>)}
        </div>
      </Frame>
      {n > 1 && (
        <ul className="mt-4 flex justify-center gap-2 overflow-x-auto pb-1">
          {p.images.map((im, k) => (
            <li key={im.src} className="shrink-0">
              <button onClick={() => setI(k)} aria-label={im.label} className={`block h-14 w-24 overflow-hidden rounded-md border transition ${k === i ? "border-ember shadow-glow" : "border-white/10 opacity-60 hover:opacity-100"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Lightbox items={p.images} index={lb} setIndex={setLb} />
    </div>
  );
}

/* write-up */
function About({ p }: { p: Project }) {
  const facts = [["Role", p.role], ["Year", p.year], ["Status", p.status]].filter(([, v]) => v) as [string, string][];
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      {p.body ? <div className="max-w-prose whitespace-pre-line leading-relaxed text-stone-300">{p.body}</div> : <p className="text-stone-500">No write-up yet.</p>}
      <div className="space-y-6">
        {p.cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover} alt={p.title} width={1200} height={900} decoding="async" className="max-h-56 w-full rounded-xl border border-white/10 object-cover" />}
        {facts.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {facts.map(([k, v]) => (<div key={k} className="contents"><dt className="text-stone-500">{k}</dt><dd className="text-stone-200">{v}</dd></div>))}
          </dl>
        )}
        {p.tags.length > 0 && (<div><p className="mb-2 text-sm text-stone-500">Built with</p><ul className="flex flex-wrap gap-2">{p.tags.map((t) => <Chip key={t} t={t} />)}</ul></div>)}
      </div>
    </div>
  );
}

/* the selected project */
function Stage({ p }: { p: Project }) {
  const tabs: [Tab, string][] = [];
  if (p.demo || p.video) tabs.push(["demo", "Sample use"]);
  if (p.images.length) tabs.push(["shots", `Screenshots (${p.images.length})`]);
  tabs.push(["about", "About"]);
  const [tab, setTab] = useState<Tab>(tabs[0][0]);
  const sub = [p.role, p.year, p.status].filter(Boolean).join("  ·  ");
  const acc = accentOf(p), lite = mix(acc, 60, "white");
  return (
    <div className="relative" style={{ "--acc": acc } as React.CSSProperties}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80" style={{ background: `radial-gradient(70% 100% at 50% 0, ${mix(acc, 28)}, transparent)` }} />
      {p.cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover} alt="" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80 w-full object-cover opacity-[0.14] blur-3xl" />}
      <div className="relative px-5 pb-8 pt-6 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-3xl font-bold text-white sm:text-4xl">{p.title}</h3>
            {sub && <p className="mt-1.5 font-mono text-xs text-stone-500">{sub}</p>}
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {p.live && <a href={p.live} target="_blank" rel="noopener noreferrer" style={{ borderColor: acc, color: lite }} className="rounded-full border px-4 py-2 transition hover:brightness-125">Live site ↗</a>}
            {p.github && <a href={p.github} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2 text-stone-200 transition hover:border-gold hover:text-gold">GitHub ↗</a>}
          </div>
        </div>
        <p className="mt-4 max-w-2xl leading-relaxed text-stone-400">{p.description}</p>
        {p.tags.length > 0 && tab !== "about" && <ul className="mt-4 flex flex-wrap gap-2">{p.tags.map((t) => <Chip key={t} t={t} />)}</ul>}

        <div role="tablist" aria-label={`${p.title} views`} className="mt-7 inline-flex max-w-full overflow-x-auto rounded-full border border-white/10 bg-black/30 p-1">
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => { if (tab !== id) setTab(id); }}
              className={`relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition ${tab === id ? "text-white" : "text-stone-500 hover:text-stone-300"}`}>
              {tab === id && <span aria-hidden style={{ borderColor: mix(acc, 60), background: mix(acc, 25), boxShadow: `0 0 24px -6px ${acc}` }} className="absolute inset-0 rounded-full border" />}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>

        <div className="mt-5">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            {tab === "demo" && <DemoViewer p={p} />}
            {tab === "shots" && <ShotsViewer p={p} />}
            {tab === "about" && <About p={p} />}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/* section */
const top = () => document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });

function ProjectCard({ p, focus }: { p: Project; focus: boolean }) {
  const acc = accentOf(p), lite = mix(acc, 60, "white");
  const sub = [p.role, p.year].filter(Boolean).join("  ·  ");
  return (
    <div style={{ "--acc": acc, borderColor: mix(acc, focus ? 45 : 22), background: `linear-gradient(180deg, ${mix(acc, 18)}, ${mix(acc, 4)})`, boxShadow: "0 20px 40px -24px rgba(0,0,0,.85)" } as React.CSSProperties}
      className="glass proj-card group h-full overflow-hidden rounded-2xl border transition-shadow duration-300">
      <div className="flex h-full flex-col text-left">
        <div className="relative aspect-[4/3] overflow-hidden" style={{ background: `linear-gradient(135deg, ${mix(acc, 55)}, ${mix(acc, 8)})` }}>
          {p.cover
            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            : <span className="grid h-full place-items-center font-mono text-6xl" style={{ color: lite, opacity: 0.55 }}>{p.title.charAt(0)}</span>}
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          {(p.demo || p.video) && <span className="absolute left-3 top-3 rounded-full border bg-black/50 px-2.5 py-0.5 font-mono text-[10px] backdrop-blur" style={{ borderColor: mix(acc, 70), color: lite }}>▶ Sample</span>}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="truncate text-lg font-bold text-white">{p.title}</h3>
          {sub && <p className="mt-0.5 font-mono text-[11px] text-stone-500">{sub}</p>}
          <p className="mt-2 line-clamp-2 min-h-[2.9rem] flex-1 text-sm leading-relaxed text-stone-400">{p.description}</p>
          {p.tags.length > 0 && <ul className="mt-3 flex max-h-[1.75rem] flex-wrap gap-1.5 overflow-hidden">{p.tags.slice(0, 3).map((t) => <Chip key={t} t={t} />)}</ul>}
          <span className="acc-text mt-4 font-mono text-xs" style={{ color: focus ? lite : undefined }}>{focus ? "Open project ↗" : <span className="text-stone-500">Bring to center</span>}</span>
        </div>
      </div>
    </div>
  );
}

/* looping fan carousel: the middle card is the focus, SHOW cards on each side stay visible (2 => 5 on screen),
   side cards are dimmed, lean away from the middle, and light up + lift when hovered */
const SHOW = 2;
const DIM = [0, 0.5, 0.68];                 // how dark a card is by distance from the middle

function Slot({ p, off, n, cw, ch, step, onClick }: { p: Project; off: number; n: number; cw: number; ch: number; step: number; onClick: () => void }) {
  const prev = useRef(off);
  const [lit, setLit] = useState(false);
  const jump = Math.abs(off - prev.current) > n / 2;   // card wrapped around from one end to the other
  prev.current = off;
  const d = Math.abs(off), op = d <= SHOW ? 1 : 0, side = d > 0 && d <= SHOW;
  const t: Transition = jump
    ? { x: { duration: 0 }, y: { duration: 0 }, rotate: { duration: 0 }, scale: { duration: 0 }, opacity: { duration: 0.4 } }
    : { type: "spring", stiffness: 260, damping: 28 };
  return (
    <motion.div role="button" tabIndex={d <= SHOW ? 0 : -1} aria-hidden={d > SHOW} aria-label={off === 0 ? `Open ${p.title}` : `Show ${p.title}`}
      onClick={onClick} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
      onMouseEnter={() => { setLit(true); if (side) sfx.card(); }} onMouseLeave={() => setLit(false)}
      onFocus={() => setLit(true)} onBlur={() => setLit(false)}
      initial={false} animate={{ x: off * step, y: d * 18, rotate: off * 5.5, scale: 1 - d * 0.07, opacity: jump ? [0, op] : op }} transition={t}
      style={{ width: cw, height: ch, left: "50%", marginLeft: -cw / 2, zIndex: 10 - d, transformOrigin: "50% 100%", pointerEvents: d > SHOW ? "none" : "auto" }}
      className="absolute top-6 cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ember">
      {/* the lift is on this inner layer so the hover area stays put and never flickers */}
      <motion.div animate={{ y: side && lit ? -16 : 0 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className="relative h-full">
        <ProjectCard p={p} focus={off === 0} />
        <span aria-hidden className="proj-dim pointer-events-none absolute inset-0 rounded-2xl bg-black transition-opacity duration-300" style={{ opacity: side && !lit ? DIM[d] ?? 0 : 0 }} />
      </motion.div>
    </motion.div>
  );
}

function Carousel({ projects, onOpen }: { projects: Project[]; onOpen: (k: number) => void }) {
  const box = useRef<HTMLDivElement>(null), moved = useRef(false);
  const n = projects.length, half = Math.floor(n / 2);
  const [w, setW] = useState(0), [a, setA] = useState(half);       // start on the middle project
  const wide = w >= 768, small = w > 0 && w < 520, cw = w ? (wide ? w * 0.2 : small ? w * 0.62 : w * 0.42) : 0, step = cw * (wide ? 0.56 : small ? 0.64 : 0.4), cardH = cw * 0.75 + 210, ch = cardH + 24;   // smaller step = more overlap
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const go = (k: number) => { const t = ((k % n) + n) % n; if (t !== a) sfx.shuffle(); setA(t); };                // wraps both ways
  const off = (k: number) => ((((k - a + half) % n) + n) % n) - half;
  const click = (k: number) => { if (moved.current) return; if (k === a) onOpen(k); else go(k); };
  return (
    <div className="relative" onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(a + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(a - 1); } }}>
      <motion.div ref={box} aria-label="Projects" style={{ height: ch + 56, touchAction: "pan-y", visibility: w ? "visible" : "hidden" }} className="relative overflow-x-clip"
        onPan={(_, i) => { if (Math.abs(i.offset.x) > 12) moved.current = true; }}
        onPanEnd={(_, i) => { if (i.offset.x < -60) go(a + 1); else if (i.offset.x > 60) go(a - 1); setTimeout(() => { moved.current = false; }, 0); }}>
        {w > 0 && projects.map((x, k) => <Slot key={x.slug} p={x} off={off(k)} n={n} cw={cw} ch={cardH} step={step} onClick={() => click(k)} />)}
      </motion.div>
      {n > 1 && (<>
        <button aria-label="Previous project" onClick={() => go(a - 1)} className={`${roundBtn} glass absolute left-0 top-1/2 z-20 -translate-y-1/2`}><Arrow dir="l" /></button>
        <button aria-label="Next project" onClick={() => go(a + 1)} className={`${roundBtn} glass absolute right-0 top-1/2 z-20 -translate-y-1/2`}><Arrow dir="r" /></button>
        <div className="flex justify-center gap-2">
          {projects.map((x, k) => <button key={x.slug} aria-label={`Go to ${x.title}`} onClick={() => go(k)} className={`h-1.5 rounded-full transition-all ${k === a ? "w-6 bg-ember shadow-glow" : "w-1.5 bg-white/25 hover:bg-white/50"}`} />)}
        </div>
      </>)}
    </div>
  );
}

export default function ProjectsSection({ projects }: { projects: Project[] }) {
  const [sel, setSel] = useState<number | null>(null), [dir, setDir] = useState(1);
  const n = projects.length;
  const close = () => { sfx.cardClose(); setSel(null); setTimeout(top, 50); };
  useEffect(() => {
    if (sel === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { sfx.cardClose(); setSel(null); setTimeout(top, 50); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel]);

  useEffect(() => {   // "open project" coming from the command palette
    const h = (e: Event) => { const k = projects.findIndex((p) => p.slug === (e as CustomEvent<string>).detail); if (k < 0) return; sfx.cardOpen(); setDir(1); setSel(k); setTimeout(top, 50); };
    window.addEventListener("portfolio:open-project", h);
    return () => window.removeEventListener("portfolio:open-project", h);
  }, [projects]);

  if (n === 0) return <Section id="projects" title="Projects"><p className="font-mono text-stone-500">Projects will appear here soon.</p></Section>;
  const open = (k: number) => { sfx.cardOpen(); setDir(1); setSel(k); setTimeout(top, 50); };
  const pick = (k: number) => { if (sel === null || k === sel || k < 0 || k >= n) return; setDir(k > sel ? 1 : -1); setSel(k); };

  return (
    <Section id="projects" title="Projects">
      {sel !== null && (
        <p className="mb-6 flex items-start gap-2.5 rounded-xl border border-ember/30 bg-ember/[0.06] px-4 py-3 font-mono text-xs leading-relaxed text-stone-300">
          <span aria-hidden className="text-ember">ⓘ</span>
          <span>The samples in this section are only samples. They are not the full experience of each project.</span>
        </p>
      )}

      {/* the carousel stays mounted (just hidden) so going back never remounts it */}
      <motion.div initial={false} animate={{ opacity: sel === null ? 1 : 0 }} transition={{ duration: 0.25 }} hidden={sel !== null}>
        <Carousel projects={projects} onOpen={open} />
      </motion.div>
      {sel !== null && (
          <motion.div key="detail" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <div className="glass overflow-hidden rounded-3xl border-ember/20">
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
                <button onClick={close} className="flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-black/30 py-2 pl-3 pr-4 font-mono text-xs text-stone-200 transition hover:border-ember hover:text-white hover:shadow-glow">
                  <Arrow dir="l" /> All projects
                </button>
                <div role="tablist" aria-label="Projects" className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); pick(sel + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); pick(sel - 1); } }}>
                  {projects.map((x, k) => {
                    const on = k === sel;
                    return (
                      <button key={x.slug} role="tab" aria-selected={on} onClick={() => pick(k)}
                        className={`relative flex shrink-0 items-center gap-3 rounded-2xl border py-1.5 pl-1.5 pr-4 text-left transition ${on ? "border-ember/50 text-white" : "border-transparent text-stone-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-stone-200"}`}>
                        {on && <motion.span layoutId="proj-pill" className="absolute inset-0 rounded-2xl bg-ember/15 shadow-[0_0_30px_-12px_rgba(52,211,153,.7)]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                        <span className="relative h-11 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-ember/20 to-transparent">
                          {x.cover
                            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={x.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                            : <span className="grid h-full place-items-center font-mono text-lg text-ember/60">{x.title.charAt(0)}</span>}
                        </span>
                        <span className="relative max-w-[12rem] truncate text-sm font-semibold">{x.title}</span>
                      </button>
                    );
                  })}
                </div>
                <button aria-label="Previous project" disabled={sel === 0} onClick={() => pick(sel - 1)} className={roundBtn}><Arrow dir="l" /></button>
                <button aria-label="Next project" disabled={sel === n - 1} onClick={() => pick(sel + 1)} className={roundBtn}><Arrow dir="r" /></button>
              </div>
              {/* keyed by project: the old one is swapped out at once and the new one slides in. No exit animation to wait for, so the switch can never stall on an empty view. */}
              <motion.div key={projects[sel].slug} initial={{ opacity: 0, x: 28 * dir }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
                <Stage p={projects[sel]} />
              </motion.div>
            </div>
          </motion.div>
      )}
    </Section>
  );
}