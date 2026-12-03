let ctx: AudioContext | null = null;
let master: GainNode;
let outComp: AudioNode | null = null;
let noise: AudioBuffer;
let muted = false;

if (typeof window !== "undefined") { try { muted = localStorage.getItem("muted") === "1"; } catch {} }

/* ───────── the sound family ─────────
   Every sound on the site is a relative of the others:
   - one KEY: E minor pentatonic (E G A B D). No note outside it is ever played, so any two sounds can overlap and still agree.
   - one VOICE: the glassy bell (bell / fm below). Pitched sounds are always this bell.
   - one TEXTURE: filtered air (puff). Its length and pitch say what kind of object moves: short and dry = a card,
     medium = a panel, long = a scroll, with a low thump only for the heaviest things (the stack, a sent message).
   - MIRRORED PAIRS: opening goes up through the notes, closing goes back down through the same notes.
   - THREE SIZES of one motif: small = 1 note, medium = 2-3 notes (root, third, fifth), large = the full arpeggio with a thump.
   Only mid and high importance actions make a sound (opening/closing things, moving between sections, finishing something,
   switching a mode, celebrating). Hovers, tabs, arrows, typing and plain links are silent. */
const N = {
  E3: 164.81, E4: 329.63, G4: 392, A4: 440, B4: 493.88,
  D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77,
  D6: 1174.66, E6: 1318.51, G6: 1567.98,
} as const;
const PENTA = [N.E5, N.G5, N.A5, N.B5, N.D6];

const gates: Record<string, number> = {};
/** stops the same sound from stacking when an action repeats quickly */
const gate = (key: string, ms: number) => { const t = performance.now(); if (t - (gates[key] ?? -1e9) < ms) return false; gates[key] = t; return true; };
/** a short run of bell notes, one after the other */
const run = (notes: number[], vol: number, gap = 0.075, dur = 0.4, at = 0) => notes.forEach((f, i) => bell(f, dur, vol, at + i * gap));

function ready(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    outComp = comp;
    master = ctx.createGain();
    master.gain.value = 1.4;
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.09;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.25;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1800;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    delay.connect(lp); lp.connect(feedback); feedback.connect(delay); lp.connect(wet); wet.connect(comp);
    master.connect(comp); master.connect(delay); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function bell(freq: number, dur = 0.5, vol = 0.05, at = 0) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at;
  ([[1, 1], [2.01, 0.35], [3.97, 0.12]] as const).forEach(([m, g]) => {
    const o = c.createOscillator(), a = c.createGain();
    o.type = "sine"; o.frequency.value = freq * m;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(vol * g, t + 0.006);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur / m);
    o.connect(a).connect(master); o.start(t); o.stop(t + dur + 0.05);
  });
}

function thump(from: number, to: number, dur: number, vol: number, at = 0) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), a = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(a).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

function puff(from: number, to: number, dur: number, vol: number, at = 0) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
  s.buffer = noise; f.type = "bandpass"; f.Q.value = 0.8;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(a).connect(master); s.start(t); s.stop(t + dur + 0.05);
}

/* ───────── richer synth voices (the mascot) ─────────
   Everything here goes through a small "room": a stereo panner and a generated reverb, so it sounds like it is in a space. */
let room: GainNode | null = null;
function bus(c: AudioContext): GainNode {
  if (room) return room;
  const inp = c.createGain(), conv = c.createConvolver(), send = c.createGain(), ret = c.createGain();
  const len = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
  conv.buffer = ir; send.gain.value = 0.3; ret.gain.value = 0.85;
  inp.connect(master); inp.connect(send); send.connect(conv); conv.connect(ret); ret.connect(outComp ?? c.destination);
  return (room = inp);
}
function lane(c: AudioContext, pan: number): AudioNode {
  const b = bus(c);
  if (typeof c.createStereoPanner !== "function" || !pan) return b;
  const p = c.createStereoPanner(); p.pan.value = pan; p.connect(b); return p;
}
type VoiceOpts = { pan?: number; lp?: number; q?: number; vib?: number; att?: number; det?: number; hold?: number };
/** a pitched voice: 1-2 oscillators gliding f1 -> f2 through a resonant low-pass, with optional vibrato and detune */
function tone(type: OscillatorType, f1: number, f2: number, dur: number, vol: number, at = 0, { pan = 0, lp = 4200, q = 1, vib = 0, att = 0.008, det = 0, hold = 0 }: VoiceOpts = {}) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, g = c.createGain(), f = c.createBiquadFilter();
  f.type = "lowpass"; f.Q.value = q; f.frequency.setValueAtTime(lp * 0.45, t); f.frequency.exponentialRampToValueAtTime(lp, t + Math.min(dur * 0.45, 0.14));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att, dur * hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);   // hold > 0 keeps the level (risers, held notes)
  f.connect(g).connect(lane(c, pan));
  (det ? [-det, det] : [0]).forEach((cents) => {
    const o = c.createOscillator(); o.type = type; o.detune.value = cents;
    o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.85);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 7; lg.gain.value = vib * f1; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    o.connect(f); o.start(t); o.stop(t + dur + 0.05);
  });
}
/** FM bell / glassy ping: a carrier whose pitch is bent by a modulator that fades out (bright attack, pure tail) */
function fm(freq: number, ratio: number, index: number, dur: number, vol: number, at = 0, pan = 0) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
  car.frequency.value = freq; mod.frequency.value = freq * ratio;
  mg.gain.setValueAtTime(index * freq, t); mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.7);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  mod.connect(mg).connect(car.frequency); car.connect(g).connect(lane(c, pan));
  car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
}
/** filtered noise that travels through several frequencies: a whoosh (rising), or a pass-by swish (up then down) */
function swoosh(path: number[], dur: number, vol: number, at = 0, pan = 0, q = 1.1) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; s.loop = true; f.type = "bandpass"; f.Q.value = q;
  path.forEach((hz, i) => { const tt = t + (dur * i) / (path.length - 1); i ? f.frequency.exponentialRampToValueAtTime(hz, tt) : f.frequency.setValueAtTime(hz, tt); });
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(lane(c, pan)); s.start(t); s.stop(t + dur + 0.05);
}

export const isMuted = () => muted;
export const setMuted = (m: boolean) => {
  muted = m;
  try { localStorage.setItem("muted", m ? "1" : "0"); } catch {}
};

export const sfx = {
  /** build the audio engine ahead of time (call on hover) so the first click never has to create it */
  warm: () => { ready(); },
  /* ── CARDS: dry paper air + one soft bell (smallest -> biggest: card, shuffle/tidy, cardOpen/cardClose) ── */
  /** a card in the project fan lights up and lifts */
  card: () => { if (!gate("card", 140)) return; puff(2200, 4200, 0.05, 0.03); bell(N.E5, 0.16, 0.012, 0.01); },
  /** cards slide past each other (the fan turns, the gallery prints are shuffled): `flicks` quick slides, each a step higher */
  shuffle: (flicks = 1) => {
    if (!gate("shuffle", 160)) return;
    const up = [N.E5, N.G5, N.A5, N.B5];
    for (let i = 0; i < flicks; i++) { puff(600 + i * 350, 2400 + i * 500, 0.16, 0.05, i * 0.07); bell(up[i % 4], 0.18, 0.02, i * 0.07 + 0.02); }
  },
  /** the mirror of shuffle: the prints settle back in a line, each slide a step lower */
  tidy: () => {
    if (!gate("shuffle", 160)) return;
    const down = [N.A5, N.G5, N.E5];
    down.forEach((f, i) => { puff(2800 - i * 600, 700, 0.16, 0.045, i * 0.07); bell(f, 0.2, 0.02, i * 0.07 + 0.02); });
  },
  /** a project card is opened: the card flips up, three notes climb the chord */
  cardOpen: () => { puff(900, 3800, 0.16, 0.05); run([N.E5, N.G5, N.B5], 0.03, 0.06, 0.38, 0.04); },
  /** the project closes: the same three notes come back down */
  cardClose: () => { puff(3200, 700, 0.16, 0.045); run([N.B5, N.G5, N.E5], 0.026, 0.06, 0.34); },

  /* ── PANELS: medium air + root and fifth. open climbs, close falls ── */
  open: () => { puff(300, 2200, 0.26, 0.045); run([N.E5, N.B5], 0.034, 0.09, 0.45, 0.1); },
  close: () => { puff(2200, 300, 0.24, 0.04); run([N.B5, N.E5], 0.028, 0.08, 0.4); },

  /* ── TRAVEL: moving to another section is one soft glide and one note ── */
  nav: () => { if (!gate("nav", 250)) return; puff(400, 1600, 0.14, 0.028); bell(N.G5, 0.24, 0.022, 0.03); },

  /* ── SWITCHES: a tiny tick, then two notes. Light goes up, dark goes down (an octave above `open`'s pair) ── */
  theme: (light: boolean) => { puff(4200, 3200, 0.02, 0.03); run(light ? [N.B5, N.E6] : [N.E6, N.B5], 0.026, 0.075, 0.32, 0.01); },
  /** something small finished (email copied, contact saved, sound switched on): two glass pings, a fifth apart */
  done: () => { fm(N.B5, 3.5, 1.2, 0.34, 0.03, 0); fm(N.E6, 3.5, 1.2, 0.42, 0.03, 0.08); },

  /* ── THINGS WITH WEIGHT: the scroll, the stacks, and the celebration share the low E and the long arpeggio ── */
  /** the honors scroll unrolls */
  toss: () => { puff(300, 4200, 0.4, 0.08); bell(N.G5, 0.3, 0.03, 0.05); },
  /** a message was sent / the cap landed: thump, then the whole chord climbs */
  fanfare: () => {
    thump(N.E3, 55, 0.3, 0.12);
    run([N.E5, N.G5, N.B5, N.D6, N.E6], 0.05, 0.1, 0.7);
    puff(1500, 5500, 0.9, 0.06, 0.15);
  },
  /** the tech stack opens: a deep thump, then one note per layer climbing the scale */
  stackOpen: (n: number) => {
    thump(N.E3 * 0.67, 38, 0.3, 0.2);
    puff(2400, 200, 0.12, 0.16);
    puff(200, 3500, 0.38, 0.11, 0.04);
    const scale = [N.E4, N.G4, N.A4, N.B4, N.D5, N.E5, N.G5, N.A5];
    for (let i = 0; i < n; i++) bell(scale[i % scale.length], 0.4, 0.045, 0.08 + i * 0.055);
    bell(N.G6, 0.55, 0.03, 0.14 + n * 0.055);
  },
  /* ── THE SIGNATURE (the site's sonic logo) ──────────────────────────────────────────────────────────────
     The intro is scored in three parts that share one idea: it builds, then it speaks the name.
       1. introSwell: a low open fifth (E + B) that slowly brightens under the whole loading time. It never has a beat, it just grows.
       2. step: one quiet bell per loader stage, climbing the scale (E G A B D), so the loader is something you hear as well as see.
       3. signature: four notes with the rhythm of the name, "Kir-by  Tor-res".
          E5 . B5   G5 . E6~   Stressed syllables (Kir, Tor) are a little louder; the last note is the longest and rings out in the room.
          It rises a fifth, steps down a third, then leaps a sixth to the octave: open, then home. A glass shimmer falls back down the scale after it. */
  /** a soft pad that swells for `ms`. Returns a function that fades it out (use it when the intro is skipped or when the signature lands). */
  introSwell: (ms: number): ((fade?: number) => void) => {
    const c = ready(); if (!c) return () => {};
    const d = Math.max(0.5, ms / 1000), t = c.currentTime;
    const g = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.Q.value = 0.7;
    f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(3000, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.034, t + d * 0.96);
    f.connect(g).connect(lane(c, 0));
    const oscs = ([[N.E3, "sine", 0], [N.E3 * 1.498, "sine", 0], [N.E4, "triangle", 7], [N.B4, "sine", -7]] as const).map(([hz, type, cents]) => {
      const o = c.createOscillator(); o.type = type; o.frequency.value = hz; o.detune.value = cents; o.connect(f); o.start(t); o.stop(t + d + 1); return o;
    });
    return (fade = 0.4) => {
      const n = c.currentTime;
      g.gain.cancelScheduledValues(n);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), n);
      g.gain.exponentialRampToValueAtTime(0.0001, n + fade);
      oscs.forEach((o) => { try { o.stop(n + fade + 0.05); } catch {} });
    };
  },
  /** the gate: while the visitor holds to begin, a low open fifth rises an octave and brightens, like something powering up.
      Returns a function that fades it out (on release, or when the hold completes). */
  holdCharge: (ms: number): ((fade?: number) => void) => {
    const c = ready(); if (!c) return () => {};
    const d = Math.max(0.3, ms / 1000), t = c.currentTime;
    const g = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(380, t); f.frequency.exponentialRampToValueAtTime(3600, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.18);
    f.connect(g).connect(lane(c, 0));
    const oscs = ([[N.E3, N.E4, "sine"], [N.E3 * 1.498, N.B4, "sine"], [N.E4, N.E5, "triangle"]] as const).map(([a, b, type]) => {
      const o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
      o.connect(f); o.start(t); o.stop(t + d + 1); return o;
    });
    return (fade = 0.3) => {
      const n = c.currentTime;
      g.gain.cancelScheduledValues(n);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), n);
      g.gain.exponentialRampToValueAtTime(0.0001, n + fade);
      oscs.forEach((o) => { try { o.stop(n + fade + 0.05); } catch {} });
    };
  },
  /** one loader stage reached (i = 0..4): a single quiet glass note, each one a step higher than the last */
  step: (i: number) => {
    const k = Math.max(0, Math.min(4, i));
    puff(2600, 4200, 0.04, 0.012);
    fm(PENTA[k], 3.5, 1.1, 0.5, 0.017, 0.005, (k - 2) * 0.12);
  },
  /** the sonic logo. Play it once, at the moment the name is revealed. About 2.4s including the tail. */
  signature: () => {
    // breath in, just before the first note
    swoosh([500, 2600], 0.34, 0.05, 0, 0, 0.8);
    // "Kir"  "by"  "Tor"  "res": each note is a glass bell with a soft sine body under it
    const word = [
      { f: N.E5, at: 0.30, d: 0.55, v: 0.036, pan: -0.18 },   // Kir  (stressed)
      { f: N.B5, at: 0.47, d: 0.50, v: 0.028, pan: 0.12 },    // by
      { f: N.G5, at: 0.69, d: 0.60, v: 0.036, pan: -0.08 },   // Tor  (stressed)
    ];
    word.forEach(({ f, at, d, v, pan }) => { fm(f, 3.5, 1.3, d, v, at, pan); bell(f, d, v * 0.7, at); });
    // "res": the octave, long, with the root underneath and a gentle low settle
    const end = 0.92;
    fm(N.E6, 3.5, 1.1, 1.7, 0.04, end, 0.05);
    bell(N.E6, 1.5, 0.034, end);
    bell(N.B5, 1.3, 0.016, end + 0.01);
    bell(N.E5, 1.6, 0.018, end + 0.01);
    tone("sine", N.E4, N.E4, 1.6, 0.05, end, { lp: 1800, att: 0.06, hold: 0.35 });
    thump(N.E3, 58, 0.34, 0.09, end);
    // the shimmer falls back down the scale, quieter each step, drifting left and right
    [N.D6, N.B5, N.A5, N.G5, N.E5].forEach((f, i) => fm(f * 2, 3.5, 1.0, 0.7, 0.014 - i * 0.002, end + 0.2 + i * 0.13, i % 2 ? 0.5 : -0.5));
  },
  /** the wind-up before the stack folds closed: the mirror of `charge`. One soft tone slowly sinks and a few quiet bells step down. `ms` = wind-up length. */
  closeCharge: (ms: number) => {
    const d = Math.max(0.12, ms / 1000);
    tone("sine", N.E5, N.E4, d, 0.04, 0, { lp: 2600, att: d * 0.8, hold: 0.95 });
    [N.B5, N.A5, N.G5, N.E5].forEach((f, i) => bell(f, 0.22, 0.012, d * (0.2 + i * 0.2)));
  },
  /** the stack folds closed: clean and soft. Two glass notes step down a fifth to the root, with a warm low note and a gentle low settle.
      No noise, nothing sharp. Short (about 0.3s). */
  stackClose: (_n = 5) => {
    bell(N.B5, 0.34, 0.03, 0);
    bell(N.E5, 0.5, 0.034, 0.07);
    bell(N.E4, 0.6, 0.02, 0.12);
    thump(N.E3, 70, 0.22, 0.07, 0.1);
  },
  /** the wind-up before a stack pops (copied from the reference clip): a soft "bwomp" that bends down, rising air, a rising tone,
      and a run of tiny bells climbing the scale. `ms` is the length of the wind-up, so it ends exactly when the pop lands. */
  charge: (ms: number) => {
    const d = Math.max(0.12, ms / 1000);
    thump(N.E4, 105, Math.min(0.3, d * 0.7), 0.1);
    swoosh([300, 800, 3800], d, 0.09, 0);
    tone("sine", N.E4, N.E5, d, 0.045, 0, { lp: 3200, att: d * 0.85, hold: 0.95 });
    [N.G6, 1760, 1975.53, 2349.32, 2637.02, 3135.96].forEach((f, i) => bell(f, 0.14, 0.011, d * (0.1 + i * 0.13)));
  },
  /** hovering one layer of the open stack: a single short bell on D5 */
  layerTick: () => { if (!gate("layer", 90)) return; puff(2600, 3800, 0.04, 0.02); bell(N.D5, 0.2, 0.026, 0.005); },
  /** a pile of cards bursts open: FAST. A short thump, a quick burst of air and four glass notes from the top of the scale (about 0.35s in all) */
  explode: () => {
    thump(180, 45, 0.18, 0.22);
    puff(3500, 300, 0.2, 0.13);
    run([N.G6, 1975.53, 2349.32, 2637.02], 0.02, 0.03, 0.28, 0.02);
  },

  /* ── THE MASCOT: its own voice (square + saw + glass), but the same key.
     Timeline matches the animation: 0 squash | .14 launch | .3-.74 roll | .42 apex | .78 landing | .85+ happy voice.
     combo = quick clicks in a row (1-5): each step moves up the pentatonic scale (E, G, A, B, D); 3+ adds a double swish and a chord stab. ── */
  pip: (combo = 1) => {
    const n = Math.min(combo, 5), k = 2 ** ([0, 3, 5, 7, 10][n - 1] / 12), P = PENTA;
    // 1. squash: a soft "bwomp" that bends down an octave
    tone("sine", N.E4 * k, N.E3 * k, 0.14, 0.13, 0, { lp: 1500 });
    tone("triangle", N.E5 * k, N.E4 * k, 0.1, 0.035, 0, { lp: 2500 });
    // 2. launch: air whoosh + a resonant saw riser + a vibrato "wheee"
    swoosh([600, 1800, 5400], 0.46, 0.16, 0.11, -0.35);
    tone("sawtooth", N.E4 * k, N.E6 * k, 0.5, 0.05, 0.12, { lp: 5200, q: 5, det: 9, att: 0.3, hold: 0.78 });
    tone("sine", N.B4 * k, N.G6 * k, 0.36, 0.08, 0.15, { vib: 0.012, att: 0.05, hold: 0.6 });
    // 3. roll: a swish that passes by (up then down, panned across)
    swoosh([900, 3400, 800], 0.46, 0.13, 0.3, 0.45, 1.6);
    if (n >= 3) swoosh([800, 3800, 700], 0.4, 0.12, 0.42, -0.45, 1.6);
    // 4. apex: a shower of glass pings that matches the sparkles
    for (let i = 0; i < 9; i++) fm(P[(i * 2 + n) % 5] * (i % 3 === 2 ? 4 : 2) * k, 3.5, 1.6, 0.42, 0.03, 0.42 + i * 0.045, i % 2 ? 0.55 : -0.55);
    // 5. landing: sub thump + body clack + metallic ting + two small bounces
    thump(N.E3, 41, 0.4, 0.26, 0.78); puff(5200, 1200, 0.07, 0.09, 0.78);
    fm(N.A5 * k, 1.41, 2.4, 0.8, 0.045, 0.78);
    thump(123.47, 46, 0.2, 0.1, 0.93); thump(98, 46, 0.16, 0.05, 1.05);
    // 6. happy voice: "bu - bi - bu - bweee~", a square wave through a vibrato + low-pass
    ([[N.E5, N.G5, 0.07, 0.88], [N.A5, N.B5, 0.09, 0.98], [N.G5, N.A5, 0.07, 1.09], [N.B5, N.E6, 0.26, 1.18]] as const).forEach(([a, b, d, at]) =>
      tone("square", a * k, b * k, d, 0.034, at, { lp: 2600, vib: 0.008, det: 6, att: 0.006, hold: 0.6 }));
    // combo 3+: a bright chord stab (root, minor third, fifth) and a cymbal-like air burst
    if (n >= 3) { swoosh([6500, 2800], 1.1, 0.1, 0.78, 0, 0.5); [0, 3, 7].forEach((st, i) => tone("sawtooth", N.E5 * k * 2 ** (st / 12), N.E5 * k * 2 ** (st / 12), 0.9, 0.028, 0.8 + i * 0.012, { lp: 3600, det: 8, pan: (i - 1) * 0.4, att: 0.02, hold: 0.3 })); }
    if (n >= 5) [0, 1, 2, 3, 4].forEach((i) => fm(P[i] * 2 * k, 3.5, 1.2, 0.5, 0.026, 1.0 + i * 0.07, (i - 2) * 0.3));
  },
};