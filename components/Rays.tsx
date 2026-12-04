const BANDS = [
  { l: "-10%", t: "-15%", w: "70vw", h: "42vh", a: 0.035, r: -12, d: 26 },
  { l: "40%", t: "-10%", w: "65vw", h: "38vh", a: 0.03, r: 8, d: 32 },
  { l: "-15%", t: "30%", w: "60vw", h: "40vh", a: 0.025, r: 14, d: 38 },
  { l: "45%", t: "35%", w: "70vw", h: "44vh", a: 0.03, r: -9, d: 34 },
  { l: "5%", t: "65%", w: "75vw", h: "40vh", a: 0.025, r: -6, d: 40 },
  { l: "55%", t: "70%", w: "60vw", h: "36vh", a: 0.025, r: 11, d: 29 },
];

export default function Rays() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-void">
      <div className="absolute inset-0 opacity-50">
        {BANDS.map((b, i) => (
          <div key={i} className="aurora absolute rounded-[50%]"
            style={{ left: b.l, top: b.t, width: b.w, height: b.h, background: `radial-gradient(closest-side, rgba(52,211,153,${b.a}), transparent)`, animationDuration: `${b.d}s`, animationDelay: `-${i * 5}s`, ["--r" as string]: `${b.r}deg` }} />
        ))}
      </div>
      <div className="rays-vignette absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_20%,rgba(0,0,0,.92)_100%)]" />
    </div>
  );
}