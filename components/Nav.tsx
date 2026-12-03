"use client";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isMuted, setMuted, sfx } from "@/lib/sound";
import KMark from "@/components/KMark";

const LINKS = [["about", "About"], ["experiences", "Experience"], ["projects", "Projects"], ["stack", "Skills"], ["achievements", "Achievements"], ["gallery", "Gallery"], ["contact", "Contact"]] as const;
const ic = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/* Jump to a section. Re-measures the target every frame, so it still lands on it when content above
   (lazy images, reveal animations, the projects row) changes height while we scroll. Any user input cancels it. */
let stopJump = () => {};
export function jumpTo(id: string, reduce: boolean) {
  const el = document.getElementById(id); if (!el) return;
  stopJump();
  const top = () => el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  const max = () => document.documentElement.scrollHeight - innerHeight;
  const goal = () => Math.max(0, Math.min(max(), top()));
  history.replaceState(null, "", `#${id}`);
  if (reduce) { scrollTo({ top: goal(), behavior: "instant" as ScrollBehavior }); return; }
  let raf = 0, still = 0;
  const cancel = () => { cancelAnimationFrame(raf); ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => removeEventListener(t, cancel)); };
  stopJump = cancel;
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, cancel, { passive: true }));
  const t0 = performance.now();
  const tick = () => {
    const g = goal(), d = g - scrollY;
    if (Math.abs(d) < 1.5) { still++; scrollTo({ top: g, behavior: "instant" as ScrollBehavior }); if (still > 8 || performance.now() - t0 > 4000) return cancel(); }
    else { still = 0; scrollTo({ top: scrollY + (Math.abs(d) < 40 ? d : d * 0.14), behavior: "instant" as ScrollBehavior }); }
    if (performance.now() - t0 > 4000) return cancel();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

/** the name of the section you are in, rolling up when it changes. (Defined out here, not inside Nav, so it is not rebuilt on every render and the roll can play.) */
function Label({ cur, width }: { cur: string; width: string }) {
  return (
    <span className={`relative block h-5 overflow-hidden text-left font-mono text-xs ${width}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={cur} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 whitespace-nowrap text-white">{cur}</motion.span>
      </AnimatePresence>
    </span>
  );
}

const capsule = (compact: boolean) =>
  `transition-[background-color,box-shadow,border-color] duration-500 ${compact
    ? "border-ember/30 bg-void/85 shadow-[inset_0_1px_0_rgba(255,255,255,.1),0_10px_40px_-10px_rgba(16,185,129,.7)]"
    : "border-white/10 bg-void/55 shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_8px_30px_-14px_rgba(16,185,129,.45)]"}`;

export default function Nav() {
  const [links, setLinks] = useState<(typeof LINKS)[number][]>([...LINKS]), [muted, setM] = useState(false), [active, setActive] = useState(""), [theme, setTheme] = useState<"dark" | "light">("dark");
  const [compact, setCompact] = useState(false), [hover, setHover] = useState(false), [menu, setMenu] = useState(false), [time, setTime] = useState(""), [beam, setBeam] = useState(0);
  const [hov, setHov] = useState<string | null>(null), [phone, setPhone] = useState<boolean | null>(null);   // null until we know, so the first render matches the server
  const reduce = useReducedMotion(), ref = useRef<HTMLElement>(null), last = useRef(0);
  const { scrollYProgress } = useScroll(), prog = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const expanded = !compact || hover || menu || !!reduce;

  const toggleTheme = useCallback(() => {
    const n = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = n;   // apply first, so a sound error can never block it
    setTheme(n);
    try { sfx.theme(n === "light"); } catch {}
  }, []);
  const toggleSound = useCallback(() => { const n = !isMuted(); setMuted(n); setM(n); if (!n) try { sfx.done(); } catch {} }, []);
  const openMenu = useCallback(() => { setMenu(true); try { sfx.open(); } catch {} }, []);
  const closeMenu = useCallback(() => { setMenu(false); try { sfx.close(); } catch {} }, []);

  useEffect(() => { setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark"); }, []);
  useEffect(() => {
    const mq = matchMedia("(max-width: 1023px)"), f = () => setPhone(mq.matches);
    f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f);
  }, []);
  useEffect(() => {   // commands coming from the command palette
    addEventListener("portfolio:theme", toggleTheme); addEventListener("portfolio:sound", toggleSound);
    return () => { removeEventListener("portfolio:theme", toggleTheme); removeEventListener("portfolio:sound", toggleSound); };
  }, [toggleTheme, toggleSound]);
  useEffect(() => { setM(isMuted()); setLinks(LINKS.filter(([id]) => document.getElementById(id))); }, []);
  useEffect(() => {
    const tick = () => setTime(new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Manila" }).format(new Date()));
    tick(); const id = setInterval(tick, 20000); return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-40% 0px -55% 0px" });
    LINKS.forEach(([id]) => { const el = document.getElementById(id); el && io.observe(el); });
    const f = () => {
      const y = scrollY, d = y - last.current;
      if (Math.abs(d) > 4) { last.current = y; setCompact(y > 140 && d > 0); }   // scroll down = shrink, scroll up = grow back
      if (y <= 140) setCompact(false);
      if (y < 200) setActive(""); else if (innerHeight + y >= document.body.scrollHeight - 4) setActive("contact");
    };
    f(); addEventListener("scroll", f, { passive: true });
    return () => { io.disconnect(); removeEventListener("scroll", f); };
  }, []);
  useEffect(() => { if (active && !reduce) setBeam((b) => b + 1); }, [active, reduce]);   // light sweep every time the section changes
  useEffect(() => {   // the phone menu: Escape closes it, scrolling away closes it, and it closes on its own if the screen grows to desktop size
    if (!menu) return;
    const y0 = scrollY, mq = matchMedia("(min-width: 1024px)");
    const onScroll = () => { if (Math.abs(scrollY - y0) > 80) setMenu(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeMenu(); };
    const onMq = () => { if (mq.matches) setMenu(false); };
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("keydown", onKey); mq.addEventListener("change", onMq);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("keydown", onKey); mq.removeEventListener("change", onMq); };
  }, [menu, closeMenu]);

  const idx = links.findIndex(([id]) => id === active), cur = idx < 0 ? "Home" : links[idx][1];

  /* On PHONES the header is rendered straight into <body>: position: fixed stops working the moment any parent has a transform, filter or overflow
     (the page's entrance animations do exactly that), which is why the bar could scroll away. On desktop it is mounted exactly where it always was. */
  const bar = (
    <header className={`pointer-events-none fixed inset-x-0 top-0 flex justify-center px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4 ${phone ? "z-[60]" : "z-40"}`}>
      {/* tap anywhere outside the open phone menu to close it */}
      <AnimatePresence>
        {menu && <motion.button type="button" aria-label="Close navigation" tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={closeMenu}
          className="pointer-events-auto fixed inset-0 -z-10 cursor-default bg-black/45 backdrop-blur-[2px] lg:hidden" />}
      </AnimatePresence>

      <motion.nav ref={ref} aria-label="Main" initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.1 }}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setHover(false); }}
        onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); ref.current?.style.setProperty("--mx", `${e.clientX - r.left}px`); ref.current?.style.setProperty("--my", `${e.clientY - r.top}px`); }}
        className="group pointer-events-auto relative flex max-w-full items-center gap-2">
        <div className={`relative rounded-full border backdrop-blur-xl ${capsule(compact && !hover)}`}>
          {/* effects layer: cursor spotlight, section-change sweep, scroll progress line */}
          <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
            <span className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(130px circle at var(--mx,50%) var(--my,50%), rgba(52,211,153,.22), transparent 70%)" }} />
            {beam > 0 && <motion.span key={beam} initial={{ x: "-130%", opacity: 0.9 }} animate={{ x: "420%", opacity: 0 }} transition={{ duration: 1, ease: "easeOut" }} className="absolute inset-y-0 left-0 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-ember/40 to-transparent" />}
            <motion.span style={{ scaleX: prog }} className="absolute inset-x-5 bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-rouge via-ember to-gold shadow-glow" />
          </span>

          <div className="relative flex h-14 items-center gap-1 px-2">
            <button aria-label="Back to top" onClick={() => { try { sfx.nav(); } catch {} setMenu(false); scrollTo({ top: 0, behavior: "smooth" }); }} className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition active:scale-90">
              <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="22" cy="22" r="20" fill="none" stroke="rgba(52,211,153,.25)" strokeWidth="2" />
                <motion.circle cx="22" cy="22" r="20" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" style={{ pathLength: prog }} />
              </svg>
              {/* the badge: the framed K logo on a small dark circle, like the intro's */}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#050807] shadow-glow"><KMark className="h-5 w-5" /></span>
            </button>

            {/* desktop links: fold away when you scroll down, unfold on hover / scroll up */}
            <motion.ul onMouseLeave={() => setHov(null)} initial={false} animate={{ width: expanded ? "auto" : 0, opacity: expanded ? 1 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 26 }} className="hidden items-center gap-0.5 overflow-hidden lg:flex">
              {links.map(([id, label], i) => (
                <motion.li key={id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.05 }}>
                  <a href={`#${id}`} aria-current={active === id ? "true" : undefined} onClick={(e) => { e.preventDefault(); try { sfx.nav(); } catch {} jumpTo(id, !!reduce); }} onMouseEnter={() => setHov(id)}
                    className={`group/l relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-sm transition-colors ${active === id ? "text-white" : "text-stone-400 hover:text-white"}`}>
                    {hov === id && active !== id && <motion.span layoutId="nav-hover" className="absolute inset-0 rounded-full bg-white/[0.07]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    {active === id && <motion.span layoutId="nav-lens" className="absolute inset-0 rounded-full bg-gradient-to-b from-ember/30 to-rouge/15 ring-1 ring-ember/40 shadow-glow" transition={{ type: "spring", stiffness: 380, damping: 30 }}><span className="absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-transparent via-gold to-transparent" /></motion.span>}
                    <span className="relative block overflow-hidden">
                      <span className="block transition-transform duration-300 ease-out group-hover/l:-translate-y-full">{label}</span>
                      <span aria-hidden className="absolute inset-0 block translate-y-full text-gold transition-transform duration-300 ease-out group-hover/l:translate-y-0">{label}</span>
                    </span>
                  </a>
                </motion.li>
              ))}
            </motion.ul>

            {/* phone: the section you are in is a button. Tap it to open the full navigation. */}
            <button type="button" aria-expanded={menu} aria-controls="phone-nav" aria-label={menu ? "Close navigation" : "Open navigation"} onClick={menu ? closeMenu : openMenu}
              className="flex h-11 items-center gap-2 rounded-full pl-2 pr-3 transition active:scale-95 lg:hidden">
              <Label cur={cur} width="w-[6.5rem]" />
              <motion.svg viewBox="0 0 24 24" {...ic} animate={{ rotate: menu ? 180 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden><path d="M6 9l6 6 6-6" /></motion.svg>
            </button>
            {/* desktop, after you scroll down: the same label while the links are folded away */}
            <motion.div initial={false} animate={{ width: expanded ? 0 : "auto", opacity: expanded ? 0 : 1 }} transition={{ type: "spring", stiffness: 220, damping: 26 }} className="hidden overflow-hidden whitespace-nowrap px-2 lg:block"><Label cur={cur} width="w-28" /></motion.div>
          </div>
        </div>

        {/* utilities live in their own capsule */}
        <div className={`relative flex h-14 shrink-0 items-center rounded-full border px-2.5 backdrop-blur-xl ${capsule(compact && !hover)}`}>
          <div className="flex items-center gap-2">
            {time && <motion.span initial={false} animate={{ width: expanded ? "auto" : 0, opacity: expanded ? 1 : 0 }} className="hidden overflow-hidden whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-0 py-2 font-mono text-xs font-semibold tracking-wide text-white xl:block"><span className="px-3">GMT+8 {time}</span></motion.span>}
            <button aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"} onClick={toggleTheme}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-stone-300 transition hover:border-ember/50 hover:text-ember active:scale-90">
              <AnimatePresence mode="wait" initial={false}><motion.span key={theme} initial={{ rotate: -90, scale: 0.4, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0.4, opacity: 0 }} transition={{ duration: 0.2 }} className="grid place-items-center"><svg viewBox="0 0 24 24" {...ic} className="h-4 w-4">{theme === "light" ? <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /> : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}</svg></motion.span></AnimatePresence>
            </button>
            <button aria-label={muted ? "Unmute sounds" : "Mute sounds"} aria-pressed={!muted} onClick={toggleSound}
              className={`grid h-9 w-9 place-items-center rounded-full border transition active:scale-90 ${muted ? "border-white/10 text-stone-500" : "border-ember/50 bg-ember/10 text-ember shadow-glow"}`}>
              <svg viewBox="0 0 24 24" {...ic} className="h-4 w-4"><path d="M11 5L6 9H3v6h3l5 4V5z" />{muted ? <path d="M22 9l-6 6M16 9l6 6" /> : <><motion.path d="M15.5 8.5a5 5 0 0 1 0 7" animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.4, repeat: Infinity }} /><motion.path d="M18.5 5.5a9 9 0 0 1 0 13" animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.4, repeat: Infinity, delay: 0.35 }} /></>}</svg>
            </button>
          </div>
        </div>

        {/* the full navigation on phones */}
        <AnimatePresence>
          {menu && (
            <motion.div id="phone-nav" initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} style={{ transformOrigin: "top" }}
              className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-3xl border border-white/10 bg-void/90 shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)] backdrop-blur-xl lg:hidden">
              <ul className="max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain p-2">
                {links.map(([id, label], i) => (
                  <motion.li key={id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 + i * 0.035 }}>
                    <a href={`#${id}`} aria-current={active === id ? "true" : undefined} onClick={(e) => { e.preventDefault(); try { sfx.nav(); } catch {} setMenu(false); jumpTo(id, !!reduce); }}
                      className={`flex min-h-12 items-center gap-4 rounded-2xl px-4 text-[15px] transition active:scale-[0.98] ${active === id ? "bg-gradient-to-r from-ember/20 to-rouge/15 text-white ring-1 ring-ember/30" : "text-stone-300 active:bg-white/[0.06]"}`}>
                      <span className={`font-mono text-[11px] tabular-nums ${active === id ? "text-ember" : "text-stone-600"}`}>{String(i + 1).padStart(2, "0")}</span>
                      {label}
                      {active === id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-ember shadow-glow" />}
                    </a>
                  </motion.li>
                ))}
              </ul>
              {time && <div className="flex items-center justify-between border-t border-white/10 px-6 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500"><span>Local time</span><span className="text-stone-300">GMT+8 {time}</span></div>}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
  return phone ? createPortal(bar, document.body) : bar;
}