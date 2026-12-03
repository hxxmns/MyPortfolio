"use client";
import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const GLYPHS = "01<>/\\{}[]#$%&*+=?";
export default function DecodeText({ text, className = "", speed = 28 }: { text: string; className?: string; speed?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [out, setOut] = useState(text.replace(/\S/g, "▒"));

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setOut(text);
    let i = 0;
    const id = setInterval(() => {
      i += 0.5;
      setOut(text.split("").map((c, k) => (c === " " || k < i ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (i >= text.length) { clearInterval(id); setOut(text); }
    }, speed);
    return () => clearInterval(id);
  }, [inView, text, speed]);

  return <span ref={ref} aria-label={text} className={className}>{out}</span>;
}
