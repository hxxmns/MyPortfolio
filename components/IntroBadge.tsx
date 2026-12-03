"use client";
import { motion, useTransform, type MotionValue } from "framer-motion";

/* The intro badge: rings, dark medallion, octagon plate and K.
   Drawn in SVG (viewBox centre = 0,0). The motion values come from Intro, so the animations behave as before.
   No blurs or filters: the light is made of gradients and wide faint strokes. */

type Props = {
  hold: MotionValue<number>;
  holdOn: MotionValue<number>;
  progress: MotionValue<number>;
  orbit: MotionValue<number>;
  wipe: MotionValue<string>;
};

const VIEW = "-130 -130 260 260";
const OCTAGON = "M -26 -41 H 26 L 41 -26 V 29 L 26 44 H -26 L -41 29 V -26 Z";

function K({ stem, slash }: { stem: string; slash: string }) {
  return (
    <g>
      <path d="M -22 -19 H -9 V 3 L 7 -19 H 22 L 2 5 L 22 28 H 6 L -9 10 V 28 H -22 Z" fill={stem} />
      <path d="M -20 15 L 1 -5 L 5 -0.5 L -16 19.5 Z" fill={slash} stroke="#0b211b" strokeWidth="1.2" />
    </g>
  );
}

export default function IntroBadge({ hold, holdOn, progress, orbit, wipe }: Props) {
  const progressOn = useTransform(progress, (v) => (v > 0.003 ? 1 : 0));
  return (
    <div className="relative h-full w-full">
      {/* the expanding pulse ring */}
      <motion.span aria-hidden className="absolute inset-[3%] rounded-full border border-ember/20" animate={{ scale: [1, 1.2], opacity: [0.5, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeOut" }} />

      {/* rings */}
      <svg viewBox={VIEW} aria-hidden className="absolute inset-0 h-full w-full overflow-visible" fill="none">
        <circle r="124" stroke="rgba(110,231,183,.2)" strokeWidth="2" />
        <circle r="101" stroke="rgba(110,231,183,.16)" strokeWidth="1.5" />
        <path d="M 0 -95 A 95 95 0 0 1 95 0" stroke="rgba(209,250,229,.16)" strokeWidth="6" strokeLinecap="round" />
        {/* main green indicator: empty at the start, fills clockwise from 12 o'clock with the loading */}
        <g transform="rotate(-90)">
          <motion.circle r="112" stroke="#34d399" strokeWidth="14" strokeOpacity="0.22" style={{ pathLength: progress, opacity: progressOn }} />
          <motion.circle r="112" stroke="#34d399" strokeWidth="6" style={{ pathLength: progress, opacity: progressOn }} />
        </g>
        {/* hold-to-begin charge */}
        <g transform="rotate(-90)">
          <motion.circle r="112" stroke="#d1fae5" strokeWidth="6" strokeLinecap="round" style={{ pathLength: hold, opacity: holdOn }} />
        </g>
      </svg>

      {/* medallion */}
      <svg viewBox={VIEW} aria-hidden className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="ib-disc" cx="40%" cy="30%" r="75%">
            <stop offset="0" stopColor="#1b4035" />
            <stop offset="0.6" stopColor="#0b1f19" />
            <stop offset="1" stopColor="#030a08" />
          </radialGradient>
          <linearGradient id="ib-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f5c4e" />
            <stop offset="0.5" stopColor="#10261f" />
            <stop offset="1" stopColor="#020605" />
          </linearGradient>
          <linearGradient id="ib-plate" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#173b30" />
            <stop offset="1" stopColor="#081a14" />
          </linearGradient>
          <radialGradient id="ib-dot">
            <stop offset="0" stopColor="#6ee7b7" stopOpacity="0.9" />
            <stop offset="1" stopColor="#6ee7b7" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cy="3" r="76" fill="#000" opacity="0.45" />
        {/* top notch */}
        <path d="M -48 -57 L -42 -68 L -12 -75 L -7 -80 H 7 L 12 -75 L 42 -68 L 48 -57 Z" fill="#12302600" stroke="#2f5c4e" strokeWidth="1.5" />
        <circle r="74" fill="url(#ib-disc)" stroke="url(#ib-rim)" strokeWidth="5" />
        <circle r="64" fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth="3" />
        <circle r="61" fill="none" stroke="#6ee7b7" strokeOpacity="0.12" strokeWidth="1" />
        {/* side details */}
        <g stroke="#6ee7b7" strokeOpacity="0.22" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M -65 -22 A 69 69 0 0 0 -69 -4" />
          <path d="M -49 -49 A 69 69 0 0 0 -59 -36" />
          <path d="M 65 -22 A 69 69 0 0 1 69 -4" />
          <path d="M 49 49 A 69 69 0 0 0 59 36" />
          <path d="M -49 49 A 69 69 0 0 1 -59 36" />
        </g>
        {/* octagon plate */}
        <path d={OCTAGON} fill="url(#ib-plate)" stroke="#4b8a75" strokeOpacity="0.65" strokeWidth="1.5" />
        <path d={OCTAGON} transform="translate(0 0.2) scale(0.87)" fill="none" stroke="#6ee7b7" strokeOpacity="0.14" strokeWidth="1" />
        <K stem="#e7f5ef" slash="#2fbf8a" />
      </svg>

      {/* colour wash that spreads from the centre as loading completes */}
      <motion.div aria-hidden style={{ clipPath: wipe }} className="absolute inset-[21.5%]">
        <svg viewBox="-74 -74 148 148" className="h-full w-full">
          <circle r="72" fill="#34d399" opacity="0.16" />
          <K stem="#ffffff" slash="#34d399" />
        </svg>
      </motion.div>

      {/* the dot: rests in the top notch, then orbits with the loading */}
      <motion.div aria-hidden style={{ rotate: orbit }} className="absolute inset-0">
        <svg viewBox={VIEW} className="h-full w-full">
          <circle cy="-70" r="12" fill="url(#ib-dot)" />
          <circle cy="-70" r="4" fill="#6ee7b7" />
        </svg>
      </motion.div>
    </div>
  );
}