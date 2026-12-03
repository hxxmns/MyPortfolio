"use client";
import { motion, useScroll, useSpring } from "framer-motion";

export default function FX() {
  const { scrollYProgress } = useScroll();
  const sx = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <motion.div style={{ scaleX: sx }} className="fixed top-0 inset-x-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-rouge via-ember to-gold shadow-[0_0_10px_rgba(52,211,153,.6)]" />
  );
}