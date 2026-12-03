"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Section, { fadeUp } from "./Section";
import type { About } from "@/lib/content";

function LocalTime({ tz }: { tz: string }) {
  const [t, setT] = useState("");
  useEffect(() => {
    if (!tz) return;
    const f = () => { try { setT(new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date())); } catch { setT(""); } };
    f(); const id = setInterval(f, 20000); return () => clearInterval(id);
  }, [tz]);
  return t ? <p className="mt-1 flex items-center gap-2 font-mono text-xs text-stone-400"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />{t} local time</p> : null;
}

export default function AboutSection({ about }: { about: About }) {
  const initials = about.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const tiles = [
    about.location && { label: "Based in", node: <><p className="text-white">{about.location}</p><LocalTime tz={about.timezone} /></> },
    about.languages.length > 0 && { label: "Languages", node: <ul className="flex flex-wrap gap-2">{about.languages.map((l) => <li key={l} className="rounded-full border border-ember/40 bg-ember/10 px-3 py-1 text-sm text-stone-200">{l}</li>)}</ul> },
    ...about.details.map((d) => ({ label: d.label, node: <p className="text-white">{d.value}</p> })),
  ].filter(Boolean) as { label: string; node: React.ReactNode }[];

  return (
    <Section id="about" title="About Me">
      <div className="grid items-start gap-8 lg:grid-cols-[300px_1fr] 2xl:grid-cols-[380px_1fr]">
        <motion.div variants={fadeUp} className="glass overflow-hidden rounded-2xl">
          {about.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={about.photo} alt={about.name} width={1536} height={2048} decoding="async" className="aspect-[4/5] w-full object-cover" />
          ) : (
            <div className="grid aspect-[4/5] w-full place-items-center bg-gradient-to-br from-ember/30 via-rouge/20 to-void"><span className="font-mono text-7xl font-bold text-white/90">{initials}</span></div>
          )}
          <div className="p-5">
            <h3 className="text-2xl font-bold text-white">{about.name}</h3>
            {about.headline && <p className="mt-1 font-mono text-sm text-ember">{about.headline}</p>}
          </div>
        </motion.div>
        <div>
          {about.body && <motion.p variants={fadeUp} className="whitespace-pre-line text-lg leading-relaxed text-stone-300 xl:text-xl">{about.body}</motion.p>}
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {tiles.map((t) => (
              <motion.li key={t.label} variants={fadeUp} whileHover={{ y: -4 }} className="glass rounded-xl p-4 transition-colors hover:border-ember/50">
                <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-stone-500">{t.label}</p>
                {t.node}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
