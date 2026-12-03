"use client";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";

type Props = { children: React.ReactNode; className?: string; onClick?: () => void; as?: "div" | "button" };

export default function TiltCard({ children, className = "", onClick, as = "div" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5), my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [8, -8]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-8, 8]), { stiffness: 200, damping: 20 });
  const glow = useTransform([mx, my], ([x, y]) => `radial-gradient(320px circle at ${(x as number) * 100}% ${(y as number) * 100}%, rgba(52,211,153,.18), rgba(16,185,129,.08) 40%, transparent 70%)`);

  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width); my.set((e.clientY - r.top) / r.height);
  };
  const leave = () => { mx.set(0.5); my.set(0.5); };
  const interactive = !!onClick;

  return (
    <motion.div
      ref={ref} onPointerMove={move} onPointerLeave={leave}
      onClick={onClick}
      role={interactive ? "button" : undefined} tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick!()) : undefined}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      whileHover={{ y: -6, scale: 1.015 }} whileTap={{ scale: 0.98 }}
      className={`group relative glass rounded-xl overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-ember/60 hover:shadow-glow active:border-rouge active:shadow-[0_0_30px_-2px_rgba(16,185,129,.7)] ${interactive ? "cursor-pointer" : ""} ${className}`}
    >
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: glow }} />
      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
      <span aria-hidden className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l-2 border-t-2 border-ember opacity-0 transition-opacity group-hover:opacity-100" />
      <span aria-hidden className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b-2 border-r-2 border-rouge opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="relative">{children}</div>
    </motion.div>
  );
}