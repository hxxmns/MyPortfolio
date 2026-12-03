"use client";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Section, { fadeUp } from "./Section";
import { sfx } from "@/lib/sound";

export const EMAIL = "torreskirby5@gmail.com";
const KEY = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
const TOPICS = ["Internship", "Collaboration", "Project", "Question", "Just saying hi"];
const MAX = 2000;
const STARTERS: Record<string, string> = {
  Internship: "Hi Kirby, I'd like to talk to you about an internship opportunity.",
  Collaboration: "Hi Kirby, I'd love to collaborate with you on something.",
  Project: "Hi Kirby, I have a project and I think you could help me with it.",
  Question: "Hi Kirby, I have a quick question about your work.",
  "Just saying hi": "Hi Kirby, just dropping by to say hi. Nice portfolio!",
};
const TYPOS: Record<string, string> = { "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmail.con": "gmail.com", "gmal.com": "gmail.com", "yahooo.com": "yahoo.com", "yaho.com": "yahoo.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com" };
const PCT: Record<string, number> = { name: 10, topic: 32, email: 54, message: 76, review: 92, sending: 96, sent: 100, error: 92 };
const ic = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, className: "h-4 w-4" };
const big = "h-5 w-5";

// Edit links here. Add or remove entries and the list updates automatically.
const CHANNELS = [
  { name: "LinkedIn", handle: "kirby-torres", href: "https://www.linkedin.com/in/kirby-torres-323584393", icon: <svg viewBox="0 0 24 24" fill="currentColor" className={big}><path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" /></svg> },
  { name: "GitHub", handle: "@hxxmns", href: "https://github.com/hxxmns", icon: <svg viewBox="0 0 24 24" fill="currentColor" className={big}><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg> },
  { name: "Instagram", handle: "@asap_kirbits", href: "https://www.instagram.com/asap_kirbits/", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={big}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg> },
  { name: "Facebook", handle: "kirbits", href: "https://www.facebook.com/kirbits", icon: <svg viewBox="0 0 24 24" fill="currentColor" className={big}><path d="M14 8h3V4h-3c-2.2 0-4 1.8-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.3.2-.5.5-.5z" /></svg> },
];

/* ───────── chat pieces ───────── */
type Step = "name" | "topic" | "email" | "message" | "review" | "sending" | "sent" | "error";
type Msg = { id: number; from: "bot" | "me"; text?: string; summary?: boolean; meta?: string };
type Data = { name: string; topic: string; email: string; message: string };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const Avatar = ({ s = 8 }: { s?: 6 | 8 | 10 }) => (
  <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-ember to-rouge font-mono font-bold text-black shadow-glow ${s === 10 ? "h-10 w-10 text-xs" : s === 8 ? "h-8 w-8 text-[11px]" : "h-6 w-6 text-[9px]"}`}>KT</span>
);
const Dots = () => (
  <span role="status" aria-label="Kirby is typing" className="flex items-center gap-1 px-1 py-2">
    {[0, 1, 2].map((i) => <motion.i key={i} className="block h-1.5 w-1.5 rounded-full bg-ember" animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}
  </span>
);
const bubbleIn = { initial: { opacity: 0, y: 14, scale: 0.95 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: "spring" as const, stiffness: 380, damping: 28 } };

function Bubble({ m, d }: { m: Msg; d: Data }) {
  const mine = m.from === "me";
  return (
    <motion.div {...bubbleIn} className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <Avatar s={6} />}
      {m.summary ? (
        <dl className="w-full max-w-[88%] space-y-2 rounded-2xl rounded-bl-md border border-ember/30 bg-ember/[0.06] p-4 text-sm">
          {([["Name", d.name], ["About", d.topic], ["Reply to", d.email], ["Message", d.message]] as const).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[4.5rem_1fr] gap-3"><dt className="font-mono text-[11px] uppercase tracking-widest text-stone-500">{k}</dt><dd className="line-clamp-3 whitespace-pre-line break-words text-stone-200">{v}</dd></div>
          ))}
        </dl>
      ) : (
        <div className={`flex max-w-[85%] flex-col ${mine ? "items-end" : "items-start"}`}>
          <p className={`whitespace-pre-line break-words px-4 py-2.5 text-sm leading-relaxed ${mine ? "rounded-2xl rounded-br-md bg-gradient-to-br from-ember to-rouge font-medium text-black shadow-glow" : "rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] text-stone-200"}`}>{m.text}</p>
          {m.meta && <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-1 pr-1 font-mono text-[10px] text-ember">{m.meta}</motion.span>}
        </div>
      )}
    </motion.div>
  );
}

export default function ContactSection() {
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState<Msg[]>([]), [step, setStep] = useState<Step>("name");
  const [busy, setBusy] = useState(false), [typing, setTyping] = useState(false), [draft, setDraft] = useState(""), [hint, setHint] = useState("");
  const [flight, setFlight] = useState(false), [burst, setBurst] = useState(0), [copied, setCopied] = useState(false), [hov, setHov] = useState<string | null>(null);
  const [suggest, setSuggest] = useState(""), reduce = useReducedMotion();
  const card = useRef<HTMLDivElement>(null), ignored = useRef("");
  const rx = useMotionValue(0), ry = useMotionValue(0), bx = useMotionValue(0), by = useMotionValue(0);
  const sp = { stiffness: 140, damping: 18 }, srx = useSpring(rx, sp), sry = useSpring(ry, sp), sbx = useSpring(bx, sp), sby = useSpring(by, sp);
  const data = useRef<Data>({ name: "", topic: "", email: "", message: "" });
  const ids = useRef(0), run = useRef(0), scroller = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement & HTMLTextAreaElement>(null), honey = useRef<HTMLInputElement>(null);

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }); }, [msgs, typing, step]);
  useEffect(() => { if (open && !busy && (step === "name" || step === "email" || step === "message")) field.current?.focus({ preventScroll: true }); }, [open, busy, step]);

  const push = (from: Msg["from"], text?: string, summary?: boolean) => { const id = ++ids.current; setMsgs((m) => [...m, { id, from, text, summary }]); return id; };
  const mine = (t: string) => { const id = push("me", t); setDraft(""); setHint(""); setSuggest(""); return id; };
  /** Kirby "types" each line, then the next input appears */
  const say = async (lines: string[], next: Step) => {
    const my = ++run.current; setBusy(true);
    for (const l of lines) {
      setTyping(true); await wait(l === "@summary" ? 500 : 480 + Math.min(l.length * 12, 600)); if (run.current !== my) return;
      setTyping(false); l === "@summary" ? push("bot", undefined, true) : push("bot", l); await wait(120); if (run.current !== my) return;
    }
    setStep(next); setBusy(false);
  };
  const greet = () => say(["Hey, I'm Kirby. Glad you stopped by.", "What should I call you?"], "name");
  const reset = () => { run.current++; data.current = { name: "", topic: "", email: "", message: "" }; setMsgs([]); setDraft(""); setHint(""); setTyping(false); setBusy(false); setStep("name"); };

  const openPanel = () => { sfx.open(); setOpen(true); if (!msgs.length && !busy) greet(); };
  const closePanel = () => { sfx.close(); setOpen(false); if (step === "sent") reset(); };
  const startOver = () => { reset(); greet(); };

  const submitText = () => {
    const v = draft.trim(), d = data.current;
    if (step === "name") { if (!v) return; d.name = v.slice(0, 80); mine(d.name); say([`Nice to meet you, ${d.name.split(" ")[0]}.`, "What brings you here?"], "topic"); }
    else if (step === "email") {
      if (!/^\S+@\S+\.\S+$/.test(v)) { setHint("That doesn't look like an email address."); return; }
      const [local, dom = ""] = v.split("@"), typo = TYPOS[dom.toLowerCase()];
      if (typo && ignored.current !== v) { ignored.current = v; setSuggest(`${local}@${typo}`); return; }   // ask once, then trust them
      d.email = v.slice(0, 120); mine(d.email); say(["Perfect. Tell me what you have in mind."], "message");
    } else if (step === "message") {
      if (v.length < 5) { setHint("Write a little more so I know how to help."); return; }
      d.message = v.slice(0, MAX); mine(d.message); say(["That's everything I need. Take a last look, then hit send.", "@summary"], "review");
    }
  };
  const pickTopic = (t: string) => { data.current.topic = t; mine(t); say(["Got it. Where can I reply to you?"], "email"); };

  async function send() {
    if (honey.current?.checked) return;
    const d = data.current;
    if (!KEY) { push("bot", "The message service isn't set up yet."); setStep("error"); return; }
    setStep("sending"); const sentId = mine("Send it."); setFlight(true); setTimeout(() => setFlight(false), 1100);
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: KEY, from_name: "Portfolio contact form", name: d.name, email: d.email, subject: `Portfolio: ${d.topic}`, message: d.message }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.message || "Could not send.");
      setBurst((b) => b + 1); setTimeout(() => setBurst(0), 1400); sfx.fanfare();
      setMsgs((m) => m.map((x) => (x.id === sentId ? { ...x, meta: "Delivered ✓✓" } : x)));
      await say([`Sent! I'll reply to ${d.email} within a day or two.`, "Thanks for reaching out."], "sent");
    } catch (x) { push("bot", `That didn't go through. ${x instanceof Error ? x.message : ""}`.trim()); setStep("error"); }
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); sfx.done(); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { location.href = `mailto:${EMAIL}`; }
  };

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = card.current; if (!el) return;
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!open && !reduce) { ry.set((x / r.width - 0.5) * 8); rx.set(-(y / r.height - 0.5) * 8); bx.set((x / r.width - 0.5) * 18); by.set((y / r.height - 0.5) * 14); }
  };
  const onLeave = () => { rx.set(0); ry.set(0); bx.set(0); by.set(0); };

  const saveVcf = () => {
    sfx.done();
    const v = ["BEGIN:VCARD", "VERSION:3.0", "FN:Kirby Torres", "N:Torres;Kirby;;;", `EMAIL;TYPE=INTERNET:${EMAIL}`, ...CHANNELS.map((c) => `URL:${c.href}`), "NOTE:Developer. Open to internships and part-time jobs.", "END:VCARD"].join("\r\n");
    const url = URL.createObjectURL(new Blob([v], { type: "text/vcard" })), a = document.createElement("a");
    a.href = url; a.download = "Kirby-Torres.vcf"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const btn = "rounded-full px-5 py-2.5 text-sm font-semibold transition active:scale-95";
  const textual = step === "name" || step === "email" || step === "message";

  return (
    <Section id="contact" title="Contact">
      {/* both columns stretch to the same height, so the two panels line up top and bottom */}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-stretch lg:gap-14">
        {/* ───────── left: headline + channels ───────── */}
        <motion.div variants={fadeUp} className="flex flex-col">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-ember/30 bg-ember/10 px-3 py-1 font-mono text-xs text-ember">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-ember" /></span>
            Open to internships and part-time jobs
          </p>
          <h3 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Let&apos;s build something{" "}
            <span className="relative inline-block text-ember">great.
              <motion.span aria-hidden initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: 0.5, duration: 0.8, ease: "easeOut" }} className="absolute -bottom-1 left-0 h-[3px] w-full origin-left rounded-full bg-gradient-to-r from-ember to-transparent" />
            </span>
          </h3>
          <p className="mt-5 max-w-md leading-relaxed text-stone-400">Have a project, a collaboration or a question in mind? Message me through the chat, or reach me on any of these channels.</p>

          <ul onMouseLeave={() => setHov(null)} className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {/* email row: opens your mail app, with a copy button */}
            {[{ name: "Email", handle: EMAIL, href: `mailto:${EMAIL}`, icon: <svg viewBox="0 0 24 24" {...ic} className={big}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>, mail: true }, ...CHANNELS.map((c) => ({ ...c, mail: false }))].map((c, i) => (
              <li key={c.name} className="relative">
                {hov === c.name && <motion.span layoutId="ch-pill" aria-hidden className="absolute inset-0 bg-ember/[0.08]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <a href={c.href} {...(c.mail ? {} : { target: "_blank", rel: "noopener noreferrer", "aria-label": `${c.name} (opens in new tab)` })} onMouseEnter={() => setHov(c.name)} onFocus={() => setHov(c.name)}
                  className={`group relative flex items-center gap-4 px-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ember ${c.mail ? "pr-24" : ""}`}>
                  <span className="w-6 font-mono text-xs text-stone-600">{String(i + 1).padStart(2, "0")}</span>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 text-stone-300 transition group-hover:border-ember/50 group-hover:text-ember">{c.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold text-white transition group-hover:translate-x-1">{c.name}</span>
                    <span className="block truncate font-mono text-xs text-stone-500">{c.handle}</span>
                  </span>
                  {!c.mail && <span aria-hidden className="text-xl text-stone-600 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ember">↗</span>}
                </a>
                {c.mail && <button onClick={copy} aria-label="Copy email address" className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 px-3.5 py-1.5 font-mono text-xs text-stone-200 transition hover:border-ember hover:text-white active:scale-95"><span aria-live="polite">{copied ? "Copied ✓" : "Copy"}</span></button>}
              </li>
            ))}
          </ul>
          {/* pinned to the bottom so it lines up with the bottom of the message card */}
          <div className="mt-auto pt-5">
            <button type="button" onClick={saveVcf} className="group flex w-fit items-center gap-3 rounded-full border border-white/15 py-2 pl-2 pr-5 text-sm text-stone-200 transition hover:border-ember hover:text-white active:scale-95">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-ember/15 text-ember transition group-hover:bg-ember group-hover:text-black"><svg viewBox="0 0 24 24" {...ic} className="h-4 w-4"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg></span>
              Save my contact card <span className="font-mono text-[11px] text-stone-500">.vcf</span>
            </button>
          </div>
        </motion.div>

        {/* ───────── right: tap to start a conversation (height follows the left column) ───────── */}
        <motion.div ref={card} variants={fadeUp} onMouseMove={onMove} onMouseLeave={onLeave} style={{ rotateX: srx, rotateY: sry, transformPerspective: 1100 }} className="glass relative min-h-[34rem] overflow-hidden rounded-3xl border-ember/20 shadow-[0_30px_80px_-40px_rgba(16,185,129,.6)] sm:min-h-[36rem]">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-ember/10 blur-[90px]" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-rouge/10 blur-[90px]" />
          {/* faint dot grid that fades out toward the edges */}
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "20px 20px", WebkitMaskImage: "radial-gradient(ellipse at center, #000 20%, transparent 75%)", maskImage: "radial-gradient(ellipse at center, #000 20%, transparent 75%)" }} />
          {/* a light that travels around the card border */}
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]" style={{ padding: 1.5, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude" }}>
            <motion.div className="absolute -left-1/2 -top-1/2 h-[200%] w-[200%]" animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
              style={{ background: "conic-gradient(from 0deg, transparent 0deg, transparent 240deg, rgba(52,211,153,.15) 275deg, #34d399 335deg, #a7f3d0 352deg, transparent 360deg)" }} />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {!open ? (
              <motion.button key="cta" type="button" onClick={openPanel} aria-label="Start a conversation with Kirby" aria-expanded={false}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }} transition={{ duration: 0.25 }}
                className="group absolute inset-0 flex flex-col items-center justify-center px-6 text-center outline-none focus-visible:ring-2 focus-visible:ring-ember">
                {/* a looping little conversation */}
                <span aria-hidden className="relative mb-7 flex h-40 w-full max-w-xs flex-col justify-end gap-2 text-left text-xs">
                  {([["them", "Hi Kirby, got a minute?"], ["me", "Sure! What's on your mind?"], ["them", "I have a project idea..."]] as const).map(([w, t], i) => (
                    <motion.span key={t} initial={{ opacity: 0, y: 12 }} animate={{ opacity: [0, 1, 1, 0], y: [12, 0, 0, -6] }} transition={{ duration: 7, times: [0, 0.08, 0.88, 1], delay: i * 1.3, repeat: Infinity }}
                      className={`w-fit max-w-[80%] px-3.5 py-2 ${w === "me" ? "ml-auto rounded-2xl rounded-br-md bg-gradient-to-br from-ember to-rouge font-medium text-black shadow-glow" : "rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] text-stone-200"}`}>{t}</motion.span>
                  ))}
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: 7, times: [0.5, 0.56, 0.88, 1], delay: 0, repeat: Infinity }} className="w-fit rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] px-2"><Dots /></motion.span>
                </span>
                <span className="text-2xl font-bold text-white sm:text-3xl">Got something in mind?</span>
                <span className="mt-2 max-w-xs text-sm leading-relaxed text-stone-400">Skip the boring form. Start a quick chat and leave me your message.</span>
                <motion.span style={{ x: sbx, y: sby }} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.95 }} className="relative mt-7 inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-ember to-rouge px-8 py-3.5 text-sm font-semibold text-black shadow-glow">
                  <motion.span aria-hidden className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-white/50 blur-md" animate={{ x: ["-150%", "450%"] }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }} />
                  <svg viewBox="0 0 24 24" {...ic} className="relative h-4 w-4"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>
                  <span className="relative">Start a conversation</span>
                </motion.span>
                <span className="mt-4 font-mono text-[11px] text-stone-500">Takes about a minute · I reply within a day or two</span>
              </motion.button>
            ) : (
              <motion.div key="panel" onKeyDown={(e) => { if (e.key === "Escape" && step !== "sending") { e.stopPropagation(); closePanel(); } }}
                initial={{ clipPath: "circle(0% at 50% 80%)", opacity: 0.4 }} animate={{ clipPath: "circle(150% at 50% 80%)", opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 flex flex-col">
                {/* header */}
                <div className="relative flex items-center gap-3 border-b border-white/10 bg-white/[0.04] px-4 py-3">
                  <span className="relative"><Avatar s={10} /><span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-ember shadow-[0_0_0_2px_rgba(11,12,16,.85)]"><span className="absolute inset-0 animate-ping rounded-full bg-ember/70" /></span></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-white">Kirby Torres</span><span className="block truncate font-mono text-[11px] text-ember">online · replies in 1-2 days</span></span>
                  <button type="button" onClick={closePanel} aria-label="Close chat" className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-stone-300 transition hover:rotate-90 hover:border-ember hover:text-white active:scale-90"><svg viewBox="0 0 24 24" {...ic} className="h-3.5 w-3.5"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                  <motion.span aria-hidden className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-ember to-rouge" initial={false} animate={{ width: `${PCT[step]}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
                </div>

                {/* conversation */}
                <div ref={scroller} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-5 [scrollbar-width:thin]">
                  {msgs.map((m) => <Bubble key={m.id} m={m} d={data.current} />)}
                  {typing && <motion.div {...bubbleIn} className="flex items-end gap-2"><Avatar s={6} /><div className="rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] px-3"><Dots /></div></motion.div>}
                </div>

                {/* answer area: changes with each step */}
                <div className="relative border-t border-white/10 bg-white/[0.03] p-3 sm:p-4">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={busy ? "busy" : step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                      {busy && <p className="py-2.5 text-center font-mono text-xs text-stone-500">Kirby is typing...</p>}
                      {!busy && textual && (
                        <>
                          {hint && <motion.p role="alert" initial={{ x: -6 }} animate={{ x: [-6, 6, -4, 4, 0] }} className="mb-2 px-1 text-xs text-red-300">{hint}</motion.p>}
                          {suggest && <motion.button type="button" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} onClick={() => { setDraft(suggest); setSuggest(""); field.current?.focus(); }} className="mb-2 flex w-full items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-left text-xs text-stone-200 transition hover:border-gold"><span>Did you mean</span><b className="truncate text-white">{suggest}</b><span className="ml-auto shrink-0 font-mono text-gold">use it</span></motion.button>}
                          {step === "message" && !draft && STARTERS[data.current.topic] && <motion.button type="button" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} onClick={() => { setDraft(STARTERS[data.current.topic]); field.current?.focus(); }} className="mb-2 flex w-full items-center gap-2 rounded-full border border-ember/30 bg-ember/10 px-4 py-2 text-left text-xs text-stone-300 transition hover:border-ember hover:text-white"><span className="font-mono text-ember">starter</span><span className="truncate">{STARTERS[data.current.topic]}</span></motion.button>}
                          <div className="flex items-end gap-2">
                            {step === "message" ? (
                              <div className="relative flex-1">
                                <textarea ref={field} value={draft} onChange={(e) => { setDraft(e.target.value); setHint(""); setSuggest(""); }} rows={3} maxLength={MAX} aria-label="Your message" placeholder="Type your message..."
                                  onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submitText(); } }}
                                  className="w-full resize-none rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-stone-500 transition focus:border-ember focus:shadow-glow focus:outline-none" />
                                <span className={`pointer-events-none absolute bottom-2 right-3 font-mono text-[10px] tabular-nums ${draft.length > MAX - 100 ? "text-ember" : "text-stone-600"}`}>{draft.length}/{MAX}</span>
                              </div>
                            ) : (
                              <input ref={field} value={draft} onChange={(e) => { setDraft(e.target.value); setHint(""); setSuggest(""); }} type={step === "email" ? "email" : "text"} inputMode={step === "email" ? "email" : "text"} maxLength={step === "email" ? 120 : 80}
                                autoComplete={step === "email" ? "email" : "name"} aria-label={step === "email" ? "Your email" : "Your name"} placeholder={step === "email" ? "you@example.com" : "Your name"}
                                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); submitText(); } }}
                                className="h-12 flex-1 rounded-full border border-white/10 bg-black/30 px-5 text-sm text-white placeholder:text-stone-500 transition focus:border-ember focus:shadow-glow focus:outline-none" />
                            )}
                            <button type="button" onClick={submitText} aria-label="Send answer" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-r from-ember to-rouge text-black shadow-glow transition hover:scale-105 active:scale-90"><svg viewBox="0 0 24 24" {...ic}><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
                          </div>
                          {step === "message" && <p className="mt-2 hidden px-1 font-mono text-[10px] text-stone-500 sm:block">Ctrl + Enter to send</p>}
                        </>
                      )}
                      {!busy && step === "topic" && (
                        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="What brings you here?">
                          {TOPICS.map((t, i) => <motion.button key={t} type="button" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} onClick={() => pickTopic(t)}
                            className="rounded-full border border-ember/40 bg-ember/10 px-4 py-2 text-sm text-white transition hover:scale-105 hover:bg-ember/25 hover:shadow-glow active:scale-95">{t}</motion.button>)}
                        </div>
                      )}
                      {!busy && step === "review" && (
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <button type="button" onClick={startOver} className={`${btn} border border-white/15 text-stone-300 hover:border-ember hover:text-white`}>Start over</button>
                          <button type="button" onClick={send} className={`${btn} flex items-center gap-2 bg-gradient-to-r from-ember to-rouge px-7 text-black shadow-glow hover:scale-105`}>Send message <svg viewBox="0 0 24 24" {...ic}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg></button>
                        </div>
                      )}
                      {step === "sending" && <p className="py-2.5 text-center font-mono text-xs text-ember">Sending...</p>}
                      {!busy && step === "sent" && (
                        <div className="flex justify-center gap-3">
                          <button type="button" onClick={startOver} className={`${btn} border border-white/15 text-stone-200 hover:border-ember hover:text-white`}>Send another</button>
                          <button type="button" onClick={closePanel} className={`${btn} bg-gradient-to-r from-ember to-rouge px-6 text-black shadow-glow hover:scale-105`}>Done</button>
                        </div>
                      )}
                      {step === "error" && (
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <button type="button" onClick={send} className={`${btn} bg-gradient-to-r from-ember to-rouge px-6 text-black shadow-glow hover:scale-105`}>Try again</button>
                          <a href={`mailto:${EMAIL}`} className={`${btn} border border-white/15 text-stone-200 hover:border-ember hover:text-white`}>Email me instead</a>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* spam trap (humans never see it) */}
                <input ref={honey} type="checkbox" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

                {/* paper plane flies off on send */}
                <AnimatePresence>
                  {flight && (
                    <motion.span key="plane" aria-hidden initial={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }} animate={{ x: 220, y: -380, scale: 0.35, opacity: 0, rotate: -18 }} transition={{ duration: 1, ease: [0.5, 0, 0.9, 0.5] }}
                      className="pointer-events-none absolute bottom-6 left-1/2 z-20 text-ember drop-shadow-[0_0_12px_rgba(52,211,153,.9)]">
                      <svg viewBox="0 0 24 24" fill="currentColor" className="h-10 w-10"><path d="M22 2L11 13l-1 7-3-5-5-3 20-7z" /></svg>
                    </motion.span>
                  )}
                </AnimatePresence>
                {/* confetti when it lands */}
                {burst > 0 && (
                  <span key={burst} aria-hidden className="pointer-events-none absolute left-1/2 top-[45%] z-20">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const a = (i / 18) * Math.PI * 2, r = 90 + (i % 3) * 45;
                      return <motion.i key={i} initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 45 }} animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, opacity: 0, scale: 0.3, rotate: 225 }} transition={{ duration: 1.1, ease: "easeOut" }}
                        className={`absolute block h-2.5 w-2.5 border ${i % 2 ? "border-ember bg-ember/60" : "border-gold bg-gold/40"}`} />;
                    })}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <motion.p variants={fadeUp} className="mt-12 text-center text-xs text-stone-500">© {new Date().getFullYear()} Kirby Torres. All rights reserved.</motion.p>
    </Section>
  );
}