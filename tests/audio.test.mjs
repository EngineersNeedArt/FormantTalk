// Measures the rendered waveform itself, not the control tracks that produced it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { textToTokens, parsePhonemes } from '../js/text.js';
import { synthesize, wavBytes, SAMPLE_RATE } from '../js/synth.js';
import { PHONES } from '../js/phonemes.js';

const line = (s, o) => synthesize(parsePhonemes(s).tokens, o);
const text = (s, o) => synthesize(textToTokens(s), o);
const slice = (r, t0, t1) => r.data.subarray(Math.round(t0 * SAMPLE_RATE), Math.round(t1 * SAMPLE_RATE));
const part = (r, ph, a = 0.3, b = 0.7) => { const p = r.phones.find(x => x.ph === ph); return slice(r, p.start + (p.end - p.start) * a, p.start + (p.end - p.start) * b); };
const rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);

// Strongest normalised autocorrelation in the range of voice pitch: { f0, r }.
function pitchOf(a, lo = 50, hi = 420) {
  let best = { f0: 0, r: -1 };
  const rs = [];
  const maxLag = Math.min(Math.ceil(SAMPLE_RATE / lo), a.length >> 1);
  for (let lag = Math.floor(SAMPLE_RATE / hi); lag <= maxLag; lag++) {
    let xy = 0, xx = 0, yy = 0;
    for (let i = 0; i + lag < a.length; i++) { xy += a[i] * a[i + lag]; xx += a[i] ** 2; yy += a[i + lag] ** 2; }
    rs[lag] = xy / Math.sqrt(xx * yy + 1e-12);
    if (rs[lag] > best.r) best = { f0: SAMPLE_RATE / lag, r: rs[lag], lag };
  }
  // Prefer the shortest period that explains the signal about as well.
  for (let lag = Math.floor(SAMPLE_RATE / hi) + 1; lag < best.lag; lag++) {
    if (rs[lag] > best.r * 0.93 && rs[lag] >= rs[lag - 1] && rs[lag] >= rs[lag + 1]) return { f0: SAMPLE_RATE / lag, r: rs[lag] };
  }
  return best;
}

// Formants by linear prediction: fit an all-pole filter, then read the peaks of its response.
function formantsOf(signal) {
  const a = [];
  for (let i = 1; i < signal.length >> 1; i++) a.push((signal[2 * i] + signal[2 * i - 1]) / 2); // 11025 Hz
  const fs = SAMPLE_RATE / 2, order = 12;
  const x = a.map((v, i) => (v - 0.95 * (a[i - 1] ?? 0)) * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / a.length)));
  const r = Array.from({ length: order + 1 }, (_, k) => x.reduce((s, v, i) => s + v * (x[i + k] ?? 0), 0));
  let c = [1], e = r[0];
  for (let i = 1; i <= order; i++) {
    const k = -c.reduce((s, v, j) => s + v * r[i - j], 0) / e;
    c = Array.from({ length: i + 1 }, (_, j) => (c[j] ?? 0) + k * (c[i - j] ?? 0));
    e *= 1 - k * k;
  }
  const mag = f => { let re = 0, im = 0; c.forEach((v, j) => { re += v * Math.cos(2 * Math.PI * f * j / fs); im -= v * Math.sin(2 * Math.PI * f * j / fs); }); return 1 / Math.hypot(re, im); };
  const peaks = [];
  for (let f = 150; f < 5000; f += 5) if (mag(f) > mag(f - 5) && mag(f) >= mag(f + 5)) peaks.push(f);
  return peaks;
}

// Power-weighted average frequency.
function centroid(a) {
  const n = 512;
  let num = 0, den = 0;
  for (let at = 0; at + n <= a.length; at += n) for (let k = 1; k < n / 2; k++) {
    let re = 0, im = 0;
    for (let i = 0; i < n; i++) { re += a[at + i] * Math.cos(2 * Math.PI * k * i / n); im += a[at + i] * Math.sin(2 * Math.PI * k * i / n); }
    const p = re * re + im * im;
    num += p * k * SAMPLE_RATE / n; den += p;
  }
  return num / den;
}

test('output is finite, audible, never clips, and repeats exactly', () => {
  const t = 'Hello, I am a talking computer! She sees five thick zebras; why? Just judge the measure of those young things.';
  for (const o of [{}, { rate: 0.5 }, { rate: 1.5 }, { pitch: 60 }, { pitch: 260, intonation: 2 }, { intonation: 0 }, { eightBit: true }]) {
    const { data } = text(t, o);
    let peak = 0;
    for (const v of data) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.4 && peak < 0.99, `peak ${peak} with ${JSON.stringify(o)}`);
  }
  assert.deepEqual(text(t).data, text(t).data);
});

test('every phoneme can be heard, alone and at either end of a word', () => {
  for (const [ph, d] of Object.entries(PHONES)) {
    const s = d.type === 'vowel' ? '1' : '';
    for (const l of [`${ph}${s} .`, `${ph}${s} AA1 .`, `AA1 ${ph}${s} .`]) {
      const r = line(l);
      assert.ok(r.data.every(Number.isFinite), l);
      const p = r.phones[l.startsWith('AA1 ') && ph !== 'AA' ? 1 : 0];
      assert.ok(rms(slice(r, p.start, p.end)) > 0.006, `${l}: ${rms(slice(r, p.start, p.end))}`);
    }
  }
});

test('odd input is harmless', () => {
  for (const t of ['', '   ', '...', '?', '😀', '漢字', 'x', 'mmmmm', 'zzz-zzz', "'''", '99999999999999999999']) assert.ok(text(t).data.every(Number.isFinite), t);
});

test('silence between sentences is silent', () => {
  const r = text('One. Two.');
  const gap = r.phones.find(p => p.punct);
  assert.ok(rms(slice(r, gap.start + 0.2, gap.end - 0.02)) < 1e-4);
});

test('steady vowels have their formants in the right places', () => {
  for (const [ph, d] of Object.entries(PHONES)) {
    if (d.type !== 'vowel' || d.f2) continue;
    const r = line(`${ph}1 .`, { intonation: 0, pitch: 100, rate: 0.5 });
    const peaks = formantsOf(part(r, ph, 0.25, 0.5));
    d.f.forEach((want, j) => {
      if (ph === 'AO' && j === 1 || ph === 'ER' && j === 2) return; // too close to the one below to split reliably
      const off = Math.min(...peaks.map(p => Math.abs(p - want)));
      assert.ok(off < Math.max(60, want * 0.06), `${ph} F${j + 1}: wanted ${want}, peaks ${peaks}`);
    });
  }
});

test('diphthongs move', () => {
  const r = line('AY1 .', { intonation: 0, pitch: 100, rate: 0.6 });
  const f2 = a => formantsOf(a).find(f => f > 900);
  const from = f2(part(r, 'AY', 0.08, 0.25)), to = f2(part(r, 'AY', 0.85, 0.99));
  assert.ok(from < 1350 && to > 1800, `${from} -> ${to}`);
});

test('fricatives are noise; voiced ones buzz as well', () => {
  // H is tested at the start of a phrase; between vowels it's deliberately half voiced.
  const at = ph => part(line(`${ph === 'HH' ? '' : 'AA1'} ${ph} AA1 .`, { rate: 0.5, intonation: 0 }), ph);
  for (const ph of ['S', 'SH', 'F', 'TH', 'HH']) assert.ok(pitchOf(at(ph), 80, 200).r < 0.5, `${ph} ${pitchOf(at(ph), 80, 200).r}`);
  for (const ph of ['Z', 'V', 'ZH', 'DH']) assert.ok(pitchOf(at(ph), 80, 200).r > 0.5, `${ph} ${pitchOf(at(ph), 80, 200).r}`);
  const s = centroid(at('S')), sh = centroid(at('SH'));
  assert.ok(s > 4500 && sh > 2300 && sh < 4300, `S ${s}, SH ${sh}`);
});

test('stops are a near-silent closure, then a burst', () => {
  for (const ph of ['P', 'T', 'K']) {
    const r = line(`AA1 ${ph} AA1 .`);
    const p = r.phones.find(x => x.ph === ph);
    const shut = p.start + p.closure / 1000;
    const quiet = rms(slice(r, shut - 0.02, shut - 0.002)), loud = rms(slice(r, shut, shut + 0.012));
    assert.ok(loud > quiet * 8, `${ph}: ${quiet} -> ${loud}`);
  }
});

test('the voice follows the pitch contour', () => {
  const r = text('We are really running away. Are you my mother?');
  const f0 = r.tracks.f0.reader();
  let checked = 0, good = 0;
  for (const p of r.phones) {
    if (p.def?.type !== 'vowel' || p.end - p.start < 0.07) continue;
    const mid = (p.start + p.end) / 2, want = f0(mid);
    checked++;
    if (Math.abs(pitchOf(slice(r, mid - 0.022, mid + 0.022)).f0 / want - 1) < 0.06) good++;
  }
  assert.ok(checked >= 8 && good / checked >= 0.9, `${good} of ${checked}`);
});

test('statements fall, questions rise, and zero intonation is flat', () => {
  const at = (r, a, b) => { const p = r.phones.findLast(x => x.def?.type === 'vowel'); return pitchOf(slice(r, p.start + (p.end - p.start) * a, p.start + (p.end - p.start) * b)).f0; };
  const fall = text('You are home.'), rise = text('You are home?'), flat = text('You are home?', { intonation: 0 });
  assert.ok(at(fall, 0.6, 0.95) < at(fall, 0.1, 0.45) * 0.9, 'falls');
  assert.ok(at(rise, 0.6, 0.95) > at(rise, 0.1, 0.45) * 1.1, 'rises');
  for (const p of flat.phones.filter(x => x.def?.type === 'vowel')) assert.ok(Math.abs(pitchOf(slice(flat, p.start + 0.02, p.end - 0.01)).f0 - 110) < 2);
  assert.ok(flat.tracks.f0.pts.every(([, v]) => v === 110));
});

test('rate changes length', () => {
  const len = rate => text('This is a fairly ordinary sentence.', { rate }).data.length;
  assert.ok(len(0.5) > len(1) * 1.6 && len(1.5) < len(1) * 0.78);
});

test('WAV header', () => {
  const b = Buffer.from(wavBytes(text('Hi.').data));
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWAVE');
  assert.equal(b.readUInt32LE(24), SAMPLE_RATE);
  assert.equal(b.readUInt32LE(40), b.length - 44);
});
