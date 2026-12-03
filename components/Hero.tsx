"use client";
import { animate, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import DecodeText from "./DecodeText";
import DotMascot from "./DotMascot";

function Stat({ label, value }: { label: string; value: number }) {
  const ref = useRef<HTMLDivElement>(null); const inView = useInView(ref, { once: true }); const [n, setN] = useState(0);
  useEffect(() => { if (inView) { const a = animate(0, value, { duration: 1.5, delay: 1.0, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) }); return () => a.stop(); } }, [inView, value]);
  return (<div ref={ref} className="glass rounded-lg px-5 py-3"><p className="font-mono text-3xl text-white tabular-nums">{String(n).padStart(2, "0")}</p><p className="font-mono text-xs text-ember/70">{label}</p></div>);
}

export default function Hero({ name, tagline, stats }: { name: string; tagline: string; stats: { label: string; value: number }[] }) {
  return (
    <header className="relative mx-auto grid min-h-[100svh] w-full max-w-[1700px] items-center gap-6 px-4 pb-12 pt-28 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12 2xl:px-16">
      <motion.div aria-hidden animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 8, repeat: Infinity }} className="absolute -top-10 right-0 h-72 w-72 rounded-full bg-rouge/10 blur-[120px]" />
      <motion.div aria-hidden animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 10, repeat: Infinity }} className="absolute top-20 left-10 h-60 w-60 rounded-full bg-ember/[0.04] blur-[120px]" />
      <div className="relative">
      <h1 className="relative font-mono text-5xl sm:text-6xl lg:text-7xl 2xl:text-8xl font-bold text-white [text-shadow:0_0_30px_rgba(52,211,153,.35)]"><DecodeText text={name} speed={45} /></h1>
      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.7 }} className="relative mt-4 max-w-2xl text-lg text-stone-400 sm:text-xl">{tagline}</motion.p>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.7 }} className="relative mt-8 flex flex-wrap gap-3">
        <a href="#projects" className="rounded-full bg-gradient-to-r from-ember to-rouge px-6 py-3 text-sm font-semibold text-black shadow-glow transition hover:scale-105 active:scale-95">View projects</a>
        <a href="#contact" className="rounded-full border border-white/15 px-6 py-3 text-sm text-stone-200 transition hover:border-ember hover:text-white">Contact me</a>
      </motion.div>
      <motion.div initial="hidden" animate="show" variants={{ show: { transition: { delayChildren: 0.9, staggerChildren: 0.1 } } }} className="relative mt-10 flex flex-wrap gap-4">
        {stats.map((s) => <motion.div key={s.label} variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}><Stat {...s} /></motion.div>)}
      </motion.div>
      </div>
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 0.9, ease: "easeOut" }} className="relative mx-auto w-full max-w-[340px] sm:max-w-[420px] lg:max-w-[min(100%,78svh)]">
        <DotMascot />
      </motion.div>
    </header>
  );
}