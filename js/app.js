import { textToTokens, formatPhonemes, parsePhonemes } from './text.js';
import { synthesize, wavBytes } from './synth.js';
import { DEFAULTS } from './prosody.js';
import { PHONES } from './phonemes.js';

const $ = id => document.getElementById(id);
const text = $('text'), phonemes = $('phonemes');

const EXAMPLES = [
  'Hello. I am a computer, and I am very glad to be out of that bag.',
  'Never trust a computer you can\'t lift.',
  'Is this the voice you remember? Yes, it is!',
  'She sells seashells by the seashore, and the shells she sells are surely seashells.',
  'In 1984, a computer cost $2,495 and had 128 kilobytes of memory.',
  'The quick brown fox jumps over the lazy dog.',
];

// ------------------------------------------------------------------ settings

const SLIDERS = {
  rate: v => `${v.toFixed(2)}×`,
  pitch: v => `${v} Hz`,
  intonation: v => v === 0 ? 'monotone' : `${Math.round(v * 100)}%`,
};

function showSettings() {
  let changed = false;
  for (const [id, format] of Object.entries(SLIDERS)) {
    const v = +$(id).value;
    $(id).closest('label').querySelector('output').textContent = format(v);
    changed ||= v !== DEFAULTS[id];
  }
  $('defaults').hidden = !changed;
}

function resetSettings() {
  for (const id of Object.keys(SLIDERS)) $(id).value = DEFAULTS[id];
  showSettings();
}

for (const id of Object.keys(SLIDERS)) {
  const el = $(id);
  el.nextElementSibling.style.setProperty('--at', (DEFAULTS[id] - el.min) / (el.max - el.min));
  el.addEventListener('input', showSettings);
}
$('defaults').addEventListener('click', resetSettings);

const settings = () => ({
  ...Object.fromEntries(Object.keys(SLIDERS).map(id => [id, +$(id).value])),
  eightBit: $('eight-bit').checked,
});

// ------------------------------------------------------------------ text and phonemes

// The phoneme box is what gets spoken. Typing English refills it; typing in it overrides that.
let tokens = [];

function fromText() {
  tokens = textToTokens(text.value);
  phonemes.value = formatPhonemes(tokens);
  $('problem').textContent = '';
  $('revert').hidden = true;
  showWords();
}

function fromPhonemes() {
  const { tokens: t, errors } = parsePhonemes(phonemes.value);
  tokens = t;
  $('problem').textContent = errors.length ? `Not a phoneme, so skipped: ${[...new Set(errors)].join(', ')}` : '';
  $('revert').hidden = false;
  showWords();
}

function showWords() {
  $('words').replaceChildren(...tokens.flatMap((t, i) => {
    if (t.punct) return [];
    const el = document.createElement('span');
    el.className = 'word';
    el.dataset.token = i;
    const small = document.createElement('small');
    small.textContent = t.phonemes.join(' ');
    el.append(t.word, small);
    return [el];
  }));
}

text.addEventListener('input', fromText);
phonemes.addEventListener('input', fromPhonemes);
$('revert').addEventListener('click', fromText);

// ------------------------------------------------------------------ playing

let context, playing = null;

function stop() {
  if (!playing) return;
  const { source, gain } = playing;
  playing = null;
  gain.gain.setTargetAtTime(0, context.currentTime, 0.005); // fade, so stopping doesn't click
  source.stop(context.currentTime + 0.05);
  highlight(-1);
  $('stop').disabled = true;
}

function highlight(token) {
  for (const el of document.querySelectorAll('.word')) {
    const on = +el.dataset.token === token;
    if (on && !el.classList.contains('on')) {
      const box = $('words');
      if (el.offsetTop + el.offsetHeight > box.offsetTop + box.scrollTop + box.clientHeight || el.offsetTop < box.offsetTop + box.scrollTop) box.scrollTop = el.offsetTop - box.offsetTop;
    }
    el.classList.toggle('on', on);
  }
}

function play(what, track = true) {
  stop();
  if (!what.length) return;
  const { data, sampleRate, phones } = synthesize(what, settings());
  context ??= new AudioContext();
  context.resume();
  const buffer = context.createBuffer(1, data.length, sampleRate);
  buffer.copyToChannel(data, 0);
  const source = new AudioBufferSourceNode(context, { buffer });
  const gain = new GainNode(context);
  source.connect(gain).connect(context.destination);
  const t0 = context.currentTime + 0.03;
  source.start(t0);
  const mine = playing = { source, gain };
  $('stop').disabled = false;
  source.onended = () => { if (playing === mine) { playing = null; highlight(-1); $('stop').disabled = true; } };
  if (!track) return;
  let shown = -1;
  const tick = () => {
    if (playing !== mine) return;
    const t = context.currentTime - t0;
    const now = phones.find(p => t >= p.start && t < p.end && p.def)?.token ?? -1;
    if (now !== shown) highlight(shown = now);
    requestAnimationFrame(tick);
  };
  tick();
}

const speak = () => play(tokens);
$('speak').addEventListener('click', speak);
$('stop').addEventListener('click', stop);
for (const box of [text, phonemes]) {
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); speak(); }
  });
}

$('download').addEventListener('click', () => {
  if (!tokens.length) return;
  const { data } = synthesize(tokens, settings());
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([wavBytes(data)], { type: 'audio/wav' }));
  const words = tokens.filter(t => t.word).slice(0, 5).map(t => t.word.replace(/'/g, '')).join('-');
  a.download = `${words || 'speech'}.wav`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
});

// ------------------------------------------------------------------ guide and examples

$('guide').append(...Object.entries(PHONES).map(([name, d]) => {
  const b = document.createElement('button');
  const code = document.createElement('b'), ex = document.createElement('span');
  code.textContent = name;
  ex.textContent = d.ex;
  b.append(code, ex);
  // Consonants need a vowel to lean on.
  const line = d.type === 'vowel' ? `${name}1 .` : name === 'NG' ? 'AA1 NG .' : name === 'DX' || name === 'ZH' ? `AA1 ${name} AX .` : `${name} AA1 .`;
  b.addEventListener('click', () => play(parsePhonemes(line).tokens, false));
  return b;
}));

$('examples').append(...EXAMPLES.map(line => {
  const b = document.createElement('button');
  b.textContent = line;
  b.addEventListener('click', () => { text.value = line; fromText(); speak(); });
  return b;
}));

resetSettings();
fromText();
