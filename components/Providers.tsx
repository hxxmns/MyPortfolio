"use client";
import { MotionConfig } from "framer-motion";
import { useState } from "react";
import Intro from "./Intro";

export default function Providers({ children }: { children: React.ReactNode }) {
  // `round` changes once, the moment the startup sequence reveals the page, so the page remounts
  // and its entrance animations (name decode, stats count-up) play for the viewer instead of behind the intro.
  const [round, setRound] = useState(0);
  return (
    <MotionConfig reducedMotion="user">
      <div id="app-root" key={round}>{children}</div>
      <Intro onReveal={() => setRound((n) => n + 1)} />
    </MotionConfig>
  );
}
