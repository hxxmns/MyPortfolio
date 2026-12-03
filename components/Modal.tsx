"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { sfx } from "@/lib/sound";

export default function Modal({ open, onClose, title, children, wide = true }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const close = () => { sfx.close(); onClose(); };

  useEffect(() => {
    if (!open) return;
    sfx.open();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { sfx.close(); closeRef.current(); } };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className={`glass relative max-h-[92svh] w-full ${wide ? "max-w-5xl" : "max-w-2xl"} overflow-hidden rounded-2xl border-ember/30 shadow-glow`}
            initial={{ scale: 0.9, y: 30, filter: "blur(8px)" }} animate={{ scale: 1, y: 0, filter: "blur(0px)" }} exit={{ scale: 0.92, y: 20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }} onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="Close" onClick={close}
              className="absolute right-3 top-3 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-black/50 text-stone-200 backdrop-blur transition duration-300 hover:rotate-90 hover:border-ember hover:bg-ember/20 hover:text-white hover:shadow-glow active:scale-90">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            <div className="max-h-[92svh] overflow-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
