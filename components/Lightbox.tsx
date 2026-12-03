"use client";
import { motion } from "framer-motion";
import { useCallback, useEffect } from "react";
import Modal from "./Modal";
import type { ImageItem } from "@/lib/content";

export default function Lightbox({ items, index, setIndex }: { items: ImageItem[]; index: number | null; setIndex: (i: number | null) => void }) {
  const go = useCallback((d: number) => { if (index === null) return; setIndex((index + d + items.length) % items.length); }, [index, items.length, setIndex]);
  useEffect(() => {
    if (index === null) return;
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [index, go]);
  const a = index === null ? null : items[index];
  const btn = "absolute top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full glass font-mono text-ember hover:shadow-glow active:scale-90";
  return (
    <Modal open={index !== null} onClose={() => setIndex(null)} title={a ? a.label : ""}>
      {a && (
        <div className="relative">
          <motion.img key={a.src} src={a.src} alt={a.label} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto max-h-[78vh] w-auto object-contain" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-5 pb-4 pt-12 text-center">
            <p className="text-sm text-white">{a.label}</p>
            <p className="mt-0.5 font-mono text-xs text-stone-400">{(index ?? 0) + 1} / {items.length}</p>
          </div>
          {items.length > 1 && (<>
            <button aria-label="Previous" onClick={() => go(-1)} className={`${btn} left-3`}>&lt;</button>
            <button aria-label="Next" onClick={() => go(1)} className={`${btn} right-3`}>&gt;</button>
          </>)}
        </div>
      )}
    </Modal>
  );
}