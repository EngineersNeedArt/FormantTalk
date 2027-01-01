// Stage 1: English text -> phonemes.
//
// The result is a list of tokens: { word, source, phonemes } or { punct: ',' | '.' | '?' | '!' }.
// formatPhonemes() writes them as one editable line, e.g.
//     HH AX L OW1 / W ER1 L D .
// and parsePhonemes() reads such a line back, so typed phonemes take exactly the same path as text.
import { RULES } from './nrl-rules.js';
import { FUNCTION_WORDS, EXCEPTIONS, LETTERS, SPELLED, ABBREVIATIONS } from './words.js';
import { PHONES, isVowelPh } from './phonemes.js';

// ------------------------------------------------------------------ letter-to-sound rule engine

const VOWELS = new Set('AEIOU');
const isLetter = c => c >= 'A' && c <= 'Z';
const isConsonant = c => isLetter(c) && !VOWELS.has(c);

const COMPILED = Object.fromEntries(Object.entries(RULES).map(([letter, list]) => [letter, list.map(src => {
  const [, left, match, right, out] = /^(.*)\[(.+)\](.*)=(.*)$/.exec(src);
  return { left: [...left].reverse(), match, right: [...right], out: out.trim() ? out.trim().split(/\s+/) : [] };
})]));

// Walks a context pattern through the text in direction `dir` (+1 right, -1 left).
function matches(pattern, text, pos, dir) {
  const digraph = (c, firsts) => {          // TH, CH, SH read from either end
    const pair = dir > 0 ? c + text[pos + 1] : text[pos - 1] + c;
    return pair[1] === 'H' && firsts.includes(pair[0]);
  };
  for (const sym of pattern) {
    const c = text[pos] ?? ' ';
    if (sym === ' ') { if (isLetter(c)) return false; pos += dir; }
    else if (sym === '#') { if (!VOWELS.has(c)) return false; while (VOWELS.has(text[pos])) pos += dir; }
    else if (sym === ':') { while (isConsonant(text[pos] ?? ' ')) pos += dir; }
    else if (sym === '^') { if (!isConsonant(c)) return false; pos += dir; }
    else if (sym === '.') { if (!'BDVGJLMNRWZ'.includes(c)) return false; pos += dir; }
    else if (sym === '+') { if (!'EIY'.includes(c)) return false; pos += dir; }
    else if (sym === '@') { if (digraph(c, 'TCS')) pos += 2 * dir; else if ('TSRDLZNJ'.includes(c)) pos += dir; else return false; }
    else if (sym === '&') { if (digraph(c, 'CS')) pos += 2 * dir; else if ('SCGZXJ'.includes(c)) pos += dir; else return false; }
    else if (sym === '%') {                 // a suffix; only used on the right
      const m = /^(ELY|ERS?|E[SD]?|INGS?)(?![A-Z])/.exec(text.slice(pos));
      if (!m) return false;
      pos += m[0].length;
    } else { if (c !== sym) return false; pos += dir; }
  }
  return true;
}

// Plain rule application: lower-case word -> phonemes without stress.
export function applyRules(word) {
  const text = ` ${word.toUpperCase()} `;
  const out = [];
  for (let i = 1; i < text.length - 1;) {
    const hit = COMPILED[text[i]]?.find(r => text.startsWith(r.match, i) &&
      matches(r.left, text, i - 1, -1) && matches(r.right, text, i + r.match.length, 1));
    if (!hit) { i++; continue; }            // apostrophes and the like
    for (const p of hit.out) if (p !== out.at(-1) || isVowelPh(p)) out.push(p); // "butter": one T
    i += hit.match.length;
  }
  return out;
}

// ------------------------------------------------------------------ stress

const HEAVY = new Set(['IY', 'EY', 'AY', 'OW', 'UW', 'AW', 'OY']);
const REDUCES = { AE: 'AX', AA: 'AX', AH: 'AX', EH: 'AX', AO: 'AX' };
const PREFIX = /^(be|de|di|re|ex|dis|con|com|cor|col|sug|un|pro|pre|mis|sup|per|en|em|in|im|ad|ob|sub|sur|a(?=[^aeiou])|e(?=[^aeiou]))/;

// Chooses the main stress of a word the rules pronounced, then weakens the vowels around it.
// English stress is only half predictable; these are the usual rules of thumb.
export function assignStress(word, phonemes) {
  const ph = [...phonemes];
  const v = ph.flatMap((p, i) => isVowelPh(p) ? [i] : []);
  const n = v.length;
  if (!n) return ph;
  const closed = k => (v[k + 1] ?? ph.length) - v[k] > 2; // two or more consonants follow
  const heavy = k => HEAVY.has(ph[v[k]]) || closed(k);
  let s = 0;
  let m;
  if (n > 1) {
    if (/(ee|eer|oo|ese|ette|ique|oon|esque|self|selves)$/.test(word)) s = n - 1;
    else if (/([tscx]ion|[tc]ian|[tc]ial|[tc]ious|ics?|geous)s?$/.test(word)) s = n - 2;
    else if (/(ical|ity|ify|ial|ian|ious|eous|uous|ual|logy|nomy|graphy|metry|cracy|ia|io|ium|ient|ience)s?$/.test(word)) s = n - 3;
    else if (n > 3 && /(ary|ory|ators?)$/.test(word)) s = n - 4;
    else if (n > 2 && /(ate|ize|ise|ute|ude|ary|ory|acy|ent|ant|ence|ance|ency|ancy|ature)$/.test(word) && !(/[ea]n(t|ce|cy)$/.test(word) && heavy(n - 2))) s = n - 3;
    else if (n === 2) {
      m = PREFIX.exec(word);
      const last = ph[v[1]];
      const strong = HEAVY.has(last) && !/(y|ow|o|ey|ie)$/.test(word);
      if (m && (strong || (/(ect|ess|est|ept|end|uct|act|ist|orm|all|ack|urn|fer|ply|ibe|oy|are|ire|ure|ore|ide|erve|uss|lay|ort|ose)$/.test(word) && m[0].length + 2 < word.length) ||
                /^(be|de|re)/.test(m[0]) && closed(1))) s = 1;
    } else s = heavy(n - 2) ? n - 2 : n - 3;
    s = Math.max(0, s);
  }
  for (let k = 0; k < n; k++) {
    const i = v[k], p = ph[i];
    if (p === 'IH' && k !== s && ph[i + 1] === 'AX') { ph[i] = 'IY'; continue; } // cham-pi-on
    if (p === 'AX' && k !== s) continue;
    if (k === s) ph[i] = (p === 'AX' ? 'AH' : p) + '1';
    else if (k === s - 2 && p !== 'IH') ph[i] = p + '2';
    else if (k > s && /^(EY|AY|OW|AW|OY)$/.test(p) && !(p === 'OW' && k === n - 1 && i === ph.length - 1)) ph[i] = p + '2';
    else if (p === 'AO' && ph[i + 1] === 'R' && closed(k) && k > s) ph[i] = 'AO2'; // AIRport
    else if (p === 'AO' && ph[i + 1] === 'R') ph.splice(i, 2, 'ER', null); // inFORmation
    else if (p === 'EH' && i === 0) ph[i] = 'IH';                          // Expect
    else if (!(p === 'AA' && ph[i + 1] === 'R')) ph[i] = REDUCES[p] ?? p;
  }
  return ph.filter(Boolean);
}

// ------------------------------------------------------------------ one word

const last = a => a[a.length - 1];
const plural = ph => [...ph, .../^(S|Z|SH|ZH|CH|JH)$/.test(last(ph)) ? ['AX', 'Z'] : [/^(P|T|K|F|TH)$/.test(last(ph)) ? 'S' : 'Z']];
const past = ph => [...ph, .../^(T|D)$/.test(last(ph)) ? ['IH', 'D'] : [/^(P|K|F|TH|S|SH|CH)$/.test(last(ph)) ? 'T' : 'D']];

// The stem a suffix was added to: "making" -> make, "running" -> run, "talking" -> talk.
function restoreStem(stem) {
  if (known(stem + 'e')) return stem + 'e';
  if (known(stem)) return stem;
  if (/([bdgmnprt])\1$/.test(stem)) return stem.slice(0, -1);
  if (/(at|iz|[^aeiou][aeiou]s|[cvuz]|[rlnd]g|[^aeiou]l|[aeiou]r|rs|ns|ls)$/.test(stem) &&
      !/(ll|rl|er|ear|air|oor|our|eer|ow|eat|oat)$/.test(stem)) return stem + 'e';
  if (/^[^aeiou]*[aeiouy][^aeiouywxh]$/.test(stem)) return stem + 'e'; // one short syllable: "hoping"
  return stem;
}
const known = w => EXCEPTIONS.has(w) || FUNCTION_WORDS.has(w);
const hasVowel = s => /[aeiouy]/.test(s);

const SUFFIXES = [
  [/^(.{2,})'s$/, s => s, plural],
  [/^(.{2,}s)'$/, s => s, ph => ph],
  [/^(.{2,}[^aeiou])ies$/, s => s + 'y', plural],
  [/^(.{2,}(?:s|x|z|ch|sh))es$/, s => known(s + 'e') || /([aeiou][sz]|[nrl]s)$/.test(s) ? s + 'e' : s, plural],
  [/^(.{2,}[^sui])s$/, s => s, plural],
  [/^(.{2,}[^aeiou])ied$/, s => s + 'y', past],
  [/^(.{2,}[^e])ed$/, restoreStem, past],
  [/^(.{2,})ing$/, restoreStem, ph => [...ph, 'IH', 'NG']],
  [/^(.{3,}[^aeiou])ily$/, s => s + 'y', ph => [...ph, 'L', 'IY']],
  [/^(.{3,})ly$/, s => s, ph => [...ph, ...(last(ph) === 'L' ? [] : ['L']), 'IY']],
  [/^(.{3,})ness$/, s => s.replace(/i$/, 'y'), ph => [...ph, 'N', 'AX', 'S']],
  [/^(.{3,})less$/, s => s, ph => [...ph, 'L', 'AX', 'S']],
  [/^(.{3,})ful$/, s => s, ph => [...ph, 'F', 'AX', 'L']],
  [/^(.{3,}[^aiou])ment$/, s => s, ph => [...ph, 'M', 'AX', 'N', 'T']],
];

// Returns { phonemes, source } where source is 'word list', 'rules' or 'word list + ending'.
export function pronounce(raw) {
  const word = raw.toLowerCase().replace(/\u2019/g, "'");
  const entry = FUNCTION_WORDS.get(word) ?? EXCEPTIONS.get(word) ?? (word.length === 1 ? LETTERS.get(word) : null);
  if (entry) return { phonemes: [...entry], source: 'word list' };
  for (const [re, toStem, add] of SUFFIXES) {
    const m = re.exec(word);
    if (!m || !hasVowel(m[1])) continue;
    const stem = pronounce(toStem(m[1]));
    return { phonemes: add(stem.phonemes), source: stem.source === 'rules' ? 'rules' : 'word list + ending' };
  }
  return { phonemes: assignStress(word, applyRules(word)), source: 'rules' };
}

// ------------------------------------------------------------------ numbers

const ONES = ('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen ' +
  'fifteen sixteen seventeen eighteen nineteen').split(' ');
const TENS = ',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');
const SCALES = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']];

export function cardinal(n) {
  if (n < 20) return [ONES[n]];
  if (n < 100) return [TENS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])];
  const [size, name] = SCALES.find(([s]) => n >= s);
  return [...cardinal(Math.floor(n / size)), name, ...(n % size ? cardinal(n % size) : [])];
}

const ORDINALS = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
export function ordinal(n) {
  const w = cardinal(n);
  const end = w.pop();
  return [...w, ORDINALS[end] ?? (end.endsWith('y') ? end.slice(0, -1) + 'ieth' : end + 'th')];
}

const digits = s => [...s].map(d => ONES[+d]);

function year(n) {
  const hi = Math.floor(n / 100), lo = n % 100;
  if (lo === 0) return [...cardinal(hi), 'hundred'];
  return [...cardinal(hi), ...(lo < 10 ? ['oh', ONES[lo]] : cardinal(lo))];
}

function number(str) {
  const plain = str.replace(/,/g, '');
  const [whole, frac] = plain.split('.');
  let words;
  if (whole.length > 15 || (whole.length > 1 && whole[0] === '0')) words = digits(whole);
  else if (/^1[1-9]\d\d$/.test(str)) words = year(+whole); // 1984, but not 1,984
  else words = cardinal(+whole);
  return frac ? [...words, 'point', ...digits(frac)] : words;
}

// ------------------------------------------------------------------ text -> tokens

const SYMBOLS = { '&': 'and', '+': 'plus', '=': 'equals', '%': 'percent', '@': 'at', '°': 'degrees' };
const isSpelled = w => w.length > 1 && /^[A-Z]+$/.test(w) && (SPELLED.has(w) || (w.length <= 6 && !/[AEIOUY]/.test(w)));

const TOKEN = new RegExp([
  /(?<money>\$\d[\d,]*(?:\.\d\d)?)/, /(?<time>\b\d{1,2}:\d\d\b)/, /(?<ord>\b\d+(?:st|nd|rd|th)\b)/,
  /(?<num>(?:(?<![\w.)])[-−])?\d+(?:,\d{3})*(?:\.\d+)?)/, /(?<abbr>\b(?:mr|mrs|ms|dr|st|vs|etc|e\.g|i\.e)\.)/,
  /(?<word>\p{L}+(?:['’]\p{L}+)*['’]?)/, /(?<sym>[&+=%@°])/, /(?<end>[.!?…]+)/, /(?<comma>[,;:()\n]|\s[-–]+\s|—)/,
].map(r => r.source).join('|'), 'giu');

export function textToTokens(text) {
  const out = [];
  const say = (...words) => words.forEach(w => out.push({ word: w, ...pronounce(w) }));
  const punct = p => { if (out.length && !out.at(-1).punct) out.push({ punct: p }); else if (out.length && p !== ',') out.at(-1).punct = p; };
  text = text.replace(/\n\s*\n/g, '. ');
  for (const { 0: s, groups: g, index } of text.matchAll(TOKEN)) {
    if (g.money) {
      const [d, c] = s.slice(1).replace(/,/g, '').split('.');
      if (+d || !c) say(...cardinal(+d), +d === 1 ? 'dollar' : 'dollars');
      if (c && +c) say(...(+d ? ['and'] : []), ...cardinal(+c), +c === 1 ? 'cent' : 'cents');
    } else if (g.time) {
      const [h, m] = s.split(':').map(Number);
      say(...cardinal(h), ...(m === 0 ? [] : m < 10 ? ['oh', ONES[m]] : cardinal(m)));
    } else if (g.ord) say(...ordinal(parseInt(s, 10)));
    else if (g.num) {
      const neg = /^[-−]/.test(s);
      say(...(neg ? ['minus'] : []), ...number(neg ? s.slice(1) : s));
    } else if (g.abbr) {
      say(...ABBREVIATIONS[s.toLowerCase()].split(' '));
      if (/^\s*$/.test(text.slice(index + s.length))) punct('.');
    } else if (g.word) {
      let w = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'");
      if (!/s'$/i.test(w)) w = w.replace(/'$/, '');
      if (isSpelled(w)) for (const c of w.toLowerCase()) out.push({ word: c, phonemes: [...LETTERS.get(c)], source: 'letter' });
      else if (/[a-z]/i.test(w)) say(w.toLowerCase());
    } else if (g.sym) say(SYMBOLS[s]);
    else if (g.end) punct(s.includes('?') ? '?' : s.includes('!') ? '!' : '.');
    else punct(',');
  }
  connect(out);
  return out.filter(t => t.punct || t.phonemes.length);
}

// Adjustments that depend on neighbouring words.
function connect(tokens) {
  tokens.forEach((t, i) => {
    if (t.punct) return;
    const next = tokens[i + 1];
    const beforeVowel = next?.phonemes && isVowelPh(next.phonemes[0]);
    if (t.word === 'the' && beforeVowel) t.phonemes = ['DH', 'IY'];
    if (t.word === 'to' && next?.phonemes && !beforeVowel) t.phonemes = ['T', 'AX'];
    if (t.word === 'a' && !next?.phonemes) t.phonemes = ['EY1'];
  });
  // A phrase made only of little words still needs one of them stressed: "Who are you?"
  let start = 0;
  for (let i = 0; i <= tokens.length; i++) {
    if (i < tokens.length && !tokens[i].punct) continue;
    const phrase = tokens.slice(start, i);
    if (phrase.length && !phrase.some(t => t.phonemes.some(p => p.endsWith('1')))) {
      const t = phrase.at(-1);
      const k = t.phonemes.findLastIndex(isVowelPh);
      if (k >= 0) t.phonemes[k] = t.phonemes[k].replace(/\d?$/, '1').replace('AX1', 'AH1');
    }
    start = i + 1;
  }
}

// ------------------------------------------------------------------ the editable phoneme line

export const formatPhonemes = tokens => tokens.map((t, i) =>
  t.punct ?? t.phonemes.join(' ') + (tokens[i + 1] && !tokens[i + 1].punct ? ' /' : '')).join(' ');

const ALIASES = { IX: 'IH', AXR: 'ER', H: 'HH', HV: 'HH', NX: 'NG', EL: 'AX L', EM: 'AX M', EN: 'AX N' };

// Returns { tokens, errors }; errors lists anything that isn't a phoneme.
export function parsePhonemes(line) {
  const tokens = [], errors = [];
  let word = [];
  const flush = () => { if (word.length) tokens.push({ word: '', phonemes: word }); word = []; };
  for (const raw of line.toUpperCase().match(/[A-Z]+\d?|[/|]|[.,?!]|[^\s]/g) ?? []) {
    if (/^[/|]$/.test(raw)) flush();
    else if (/^[.,?!]$/.test(raw)) { flush(); if (tokens.length && !tokens.at(-1).punct) tokens.push({ punct: raw }); }
    else {
      const [, name, digit] = /^([A-Z]*)(\d?)$/.exec(raw) ?? [, raw, ''];
      const parts = (ALIASES[name] ?? name).split(' ');
      if (!parts.every(p => PHONES[p]) || digit > '2' || (digit && !isVowelPh(parts[0]))) { errors.push(raw); continue; }
      word.push(...parts.map(p => isVowelPh(p) && digit > '0' ? p + digit : p));
    }
  }
  flush();
  return { tokens, errors };
}
