"use client";
import { motion } from "framer-motion";
import { useRef, useState } from "react";
import Section from "./Section";
import Lightbox from "./Lightbox";
import type { ImageItem } from "@/lib/content";

export default function CertificatesSection({ certs }: { certs: ImageItem[] }) {
  const wall = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(false), [view, setView] = useState<number | null>(null);
  const move = (e: React.PointerEvent) => {
    const el = wall.current!, r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`); el.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <Section id="certificates" title="Certificates">
      {certs.length === 0 ? <p className="font-mono text-stone-500">Certificates will appear here soon.</p> : (
        <div ref={wall} onPointerMove={move} onPointerEnter={() => setLit(true)} onPointerLeave={() => setLit(false)}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(52,211,153,.08),transparent_60%)] px-4 pb-10 pt-8 sm:px-8">
          <ul className="relative z-10 flex flex-wrap justify-center gap-x-10 gap-y-16 pt-10">
            {certs.map((c, i) => (
              <motion.li key={c.src} initial={{ opacity: 0, y: -70 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ type: "spring", stiffness: 90, damping: 12, delay: Math.min(i, 8) * 0.08 }}>
                <motion.button onClick={() => setView(i)} aria-label={`View ${c.label}`}
                  animate={{ rotate: [-1.4, 1.4] }} transition={{ duration: 3.2 + (i % 3) * 0.7, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
                  whileHover={{ scale: 1.05 }} style={{ transformOrigin: "50% -44px" }} className="relative block w-52 outline-none focus-visible:ring-2 focus-visible:ring-ember sm:w-60">
                  <svg aria-hidden className="absolute -top-11 left-0 h-11 w-full" viewBox="0 0 100 44" preserveAspectRatio="none"><path d="M50 0L14 44M50 0L86 44" stroke="rgba(110,231,183,.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" /></svg>
                  <i className="absolute -top-[3.1rem] left-1/2 -ml-1 h-2.5 w-2.5 rounded-full bg-stone-300 shadow-glow" />
                  <span className="block rounded-sm border-[6px] border-[#20815d] bg-[#f4f4f5] p-2 shadow-[0_18px_40px_-12px_rgba(0,0,0,.9)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.src} alt={c.label} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  </span>
                  <span className="mx-auto mt-3 block w-fit max-w-full truncate rounded-sm border border-[#20815d]/50 bg-[#20815d]/10 px-3 py-1 font-mono text-[11px] text-[#34d399]">{c.label}</span>
                </motion.button>
              </motion.li>
            ))}
          </ul>
          <div aria-hidden className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-500 [@media(hover:none)]:hidden ${lit ? "opacity-100" : "opacity-0"}`}
            style={{ background: "radial-gradient(circle 240px at var(--x, 50%) var(--y, 50%), transparent 0%, rgba(2,3,6,.82) 100%)" }} />
          <p className="relative z-10 mt-8 text-center font-mono text-xs text-stone-500">Move your cursor to light up the wall · click a frame to enlarge</p>
        </div>
      )}
      <Lightbox items={certs} index={view} setIndex={setView} />
    </Section>
  );
}