// Stages 2 and 3: phonemes -> timed targets -> smooth control tracks.
//
// plan() takes the tokens from text.js and returns everything the waveform generator needs:
//   duration  seconds
//   tracks    { f1, f2, f3, nz, av, ah, af, tilt, f0, noise }: functions of time, as keyframe lists
//   phones    [{ ph, start, end, token }] for display and tests
import { PHONES, bare, isVowelPh } from './phonemes.js';

const PAUSE = { ',': 190, '.': 420, '!': 420, '?': 420 };
const LEAD = 40, TAIL = 80;                 // ms of silence around the whole utterance
const NEUTRAL = [500, 1450, 2450];          // formants of a relaxed mouth

export const DEFAULTS = { rate: 1, pitch: 110, intonation: 1 };

// A list of [time, value] points, joined by straight lines.
export class Track {
  constructor(v0) { this.pts = [[0, v0]]; }
  get last() { return this.pts[this.pts.length - 1]; }
  // Adds a point; times never run backwards.
  to(t, v) { this.pts.push([Math.max(t, this.last[0]), v]); return this; }
  // From time t, moves to v over `ramp`, holding the previous value until then.
  step(t, v, ramp) { this.to(t, this.last[1]); return this.to(t + ramp, v); }
  // Returns a reader for non-decreasing times.
  reader() {
    const p = this.pts;
    let i = 0;
    return t => {
      while (i < p.length - 2 && p[i + 1][0] <= t) i++;
      const a = p[i], b = p[i + 1];
      if (!b || t <= a[0]) return a[1];
      if (t >= b[0]) return b[1];
      return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
    };
  }
}

// ------------------------------------------------------------------ tokens -> phones

// Flattens tokens into phones with context flags, choosing variants (flapped T, dark L).
function flatten(tokens) {
  const phones = [];
  tokens.forEach((t, token) => {
    if (t.punct) { if (phones.length) phones.push({ ph: '_', punct: t.punct, token }); return; }
    const syllables = t.phonemes.filter(isVowelPh).length;
    t.phonemes.forEach((p, i) => phones.push({
      ph: bare(p), stress: /\d$/.test(p) ? +p.at(-1) : 0, token, syllables,
      wordStart: i === 0, wordEnd: i === t.phonemes.length - 1,
      lastVowel: isVowelPh(p) && !t.phonemes.slice(i + 1).some(isVowelPh),
    }));
  });
  if (phones.length && !phones.at(-1).punct) phones.push({ ph: '_', punct: '.', token: tokens.length - 1 });
  phones.forEach((x, i) => {
    const prev = phones[i - 1], next = phones[i + 1];
    x.def = PHONES[x.ph];
    if (!x.def) return;
    // "water", "ladder": T and D between vowels, before a weak one, are a quick tap of the tongue.
    if ((x.ph === 'T' || x.ph === 'D') && !x.wordStart && !x.wordEnd && next?.def !== null &&
        isVowelPh(next?.ph) && !next.stress && (isVowelPh(prev?.ph) || prev?.ph === 'R')) x.def = PHONES.DX;
    const sonorantNext = isVowelPh(next?.ph) || next?.ph === 'Y';
    if (x.ph === 'L' && !(sonorantNext && !x.wordEnd)) x.def = { ...x.def, f: [430, 800, 2600], ramp: 60 }; // dark L
    if (x.ph === 'R' && !isVowelPh(next?.ph) && isVowelPh(prev?.ph)) x.def = { ...x.def, f: [440, 1280, 1620], ramp: 85 };
    if (x.ph === 'T' && next?.ph === 'R' && !x.wordEnd) x.def = { ...x.def, noise: [2700, 700, 1, 4300, 1500, 0.5, 0.05], burst: 25 };
  });
  return phones;
}

// ------------------------------------------------------------------ durations

// Multiplies together the influences on each phone's length, in the manner of Klatt's (1979)
// rules: a phone shrinks toward its minimum, never below it: min + (dur - min) * factor.
function setDurations(phones, rate) {
  const consonant = x => x?.def && x.def.type !== 'vowel';
  const voiced = x => x.def.voiced || x.def.av > 0;
  let tail = false;                         // inside the last syllable before a pause?
  for (let i = phones.length - 1; i >= 0; i--) {
    const x = phones[i], d = x.def, prev = phones[i - 1], next = phones[i + 1];
    if (!d) { x.ms = PAUSE[x.punct] / Math.sqrt(rate); tail = true; continue; }
    let f = 1;
    if (d.type === 'vowel') {
      if (!x.lastVowel) f *= 0.85;                        // not the word's last syllable
      if (x.syllables > 1) f *= 0.88;                     // longer words hurry
      if (x.stress === 2) f *= 0.85;
      else if (!x.stress) f *= 0.6;
      if (consonant(next) && !x.wordEnd) {                // "bead" is longer than "beat"
        if (next.def.type === 'stop' || next.def.type === 'affr') f *= next.def.voiced ? 1.1 : 0.75;
        else if (next.def.type === 'fric') f *= voiced(next) ? 1.25 : 0.9;
      }
      if (tail) { f *= 1.4; tail = false; }
    } else {
      if (!x.wordStart) f *= 0.85;
      if (consonant(prev) && prev.token === x.token) f *= 0.75;
      if (consonant(next) && next.token === x.token) f *= 0.8;
      if (!x.wordStart && !next?.stress) f *= 0.9;
      if (tail) f *= 1.3;
    }
    x.ms = (d.min + Math.max(0, d.dur - d.min) * f * (f > 1 ? 1.15 : 1)) / rate;
    x.factor = f;
  }
  // What follows a stop's closure.
  phones.forEach((x, i) => {
    const d = x.def, prev = phones[i - 1], next = phones[i + 1];
    if (!d || (d.type !== 'stop' && d.type !== 'affr')) return;
    const quick = 1 / Math.sqrt(rate);
    x.closure = x.ms;
    x.burst = x.asp = x.hiss = 0;
    if (d.type === 'affr') x.hiss = d.hiss * quick * (next?.stress ? 1 : 0.85);
    else if (next?.ph === x.ph || (next?.def?.type === 'stop' && !x.wordEnd)) x.burst = d.burst * quick * 0.6; // "act": barely released
    else {
      x.burst = d.burst * (next?.def ? 1 : 1.2);
      if (!d.voiced) {
        const afterS = prev?.ph === 'S' && !x.wordStart;
        const sonorant = next?.def && ['vowel', 'glide'].includes(next.def.type);
        x.asp = quick * (afterS ? 10 : !sonorant ? 28 : x.wordEnd ? 15 :
          next.stress || next.def.type === 'glide' || x.wordStart ? d.vot : d.vot * 0.5);
      } else x.asp = d.vot;
    }
    x.ms = x.closure + x.burst + x.asp + x.hiss;
  });
}

// ------------------------------------------------------------------ formants

const mix = (a, b, k) => a + (b - a) * k;
const isOpen = d => d && (d.type === 'vowel' || d.type === 'glide'); // has formant targets of its own

// The formants a consonant points at on the side facing a neighbour with targets `v`.
function edge(x, v) {
  const d = x.def;
  let { locus } = d;
  const k = d.k;
  // Velars are made wherever the vowel puts the tongue: a low locus near back vowels.
  if (['K', 'G', 'NG'].includes(x.ph) && v[1] < 1500) return [mix(locus[0], v[0], k[0]), v[1] + 250, mix(2150, v[2], 0.4)];
  return locus.map((l, j) => mix(l, v[j], k[j]));
}

const startOf = d => d.f;
const endOf = d => d.f2 ?? d.f;

// Formants where phone a meets phone b.
function junction(a, b) {
  const A = a?.def, B = b?.def;
  if (!A && !B) return NEUTRAL;
  if (!A) return isOpen(B) ? startOf(B) : edge(b, NEUTRAL);
  if (!B) return isOpen(A) ? endOf(A) : edge(a, NEUTRAL);
  if (isOpen(A) && isOpen(B)) {
    // Liquids and glides win over vowels.
    const w = A.type === B.type ? 0.5 : A.type === 'glide' ? 0.35 : 0.65;
    return endOf(A).map((v, j) => mix(v, startOf(B)[j], w));
  }
  if (isOpen(A)) return edge(b, endOf(A));
  if (isOpen(B)) return edge(a, startOf(B));
  if (A.type === 'asp') return edge(b, NEUTRAL);
  if (B.type === 'asp') return edge(a, NEUTRAL);
  return A.locus.map((l, j) => (l + B.locus[j]) / 2);
}

function formantTracks(phones, tracks) {
  const F = [tracks.f1, tracks.f2, tracks.f3];
  const put = (t, v) => F.forEach((tr, j) => tr.to(t, v[j]));
  let enter = junction(null, phones[0]);    // formants at the start of the current phone
  put(phones[0]?.start ?? 0, enter);
  phones.forEach((x, i) => {
    const d = x.def, prev = phones[i - 1], next = phones[i + 1];
    let leave = junction(x, next);
    const { start: t0, end: t1 } = x;
    const len = t1 - t0;
    if (!d) { put(t1, leave); enter = leave; return; }
    if (isOpen(d)) {
      // Travel from the previous sound to the target, hold (or glide), then head for the next.
      const limit = len * (d.type === 'vowel' ? 0.45 : 0.35);
      F.forEach((tr, j) => {
        // The mouth opens faster than the tongue moves, so F1 has a shorter ramp after consonants.
        const rampFor = n => n?.def ? Math.min(limit, ((j === 0 && n.def.ramp1) || n.def.ramp || 50) / 1000) : 0;
        const a = t0 + rampFor(prev), b = t1 - rampFor(next);
        tr.to(a, startOf(d)[j]);
        if (d.f2) tr.to(Math.max(a, t0 + len * 0.25), startOf(d)[j]).to(Math.max(a + len * 0.05, Math.min(b, t0 + len * 0.85)), endOf(d)[j]);
        tr.to(b, endOf(d)[j]).to(t1, leave[j]);
      });
    } else if (d.type === 'stop') {
      // The tongue moves from one side's edge to the other behind the closure. Breath after the
      // burst already carries the formants part of the way to the next sound.
      put(t0 + x.closure / 1000, leave);
      put(t0 + (x.closure + x.burst) / 1000, leave);
      if (isOpen(next?.def) && x.asp > 12) {
        const k = Math.min(0.75, x.asp / (x.asp + 22));
        leave = leave.map((v, j) => mix(v, startOf(next.def)[j], k));
      }
      put(t1, leave);
    } else put(t1, leave);
    enter = leave;
  });
}

// ------------------------------------------------------------------ sources

function sourceTracks(phones, tracks) {
  const { av, ah, af, tilt, nz, noise } = tracks;
  const ms = v => v / 1000;
  // Each source moves to a new level at time t over its own ramp.
  const set = (t, levels, ramp) => {
    av.step(t, levels.av ?? 0, ms(ramp.av ?? ramp.all));
    ah.step(t, levels.ah ?? 0, ms(ramp.all));
    af.step(t, levels.af ?? 0, ms(ramp.af ?? ramp.all));
    tilt.step(t, levels.tilt ?? 5000, ms(8));
  };
  phones.forEach((x, i) => {
    const d = x.def, prev = phones[i - 1], next = phones[i + 1];
    const t0 = x.start;
    if (!d) {
      // Let a voice die away over a few cycles rather than stopping dead.
      set(t0, {}, { all: 45, av: 60 });
      nz.to(t0, nz.last[1]).to(t0 + 0.03, 270);
      return;
    }
    const weak = d.type === 'vowel' && !x.stress ? 0.75 : 1;
    const final = !next?.def;
    if (d.type === 'nasal') nz.step(Math.max(0, t0 - 0.03), 460, 0.035);
    else if (prev?.def?.type === 'nasal') nz.step(t0 - 0.005, 270, 0.045);

    if (d.noise) noise.push([t0 - 0.004, shapeNoise(x, next, prev)]);
    switch (d.type) {
      case 'vowel': {
        set(t0, { av: d.av * weak }, { all: 18, av: prev?.def ? 14 : 25 });
        if (final) av.to(t0 + (x.end - t0) * 0.5, d.av * weak).to(x.end, d.av * weak * 0.45);
        break;
      }
      case 'glide':
        set(t0, { av: d.av, ah: d.ah }, { all: 20, av: 25 });
        if (final) av.to(t0 + (x.end - t0) * 0.3, d.av).to(x.end, d.av * 0.4);
        break;
      case 'nasal':
        set(t0, { av: d.av, tilt: d.tilt ?? 2200 }, { all: 12 });
        if (final) av.to(t0 + (x.end - t0) * 0.5, d.av).to(x.end, d.av * 0.35);
        break;
      case 'flap':
        set(t0, { av: d.av, tilt: 1500 }, { all: 8 });
        break;
      case 'asp':
        // Between voiced sounds an H is breathy rather than voiceless.
        set(t0, { ah: d.ah, av: isOpen(prev?.def) ? 0.25 : 0 }, { all: 20 });
        break;
      case 'fric': {
        const ramp = Math.min(28, x.ms * 0.3);
        const a = d.af * (final ? 0.85 : 1);
        set(t0, { av: d.av * (final ? 0.6 : 1), af: a, tilt: d.av ? 1600 : 5000 }, { all: ramp });
        af.to(x.end - ms(ramp * 0.5), a);
        break;
      }
      case 'stop':
      case 'affr': {
        // A voiced closure keeps a low hum going behind the lips ("voice bar").
        const hum = d.voiced && prev?.def ? 0.3 : 0;
        set(t0, { av: hum, tilt: 350 }, { all: 10, av: 16, af: 8 });
        const r = t0 + ms(x.closure);
        if (d.type === 'affr') {
          set(r, { av: d.av ?? 0, af: d.af, tilt: 1600 }, { all: 6, af: 5 });
          af.to(x.end - ms(20), d.af).to(x.end, d.af * 0.3);
        } else {
          const strong = (next?.stress ? 1 : 0.8) * (next?.def ? 1 : 0.7);
          set(r, { av: d.voiced ? 0.25 : 0, af: d.af * strong, tilt: 1500 }, { all: 1.5 });
          const q = r + ms(x.burst);
          set(q, { av: d.voiced ? 0.5 : 0, ah: d.voiced ? 0 : 0.42 * strong }, { all: 5, af: 6 });
        }
      }
    }
  });
}

// K and G bursts are tuned to the front cavity, so they follow the neighbouring vowel's F2.
function shapeNoise(x, next, prev) {
  const n = [...x.def.noise];
  if (x.ph === 'K' || x.ph === 'G') {
    const near = isOpen(next?.def) ? startOf(next.def) : isOpen(prev?.def) ? endOf(prev.def) : NEUTRAL;
    n[0] = Math.max(1200, Math.min(2900, near[1] * 1.12 + 150));
  }
  return n;
}

// ------------------------------------------------------------------ pitch

// Works in semitones around the base pitch, so `intonation` scales the whole melody and 0 is a
// perfect monotone. A phrase drifts downward, each main stress adds a bump, and the last stress
// falls away to a low finish, or climbs for a question.
function pitchTrack(phones, tracks, { pitch, intonation }) {
  const semis = tracks.semis = new Track(0);
  let from = 0;
  phones.forEach((x, i) => {
    if (x.def) return;
    const part = phones.slice(from, i);
    from = i + 1;
    if (!part.length) return;
    const t0 = part[0].start, t1 = part.at(-1).end;
    const lively = x.punct === '!' ? 1.35 : 1;
    const base = t => mix(1.5, -1.5, (t - t0) / (t1 - t0));
    const accents = part.filter(p => p.stress === 1);
    semis.to(t0, base(t0));
    accents.forEach((a, n) => {
      const isLast = n === accents.length - 1;
      const size = lively * (n === 0 ? 4.5 : isLast ? 4 : n % 2 ? 2.5 : 3.2);
      const peak = mix(a.start, a.end, 0.35);
      const rise = Math.max(semis.last[0], a.start - 0.09);
      semis.to(rise, base(rise));
      if (isLast && x.punct === '?') {
        // Dip onto the stressed syllable, then climb to the end.
        semis.to(peak, base(peak) - 1.5).to(mix(peak, t1, 0.35), 0.5).to(t1, 8);
        return;
      }
      semis.to(peak, base(peak) + size);
      if (!isLast) semis.to(Math.min(a.end + 0.09, accents[n + 1].start - 0.03), base(a.end));
      else if (x.punct === ',') semis.to(mix(peak, t1, 0.6), -1.5).to(t1, 1);      // more to come
      else semis.to(mix(peak, t1, 0.75), -4).to(t1, -5.5);                         // finished
    });
    if (!accents.length) semis.to(t1, x.punct === '?' ? 6 : x.punct === ',' ? 0 : -4);
  });
  semis.pts.forEach(([t, s]) => tracks.f0.to(t, pitch * 2 ** (s * intonation / 12)));
  // The opening pitch applies from time zero.
  if (tracks.f0.pts[1]) tracks.f0.pts[0][1] = tracks.f0.pts[1][1];
}

// ------------------------------------------------------------------

export function plan(tokens, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const phones = flatten(tokens);
  setDurations(phones, o.rate);
  let t = LEAD / 1000;
  phones.forEach((x, i) => {
    const ms = i === phones.length - 1 ? TAIL : x.ms; // no long silence at the very end
    x.start = t;
    x.end = t += ms / 1000;
  });
  const tracks = {
    f1: new Track(NEUTRAL[0]), f2: new Track(NEUTRAL[1]), f3: new Track(NEUTRAL[2]),
    nz: new Track(270), av: new Track(0), ah: new Track(0), af: new Track(0), tilt: new Track(5000),
    f0: new Track(o.pitch), noise: [],
  };
  if (phones.length) {
    formantTracks(phones, tracks);
    sourceTracks(phones, tracks);
    pitchTrack(phones, tracks, o);
  }
  return { duration: phones.length ? t : 0, tracks, phones };
}
