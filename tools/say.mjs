// Speaks from the command line, or writes a WAV file.
//   node tools/say.mjs "Hello, I am a computer."            (plays with afplay on macOS)
//   node tools/say.mjs --out hello.wav --rate 0.9 --pitch 90 "Hello"
//   node tools/say.mjs --phonemes "HH AX L OW1 / W ER1 L D ."
import { writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { textToTokens, parsePhonemes, formatPhonemes } from '../js/text.js';
import { synthesize, wavBytes } from '../js/synth.js';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string' }, rate: { type: 'string', default: '1' }, pitch: { type: 'string', default: '110' },
    intonation: { type: 'string', default: '1' }, 'eight-bit': { type: 'boolean' }, phonemes: { type: 'boolean' }, show: { type: 'boolean' },
  },
});
const input = positionals.join(' ');
const { tokens, errors } = o.phonemes ? parsePhonemes(input) : { tokens: textToTokens(input), errors: [] };
if (errors.length) console.error(`Not phonemes, skipped: ${errors.join(' ')}`);
if (!tokens.length) { console.error('Nothing to say.'); process.exit(1); }
if (o.show) console.log(formatPhonemes(tokens));
const { data } = synthesize(tokens, { rate: +o.rate, pitch: +o.pitch, intonation: +o.intonation, eightBit: o['eight-bit'] });
if (o.out) writeFileSync(o.out, wavBytes(data));
else {
  const dir = mkdtempSync(join(tmpdir(), 'formanttalk-'));
  const file = join(dir, 'speech.wav');
  writeFileSync(file, wavBytes(data));
  try { execFileSync('afplay', [file]); } finally { rmSync(dir, { recursive: true }); }
}
