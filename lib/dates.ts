// Small date helpers (no Node APIs, safe anywhere).
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export type YM = { y: number; m: number };

export const isPresent = (v: unknown) => /^(present|now|current|ongoing|today|to date)$/i.test(String(v ?? "").trim());

/** Accepts "2026-08", "2026-08-15", "Aug 2026", "August 2026", "2026", a Date. Returns null if unreadable / empty. */
export function parseYM(v: unknown): YM | null {
  if (v == null) return null;
  if (v instanceof Date) return { y: v.getUTCFullYear(), m: v.getUTCMonth() + 1 };
  const s = String(v).trim().toLowerCase();
  if (!s || isPresent(s)) return null;
  let m = s.match(/^(\d{4})[-/](\d{1,2})/);
  if (m) return { y: +m[1], m: Math.min(12, Math.max(1, +m[2])) };
  m = s.match(/([a-z]{3})[a-z]*\.?,?\s+(?:\d{1,2},?\s+)?(\d{4})/);
  if (m) { const i = MON.findIndex((x) => x.toLowerCase() === m![1]); if (i >= 0) return { y: +m[2], m: i + 1 }; }
  m = s.match(/(\d{4})/);
  return m ? { y: +m[1], m: 1 } : null;
}
export const ymKey = (d: YM) => d.y * 12 + (d.m - 1);
export const nowYM = (): YM => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1 }; };
export const fmtYM = (d: YM) => `${MON[d.m - 1]} ${d.y}`;

export function durationLabel(startKey: number, endKey: number) {
  const n = Math.max(1, endKey - startKey + 1), y = Math.floor(n / 12), mo = n % 12;
  const parts = [];
  if (y) parts.push(`${y} yr${y > 1 ? "s" : ""}`);
  if (mo) parts.push(`${mo} mo${mo > 1 ? "s" : ""}`);
  return parts.join(" ");
}
