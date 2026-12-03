"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Lightbox from "./Lightbox";
import type { Experience } from "@/lib/content";

const pad = (n: number) => String(n).padStart(2, "0");
const yearOf = (e: Experience) => Math.floor(Math.max(...e.positions.map((p) => p.startKey)) / 12);

/* ───────── detail panel (desktop: left column · mobile: inside the card) ───────── */
function Detail({ e }: { e: Experience }) {
  const [lb, setLb] = useState<number | null>(null);
  const span = Math.max(1, e.endKey - e.startKey + 1);
  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${e.current ? "border-ember/50 bg-ember/10 text-ember" : "border-white/15 text-stone-400"}`}>
          {e.current && <i className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember shadow-glow" />}{e.current ? "Ongoing" : "Completed"}
        </span>
        <span className="rounded-full border border-white/10 px-2.5 py-1 text-stone-400">{e.category}</span>
      </div>
      <h3 className="mt-3 text-xl font-bold leading-snug text-white">{e.organization}</h3>
      <p className="mt-1 font-mono text-xs text-stone-400">{e.label}{e.duration && <span className="text-stone-600"> · {e.duration}</span>}{e.location && <span className="text-stone-600"> · {e.location}</span>}</p>

      {e.body && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-stone-300">{e.body}</p>}

      <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-stone-500">Roles · {e.positions.length}</p>
      <ol className="mt-3 space-y-4">
        {e.positions.map((p, k) => {
          const left = ((p.startKey - e.startKey) / span) * 100, width = Math.min(100 - left, Math.max(5, ((p.endKey - p.startKey + 1) / span) * 100));
          return (
            <li key={p.title + k}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-stone-100"><span className={`mr-1.5 text-xs ${p.current ? "text-ember" : "text-stone-700"}`}>✦</span>{p.title}</p>
                <p className="shrink-0 text-right font-mono text-[11px] text-stone-500">{p.label}{p.duration && <><br /><span className="text-stone-600">{p.duration}</span></>}</p>
              </div>
              {e.positions.length > 1 && (
                <div className="relative mt-2 h-1.5 rounded-full bg-white/[0.06]" aria-hidden>
                  <motion.i className={`absolute inset-y-0 rounded-full ${p.current ? "bg-gradient-to-r from-rouge to-ember shadow-glow" : "bg-white/30"}`} style={{ left: `${left}%`, width: `${width}%`, transformOrigin: "0 50%" }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, delay: 0.1 + k * 0.08 }} />
                </div>
              )}
              {p.body && <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-stone-400">{p.body}</p>}
            </li>
          );
        })}
      </ol>

      {e.tags.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{e.tags.map((t) => <li key={t} className="rounded border border-rouge/40 bg-rouge/10 px-2 py-0.5 font-mono text-[11px] text-rouge">{t}</li>)}</ul>}

      {e.images.length > 0 && (<>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-stone-500">Moments</p>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {e.images.map((im, k) => (
            <li key={im.src}><button onClick={() => setLb(k)} aria-label={`Enlarge ${im.label}`} className="block aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/10 transition hover:border-ember hover:shadow-glow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.src} alt={im.label} loading="lazy" className="h-full w-full object-cover" />
            </button></li>
          ))}
        </ul>
        <Lightbox items={e.images} index={lb} setIndex={setLb} />
      </>)}
    </div>
  );
}

/* ───────── section ───────── */
export default function ExperiencesSection({ experiences, label = "05 / RECORD", blurb = "A growing record of creative leadership, software development, and community building." }: { experiences: Experience[]; label?: string; blurb?: string }) {
  const n = experiences.length;
  const [active, setActive] = useState(0), [pinned, setPinned] = useState<number | null>(null);
  const olRef = useRef<HTMLOListElement>(null), scrollRef = useRef<HTMLDivElement>(null), refs = useRef<(HTMLLIElement | null)[]>([]);
  const [desk, setDesk] = useState(false);   // lg+ : the timeline has its own scroll bar
  useEffect(() => { const mq = matchMedia("(min-width:1024px)"), f = () => setDesk(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);
  // the connecting line: runs from the 1st node to the last, and lights up to the node you are on
  const [rail, setRail] = useState({ start: 0, end: 0, fill: 0 });
  useEffect(() => {
    const ol = olRef.current; if (!ol || !n) return;
    const center = (i: number) => (refs.current[i]?.offsetTop ?? 0) + 38;   // 38px = middle of the numbered circle
    const measure = () => setRail({ start: center(0), end: center(n - 1), fill: center(Math.min(active, n - 1)) });
    measure();
    const ro = new ResizeObserver(measure); ro.observe(ol);
    return () => ro.disconnect();
  }, [active, pinned, n, desk]);
  const positions = useMemo(() => experiences.reduce((s, e) => s + e.positions.length, 0), [experiences]);

  // the card crossing the middle of the screen is "where you are"
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) setActive(Number((en.target as HTMLElement).dataset.i)); }), { root: desk ? scrollRef.current : null, rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [n, desk]);

  const focusCard = (i: number) => {
    const el = refs.current[i], box = scrollRef.current;
    if (!el || !box || innerWidth < 1024) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - (box.clientHeight / 2 - el.offsetHeight / 2);
    box.scrollTo({ top, behavior: "smooth" });
  };
  const select = (i: number) => { setActive(i); setPinned((p) => (p === i ? null : i)); focusCard(i); };
  const jump = (i: number) => { setActive(i); focusCard(i); if (innerWidth < 1024) refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" }); };

  return (
    <section id="experiences" className="relative mx-auto flex min-h-[100svh] w-full max-w-[1700px] flex-col justify-center px-4 py-24 sm:px-8 sm:py-28 lg:px-12 2xl:px-16">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* LEFT: header · position indicator · detail panel */}
        <div className="lg:sticky lg:top-24 lg:flex lg:h-[calc(100svh-7rem)] lg:flex-col lg:self-start">
          <div className="shrink-0">
          <span className="inline-block rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-xs tracking-widest text-stone-300">{label}</span>
          <h2 className="mt-4 text-5xl font-bold tracking-tight text-white md:text-6xl">Experience</h2>
          <p className="mt-4 max-w-sm leading-relaxed text-stone-400">{blurb}</p>
          <div className="mt-6 flex gap-10">
            <div><p className="text-4xl font-semibold text-white">{n}</p><p className="mt-1 text-sm text-stone-400">Affiliations</p></div>
            <div><p className="text-4xl font-semibold text-white">{positions}</p><p className="mt-1 text-sm text-stone-400">Positions</p></div>
          </div>

          {n > 0 && (
            <div className="mt-7 max-w-md">
              <div className="flex items-end justify-between font-mono text-[11px] uppercase tracking-widest text-stone-500">
                <span>You are here</span>
                <span className="text-sm text-white"><motion.b key={active} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block font-semibold text-ember">{pad(active + 1)}</motion.b><span className="text-stone-500"> / {pad(n)}</span></span>
              </div>
              <div className="mt-2 flex gap-1" role="tablist" aria-label="Experience position">
                {experiences.map((e, k) => (
                  <button key={e.slug} role="tab" aria-selected={k === active} aria-label={`${pad(k + 1)} ${e.organization}`} title={e.organization} onClick={() => jump(k)}
                    className={`h-2 flex-1 rounded-full transition-all duration-300 ${k < active ? "bg-ember/50" : k === active ? "bg-ember shadow-glow" : "bg-white/10 hover:bg-white/25"}`} />
                ))}
              </div>
            </div>
          )}

          </div>

          {n > 0 && (
            <div className="glass mt-6 hidden min-h-[16rem] flex-1 flex-col overflow-hidden rounded-2xl border-ember/20 lg:flex">
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-2.5 font-mono text-[10px] uppercase tracking-widest text-stone-500">
                <span>Detail</span><span>{pad(active + 1)}</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={experiences[active].slug} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:rgba(52,211,153,.45)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-ember/40 hover:[&::-webkit-scrollbar-thumb]:bg-ember/70" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Detail e={experiences[active]} />
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* RIGHT: dated timeline */}
        {n === 0 ? <p className="font-mono text-stone-500">Experience will appear here soon.</p> : (
          <div ref={scrollRef} aria-label="Experience timeline" className="lg:h-[calc(100svh-7rem)] lg:self-start lg:overflow-y-auto lg:px-3 lg:pb-[40vh] lg:pt-2 lg:[mask-image:linear-gradient(to_bottom,transparent,black_18px,black_94%,transparent)] lg:[-webkit-mask-image:linear-gradient(to_bottom,transparent,black_18px,black_94%,transparent)] [scrollbar-width:thin] [scrollbar-color:rgba(52,211,153,.45)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-ember/40 hover:[&::-webkit-scrollbar-thumb]:bg-ember/70">
          <ol ref={olRef} className="relative flex flex-col gap-5">
            <span aria-hidden className="absolute left-[18px] w-px bg-white/20" style={{ top: rail.start, height: Math.max(0, rail.end - rail.start) }} />
            <motion.span aria-hidden className="absolute left-[18px] w-px bg-gradient-to-b from-ember to-rouge shadow-glow" initial={false} animate={{ top: rail.start, height: Math.max(0, rail.fill - rail.start) }} transition={{ type: "spring", stiffness: 120, damping: 24 }} />
            {experiences.map((e, i) => {
              const lit = i <= active, here = i === active, y = yearOf(e), showYear = i === 0 || y !== yearOf(experiences[i - 1]);
              return (
                <Fragment key={e.slug}>
                  {showYear && (
                    <li aria-hidden className="relative pl-14 pt-1 font-mono text-[11px] tracking-[0.25em] text-stone-500">
                      <span className="absolute left-[14px] top-[0.55rem] h-[9px] w-[9px] rotate-45 border border-white/25 bg-void" />{y}
                    </li>
                  )}
                  <motion.li ref={(el) => { refs.current[i] = el; }} data-i={i} initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.55 }} className="relative pl-14">
                    <span className={`absolute left-0 top-5 z-10 grid h-9 w-9 place-items-center rounded-full border font-mono text-[11px] transition-all duration-500 ${here ? "scale-110 border-ember bg-ember/25 text-white shadow-glow" : lit ? "border-ember/60 bg-[#0b0c10] text-stone-200" : "border-white/10 bg-void text-stone-600"}`}>
                      {here && <i aria-hidden className="absolute inset-0 animate-ping rounded-full border border-ember/60" />}{pad(i + 1)}
                    </span>
                    <div role="button" tabIndex={0} aria-expanded={pinned === i} onClick={() => select(i)}
                      onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(i); } }}
                      className={`cursor-pointer rounded-2xl border transition-all duration-500 hover:border-ember/50 ${here ? "border-ember/40 bg-gradient-to-br from-[#0b0c10]/80 to-[#000000]/90 opacity-100 shadow-[0_0_40px_-12px_rgba(52,211,153,.6)]" : lit ? "border-white/15 bg-white/[0.04] opacity-90" : "border-transparent opacity-45 hover:opacity-80"}`}>
                      <div className="px-5 py-4">
                        <h3 className="text-lg font-semibold text-white">{e.organization}</h3>
                        <ul className="mt-2">
                          {e.positions.map((p, k) => (
                            <li key={p.title + k} className="flex items-start justify-between gap-4 border-t border-white/5 py-2.5 first:border-0">
                              <span className="flex items-start gap-2 text-stone-200"><span className={`mt-0.5 text-xs ${p.current ? "text-ember" : "invisible"}`}>✦</span><span>{p.title}</span></span>
                              <span className="shrink-0 pt-0.5 font-mono text-xs text-stone-500">{p.label}</span>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-1 font-mono text-[11px] text-stone-600 lg:hidden">{pinned === i ? "Tap to hide details" : "Tap for details"}</p>
                      </div>
                      <AnimatePresence initial={false}>
                        {pinned === i && (
                          <motion.div key="d" className="overflow-hidden border-t border-white/10 lg:hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} onClick={(ev) => ev.stopPropagation()}>
                            <Detail e={e} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.li>
                </Fragment>
              );
            })}
          </ol>
          </div>
        )}
      </div>
    </section>
  );
}