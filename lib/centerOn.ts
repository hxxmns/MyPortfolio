/** Keeps `el` in the middle of the screen while it opens or closes.
 *
 *  A one-shot scroll can't do this: the section re-centres its own content as the stack grows, so the stack's top edge
 *  keeps moving. Instead, for `ms` milliseconds the page follows the element's LIVE centre (eased, so it glides), which
 *  means the stack grows symmetrically around the middle of the screen and ends exactly centred.
 *
 *  `finalHeight` = the height the element is heading to. If that is taller than the screen, the element is aligned to its
 *  top (just under the floating nav) instead, so its beginning is never cut off.
 *  Any wheel / touch / key press from the visitor cancels it straight away. */
let stop: (() => void) | null = null;

export function centerOn(el: HTMLElement, finalHeight?: number, ms = 1100) {
  if (typeof window === "undefined") return;
  stop?.();
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  let last = t0, raf = 0, done = false;
  const events = ["wheel", "touchstart", "keydown"] as const;
  const cancel = () => {
    if (done) return;
    done = true; cancelAnimationFrame(raf); stop = null;
    events.forEach((e) => window.removeEventListener(e, cancel));
  };
  events.forEach((e) => window.addEventListener(e, cancel, { passive: true }));
  stop = cancel;

  const tick = (now: number) => {
    if (done) return;
    if (!el.isConnected) return cancel();
    const nav = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const r = el.getBoundingClientRect();
    const tall = (finalHeight ?? r.height) > window.innerHeight - nav - 24;
    const err = tall ? r.top - nav - 12 : r.top + r.height / 2 - window.innerHeight / 2;
    const k = calm ? 1 : 1 - Math.exp(-(now - last) / 110);   // eased: the page glides instead of snapping
    last = now;
    if (Math.abs(err) > 0.5) window.scrollBy({ top: err * k, behavior: "instant" });
    if (now - t0 < ms) raf = requestAnimationFrame(tick); else cancel();
  };
  raf = requestAnimationFrame(tick);
}
