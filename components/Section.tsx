"use client";
import { motion } from "framer-motion";
import { Martian_Mono } from "next/font/google";
import DecodeText from "./DecodeText";

/* Martian Mono: a wide, modern monospace. It stays monospace on purpose so DecodeText's scrambling
   never changes the title's width (a proportional font would make the centred title jitter while it decodes). */
const display = Martian_Mono({ subsets: ["latin"], weight: ["500", "700"], display: "swap" });

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.09 } } };
export const fadeUp = { hidden: { opacity: 0, y: 32, filter: "blur(6px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } } };

const grow = { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const };

export default function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="relative flex min-h-[100svh] w-full flex-col justify-center py-24 sm:py-28">
      <div className="mx-auto w-full max-w-[1700px] px-4 sm:px-8 lg:px-12 2xl:px-16">
        <h2 className={`${display.className} text-center text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl`}><DecodeText text={title} /></h2>

        {/* centred divider: two lines grow out from the middle dot, nothing is layered on top of anything else */}
        <div aria-hidden className="mx-auto mb-10 mt-6 flex w-full max-w-2xl items-center gap-4 lg:mb-14">
          <motion.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ ...grow, delay: 0.35 }} className="h-px flex-1 origin-right bg-gradient-to-r from-transparent via-white/15 to-ember/70" />
          <motion.span initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 18 }} className="relative h-2 w-2 shrink-0 rounded-full bg-ember shadow-glow">
            <span className="absolute -inset-[5px] rounded-full border border-ember/30" />
          </motion.span>
          <motion.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ ...grow, delay: 0.35 }} className="h-px flex-1 origin-left bg-gradient-to-l from-transparent via-white/15 to-ember/70" />
        </div>

        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }}>{children}</motion.div>
      </div>
    </section>
  );
}