"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isMuted, sfx } from "@/lib/sound";
import { jumpTo } from "./Nav";
import { EMAIL } from "./ContactSection";

/* ───────── data coming from the server (app/page.tsx) ───────── */
export type PaletteData = {
  projects: { slug: string; title: string; description: string; tags: string[] }[];
  experiences: { title: string; sub: string }[];
  tech: { name: string; group: string }[];
  achievements: { title: string; sub: string }[];
};

type Group = "Recent" | "Actions" | "Sections" | "Projects" | "Experience" | "Skills" | "Achievements";
type Item = { id: string; group: Group; title: string; sub?: string; glyph: string; keywords: string; run: () => void };

const SECTIONS: [string, string][] = [["about", "About"], ["experiences", "Experience"], ["projects", "Projects"], ["stack", "Skills"], ["achievements", "Achievements"], ["gallery", "Gallery"], ["contact", "Contact"]];
const ORDER: Group[] = ["Recent", "Actions", "Sections", "Projects", "Experience", "Skills", "Achievements"];
const RECENT_KEY = "palette-recent";

/* ───────── tiny fuzzy search ───────── */
const subseq = (t: string, w: string) => { let i = 0; for (const c of t) if (c === w[i] && ++i === w.length) return true; return false; };
function score(q: string, it: Item): number {
  const t = it.title.toLowerCase();
  let total = 0;
  for (const w of q.split(/\s+/).filter(Boolean)) {
    let s = 0;
    if (t === w) s = 100;
    else if (t.startsWith(w)) s = 80;
    else if (t.split(/[^a-z0-9]+/).some((x) => x.startsWith(w))) s = 65;
    else if (t.includes(w)) s = 50;
    else if (it.keywords.includes(w)) s = 30;
    else if (w.length > 2 && subseq(t, w)) s = 12;
    else return 0;
    total += s;
  }
  return total;
}
function Hl({ text, q }: { text: string; q: string }) {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length).find((x) => text.toLowerCase().includes(x));
  if (!w) return <>{text}</>;
  const i = text.toLowerCase().indexOf(w);
  return <>{text.slice(0, i)}<mark className="rounded-sm bg-ember/25 text-inherit">{text.slice(i, i + w.length)}</mark>{text.slice(i + w.length)}</>;
}

const readRecent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(v) ? v.slice(0, 5) : []; } catch { return []; } };
const writeRecent = (id: string) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 5))); } catch {} };

export default function CommandPalette({ data }: { data: PaletteData }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [cur, setCur] = useState(0);
  const [theme, setTheme] = useState<"dark" | "light">("dark"), [muted, setMuted] = useState(false), [mac, setMac] = useState(false);
  const [recent, setRecent] = useState<string[]>([]), [toast, setToast] = useState("");
  const input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null), back = useRef<HTMLElement | null>(null), toastT = useRef<ReturnType<typeof setTimeout>>();

  const show = (m: string) => { setToast(m); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(""), 1800); };
  const openIt = useCallback(() => {
    back.current = document.activeElement as HTMLElement | null;
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    setMuted(isMuted()); setRecent(readRecent()); setQ(""); setCur(0); setOpen(true); sfx.open();
  }, []);
  const closeIt = useCallback(() => { setOpen(false); sfx.close(); back.current?.focus?.(); }, []);

  useEffect(() => { setMac(/mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)); }, []);

  /* global shortcuts: Ctrl/Cmd+K, "/" (when not typing), and the nav button */
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open ? closeIt() : openIt(); }
      else if (e.key === "/" && !open && !typing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openIt(); }
    };
    const onEvt = () => openIt();
    addEventListener("keydown", onKey); addEventListener("portfolio:palette", onEvt);
    return () => { removeEventListener("keydown", onKey); removeEventListener("portfolio:palette", onEvt); };
  }, [open, openIt, closeIt]);

  /* everything that can be run */
  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    SECTIONS.forEach(([id, label]) => out.push({ id: `s:${id}`, group: "Sections", title: label, sub: "Jump to section", glyph: "#", keywords: `go to section ${id}`, run: () => jumpTo(id, reduce) }));
    data.projects.forEach((p) => out.push({
      id: `p:${p.slug}`, group: "Projects", title: p.title, sub: p.description, glyph: "◆", keywords: `${p.description} ${p.tags.join(" ")}`.toLowerCase(),
      run: () => window.dispatchEvent(new CustomEvent("portfolio:open-project", { detail: p.slug })),
    }));
    data.experiences.forEach((x, i) => out.push({ id: `e:${i}`, group: "Experience", title: x.title, sub: x.sub, glyph: "▤", keywords: x.sub.toLowerCase(), run: () => jumpTo("experiences", reduce) }));
    data.tech.forEach((t) => out.push({ id: `t:${t.name}`, group: "Skills", title: t.name, sub: t.group, glyph: "⚙", keywords: t.group.toLowerCase(), run: () => jumpTo("stack", reduce) }));
    data.achievements.forEach((a, i) => out.push({ id: `a:${i}`, group: "Achievements", title: a.title, sub: a.sub, glyph: "★", keywords: a.sub.toLowerCase(), run: () => jumpTo("achievements", reduce) }));
    out.push(
      { id: "x:theme", group: "Actions", title: theme === "light" ? "Switch to dark mode" : "Switch to light mode", glyph: "◐", keywords: "theme appearance color light dark", run: () => window.dispatchEvent(new Event("portfolio:theme")) },
      { id: "x:sound", group: "Actions", title: muted ? "Unmute sounds" : "Mute sounds", glyph: "♪", keywords: "audio sfx volume sound", run: () => window.dispatchEvent(new Event("portfolio:sound")) },
      { id: "x:copy", group: "Actions", title: "Copy email address", sub: EMAIL, glyph: "⧉", keywords: "contact mail clipboard", run: () => { navigator.clipboard?.writeText(EMAIL).then(() => { sfx.done(); show("Email copied"); }, () => show("Could not copy")); } },
      { id: "x:mail", group: "Actions", title: "Send an email", sub: EMAIL, glyph: "✉", keywords: "contact mailto hire message", run: () => { location.href = `mailto:${EMAIL}`; } },
      { id: "x:top", group: "Actions", title: "Back to top", glyph: "↑", keywords: "home start", run: () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }) },
    );
    // only offer sections that actually exist on the page (the palette is closed during server render, so `document` is only touched in the browser)
    return open ? out.filter((it) => !it.id.startsWith("s:") || document.getElementById(it.id.slice(2))) : out;
  }, [data, theme, muted, open]);   // eslint-disable-line react-hooks/exhaustive-deps

  /* what is shown */
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) {
      const rec = recent.map((id) => items.find((i) => i.id === id)).filter(Boolean).map((i) => ({ ...i!, group: "Recent" as Group }));
      const seen = new Set(rec.map((r) => r.id));
      const pick = (g: Group, n: number) => items.filter((i) => i.group === g && !seen.has(i.id)).slice(0, n);
      return [...rec, ...pick("Actions", 4), ...pick("Sections", 8), ...pick("Projects", 6)];
    }
    return items.map((it) => ({ it, s: score(t, it) })).filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || ORDER.indexOf(a.it.group) - ORDER.indexOf(b.it.group)).slice(0, 30).map((x) => x.it);
  }, [q, items, recent]);

  /* group headings, keeping result order */
  const rows = useMemo(() => results.map((r, i) => ({ r, i, head: i === 0 || results[i - 1].group !== r.group ? r.group : null })), [results]);

  useEffect(() => { setCur(0); }, [q]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${cur}"]`)?.scrollIntoView({ block: "nearest" }); }, [cur]);

  const run = (it: Item | undefined) => {
    if (!it) return;
    const id = it.id; if (!id.startsWith("x:") || id === "x:copy") writeRecent(id);
    setOpen(false); back.current = null;
    // commands that make their own sound (project, theme, sound, copy) stay quiet here; going somewhere gets the travel sound
    if (!(id.startsWith("p:") || ["x:theme", "x:sound", "x:copy", "x:mail"].includes(id))) sfx.nav();
    setTimeout(it.run, 140);   // let the overlay unlock scrolling first
  };

  /* keyboard while open (capture, so Esc doesn't also close an open project underneath) */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const n = results.length;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeIt(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setCur((c) => (n ? (c + 1) % n : 0)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setCur((c) => (n ? (c - 1 + n) % n : 0)); }
      else if (e.key === "Enter") { e.preventDefault(); run(results[cur]); }
      else if (e.key === "Tab") { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", onKey, true);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey, true); document.body.style.overflow = ""; };
  }, [open, results, cur]);   // eslint-disable-line react-hooks/exhaustive-deps

  const kbd = "rounded border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-stone-400";
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[65] flex items-start justify-center bg-black/60 px-3 pt-[12svh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onMouseDown={closeIt}>
            <motion.div role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: -16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="glass w-full max-w-xl overflow-hidden rounded-2xl border-ember/30 shadow-glow">
              <div className="flex items-center gap-3 border-b border-white/10 px-4">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4 shrink-0 text-ember" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
                <input ref={input} autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects, skills, sections… or run a command"
                  role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={results[cur] ? `pal-${cur}` : undefined} aria-autocomplete="list" autoComplete="off" spellCheck={false}
                  className="h-14 w-full bg-transparent text-sm text-white outline-none placeholder:text-stone-500" />
                <button onClick={closeIt} className={kbd} aria-label="Close">esc</button>
              </div>

              <ul ref={list} id="palette-list" role="listbox" className="max-h-[min(55svh,420px)] overflow-y-auto p-2">
                {results.length === 0 && <li className="px-4 py-10 text-center font-mono text-xs text-stone-500">No match for “{q}”. Try a skill, a project name or “contact”.</li>}
                {rows.map(({ r, i, head }) => (
                  <li key={r.id + r.group} role="presentation">
                    {head && <p className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-widest text-stone-500">{head}</p>}
                    <div id={`pal-${i}`} data-i={i} role="option" aria-selected={i === cur} onMouseMove={() => i !== cur && setCur(i)} onClick={() => run(r)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${i === cur ? "border-ember/40 bg-white/[0.06]" : "border-transparent"}`}>
                      <span aria-hidden className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-mono text-sm ${i === cur ? "border-ember/50 text-ember" : "border-white/10 text-stone-400"}`}>{r.glyph}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-white"><Hl text={r.title} q={q} /></span>
                        {r.sub && <span className="block truncate text-xs text-stone-500">{r.sub}</span>}
                      </span>
                      {q.trim() && <span className="shrink-0 font-mono text-[10px] text-stone-500">{r.group}</span>}
                      {i === cur && <span aria-hidden className="shrink-0 font-mono text-xs text-ember">↵</span>}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="hidden items-center gap-4 border-t border-white/10 px-4 py-2.5 font-mono text-[10px] text-stone-500 sm:flex">
                <span className="flex items-center gap-1.5"><kbd className={kbd}>↑</kbd><kbd className={kbd}>↓</kbd> navigate</span>
                <span className="flex items-center gap-1.5"><kbd className={kbd}>↵</kbd> select</span>
                <span className="ml-auto flex items-center gap-1.5"><kbd className={kbd}>{mac ? "⌘" : "Ctrl"}</kbd><kbd className={kbd}>K</kbd> toggle</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[66] flex justify-center">
        <AnimatePresence>
          {toast && <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="glass rounded-full border-ember/40 px-4 py-2 font-mono text-xs text-white shadow-glow">{toast}</motion.p>}
        </AnimatePresence>
      </div>
    </>
  );
}