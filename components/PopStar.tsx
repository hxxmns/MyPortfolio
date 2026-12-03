"use client";
import { motion } from "framer-motion";
import { useMemo } from "react";

/* The pop's centre piece (copied from the reference video): a big white 4-point star with a thin circle behind it.
   Timeline: the star springs up from nothing (with a little overshoot), holds for a beat while the stack is still squeezed together,
   then shrinks away as the ring swells into a big circle and fades.
   Drive it with variant labels: initial="rest" animate="burst" (or let a parent that already has those labels pass them down). */

const STAR = "M0 -100 Q9 -9 100 0 Q9 9 0 100 Q-9 9 -100 0 Q-9 -9 0 -100Z"; /* concave sides = long thin points, fat middle */

export default function PopStar({ dur = 0.95, size = 240 }: { dur?: number; size?: number }) {
  const v = useMemo(() => {
    const t = { duration: dur, times: [0, 0.28, 0.55, 1], ease: "easeOut" as const };
    return {
      star: { rest: { opacity: 0, scale: 0 }, burst: { opacity: [0, 1, 1, 0], scale: [0, 1.18, 1, 0.3], transition: t } },
      glow: { rest: { opacity: 0, scale: 0 }, burst: { opacity: [0, 0.9, 0.55, 0], scale: [0, 1.1, 1, 1.7], transition: t } },
      ring: { rest: { opacity: 0, scale: 0.5 }, burst: { opacity: [0, 1, 1, 0], scale: [0.5, 0.64, 0.7, 2.4], transition: { duration: dur * 1.2, times: [0, 0.28, 0.42, 1], ease: [0.2, 0.7, 0.2, 1] as [number, number, number, number] } } },
    };
  }, [dur]);

  return (
    <div className="pointer-events-none absolute" style={{ width: size, height: size, left: -size / 2, top: -size / 2 }}>
      <motion.i variants={v.glow} className="absolute -inset-[15%] rounded-full" style={{ willChange: "transform, opacity", background: "radial-gradient(circle, rgba(255,255,255,.55), rgba(110,231,183,.28) 38%, transparent 70%)" }} />
      <motion.i variants={v.ring} className="absolute inset-[22%] rounded-full border-2 border-white/90" style={{ willChange: "transform, opacity", boxShadow: "0 0 16px rgba(110,231,183,.7)" }} />
      <motion.svg variants={v.star} viewBox="-100 -100 200 200" style={{ willChange: "transform, opacity" }} className="absolute inset-0 h-full w-full">
        <path d={STAR} fill="rgba(110,231,183,.4)" transform="scale(1.14)" />
        <path d={STAR} fill="#ffffff" />
      </motion.svg>
    </div>
  );
}