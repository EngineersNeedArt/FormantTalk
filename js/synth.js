// Stage 4: control tracks -> waveform. No recordings anywhere: one pulse generator, one random
// number generator and a handful of two-pole filters.
//
//   glottal pulses --tilt--+--> nasal pair --> F1 --> F2 --> F3 --> F4 --> F5 --+--> out
//   noise (breath) --------+                                                    |
//   noise (hiss) --> two band-pass filters + a little unfiltered ---------------+
import { plan } from './prosody.js';

export const SAMPLE_RATE = 22050;
const BLOCK = 32;                           // samples between control updates (1.5 ms)
const OPEN = 0.62;                          // part of each cycle the vocal folds are open
const LEVEL = 0.42;                         // overall gain: loud vowels peak around 0.7
const PEAK = 0.95;

const F4 = [3400, 250], F5 = [4300, 320];   // upper formants stay put; they colour the voice
const BW = [70, 95, 140];

// Two-pole resonator with unity gain at 0 Hz; `invert` turns it into the matching anti-resonator.
class Resonator {
  constructor(invert = false) { this.invert = invert; this.y1 = this.y2 = 0; }
  tune(freq, bw) {
    const r = Math.exp(-Math.PI * bw / SAMPLE_RATE);
    this.c = -r * r;
    this.b = 2 * r * Math.cos(2 * Math.PI * freq / SAMPLE_RATE);
    this.a = 1 - this.b - this.c;
  }
  run(x) {
    if (this.invert) {
      const y = (x - this.b * this.y1 - this.c * this.y2) / this.a;
      this.y2 = this.y1; this.y1 = x;       // remembers inputs, not outputs
      return y;
    }
    const y = this.a * x + this.b * this.y1 + this.c * this.y2;
    this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

// Band-pass filter with unity gain at its centre, for shaping hiss.
class Band {
  constructor() { this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  tune(freq, bw) {
    const r = Math.exp(-Math.PI * bw / SAMPLE_RATE);
    this.c = -r * r;
    this.b = 2 * r * Math.cos(2 * Math.PI * freq / SAMPLE_RATE);
    this.g = (1 - r * r) / 2;
  }
  run(x) {
    const y = this.g * (x - this.x2) + this.b * this.y1 + this.c * this.y2;
    this.x2 = this.x1; this.x1 = x;
    this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

// Flow through the folds rises and falls as x^2 - x^3 while they're open, then is cut off as they
// snap shut. Sound pressure follows its slope. The snap is what makes the buzz.
const pulse = phase => {
  const x = phase / OPEN;
  return x < 1 ? 2 * x - 3 * x * x : 0;
};

// Renders tokens from text.js. Options: rate, pitch (Hz), intonation, eightBit.
// Returns { data: Float32Array, sampleRate, phones, tracks }.
export function synthesize(tokens, options = {}) {
  const p = plan(tokens, options);
  return { data: generate(p, options), sampleRate: SAMPLE_RATE, phones: p.phones, tracks: p.tracks };
}

function generate({ duration, tracks }, { eightBit = false }) {
  const n = Math.ceil(duration * SAMPLE_RATE);
  const out = new Float32Array(n);
  const read = Object.fromEntries(Object.entries(tracks).filter(([k]) => k !== 'noise').map(([k, t]) => [k, t.reader()]));
  const nasalPole = new Resonator(), nasalZero = new Resonator(true);
  const f1 = new Resonator(), f2 = new Resonator(), f3 = new Resonator(), f4 = new Resonator(), f5 = new Resonator();
  const hissA = new Band(), hissB = new Band();
  nasalPole.tune(270, 100);
  f4.tune(...F4); f5.tune(...F5);
  hissA.tune(3000, 1000); hissB.tune(6000, 1000); // until the first consonant sets them

  let seed = 0x2545f491;                    // fixed, so the same text always renders identically
  const random = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return seed / 0x80000000;
  };

  let phase = 0, low = 0, shape = 0, gains = [0, 0, 0];
  let av = 0, ah = 0, af = 0;
  for (let start = 0; start < n; start += BLOCK) {
    const t = (start + BLOCK / 2) / SAMPLE_RATE;
    const breath = Math.min(1, read.ah(t) / 0.3);  // open folds damp the first formant
    f1.tune(read.f1(t), BW[0] + 130 * breath); f2.tune(read.f2(t), BW[1] + 40 * breath); f3.tune(read.f3(t), BW[2]);
    nasalZero.tune(read.nz(t), 100);
    while (shape < tracks.noise.length && tracks.noise[shape][0] <= t) {
      const [fa, ba, ga, fb, bb, gb, flat] = tracks.noise[shape++][1];
      hissA.tune(fa, ba); hissB.tune(fb, bb); gains = [ga, gb, flat];
    }
    const step = read.f0(t) / SAMPLE_RATE;
    const tilt = 1 - Math.exp(-2 * Math.PI * read.tilt(t) / SAMPLE_RATE);
    const av1 = read.av(t), ah1 = read.ah(t), af1 = read.af(t);
    const size = Math.min(BLOCK, n - start);
    for (let i = 0; i < size; i++) {
      const k = (i + 1) / BLOCK;
      // Average four points per sample: a cheap low-pass against aliasing from the snap.
      let g = 0;
      for (let s = 0; s < 4; s++) { g += pulse(phase); phase += step / 4; if (phase >= 1) phase -= 1; }
      low += tilt * (g / 4 - low);
      const white = random();
      const vAmp = av + (av1 - av) * k;
      // Hiss in voiced fricatives pulses with the voice.
      const gate = vAmp > 0.05 && phase > OPEN ? 0.45 : 1;
      const mouth = low * vAmp + white * (ah + (ah1 - ah) * k) * 0.35 * gate;
      const voiced = f5.run(f4.run(f3.run(f2.run(f1.run(nasalPole.run(nasalZero.run(mouth)))))));
      const h = white * (af + (af1 - af) * k) * gate;
      const hiss = gains[0] * hissA.run(h) + gains[1] * hissB.run(h) + gains[2] * h;
      out[start + i] = LEVEL * (voiced + hiss);
    }
    av = av1; ah = ah1; af = af1;
  }

  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const gain = peak > PEAK ? PEAK / peak : 1; // turn down rather than clip
  for (let i = 0; i < n; i++) {
    out[i] *= gain;
    if (eightBit) out[i] = Math.round(out[i] * 127) / 127;
  }
  return out;
}

// 16-bit mono WAV file as bytes.
export function wavBytes(data, rate = SAMPLE_RATE) {
  const v = new DataView(new ArrayBuffer(44 + data.length * 2));
  const str = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + data.length * 2, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, data.length * 2, true);
  data.forEach((s, i) => v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32767), true));
  return new Uint8Array(v.buffer);
}
