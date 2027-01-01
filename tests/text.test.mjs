// Text -> phonemes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { textToTokens, formatPhonemes, parsePhonemes, pronounce, applyRules, cardinal, ordinal } from '../js/text.js';
import { EXCEPTIONS, FUNCTION_WORDS, LETTERS } from '../js/words.js';
import { PHONES, bare } from '../js/phonemes.js';

const say = w => pronounce(w).phonemes.join(' ');
const words = t => textToTokens(t).map(x => x.punct ?? x.word).join(' ');
const check = (table, fn) => { for (const [input, want] of Object.entries(table)) assert.equal(fn(input), want, input); };

test('letter-to-sound rules', () => check({
  ship: 'SH IH P', night: 'N AY T', cake: 'K EY K', phone: 'F OW N', knee: 'N IY', write: 'R AY T',
  pitch: 'P IH CH', bridge: 'B R IH JH', cent: 'S EH N T', queen: 'K W IY N', box: 'B AA K S', byte: 'B AY T', butter: 'B AH T ER',
}, w => applyRules(w).join(' ')));

test('stress', () => check({
  computer: 'K AX M P Y UW1 T ER', information: 'IH N F ER M EY1 SH AX N', electricity: 'EH2 L AX K T R IH1 S IH T IY',
  garden: 'G AA1 R D AX N', explain: 'IH K S P L EY1 N', photography: 'F AX T AA1 G R AX F IY', volunteer: 'V AA2 L AX N T IH1 R',
  calculator: 'K AE1 L K Y UW L EY2 T ER', potato: 'P AX T EY1 T OW',
}, say));

test('endings', () => check({
  cats: 'K AE1 T S', dogs: 'D AO1 G Z', boxes: 'B AA1 K S AX Z', babies: 'B EY1 B IY Z', nurses: 'N ER1 S AX Z', "john's": 'JH AA1 N Z',
  talked: 'T AO1 K T', needed: 'N IY1 D IH D', played: 'P L EY1 D', stopped: 'S T AA1 P T',
  making: 'M EY1 K IH NG', running: 'R AH1 N IH NG', talking: 'T AO1 K IH NG', using: 'Y UW1 Z IH NG',
  thing: 'TH IH1 NG', quickly: 'K W IH1 K L IY', bus: 'B AH1 S',
}, say));

test('numbers', () => {
  check({ 0: 'zero', 17: 'seventeen', 42: 'forty two', 305: 'three hundred five', 1000000: 'one million', 12345: 'twelve thousand three hundred forty five' }, n => cardinal(+n).join(' '));
  check({ 1: 'first', 20: 'twentieth', 21: 'twenty first', 9: 'ninth', 100: 'one hundredth' }, n => ordinal(+n).join(' '));
  check({
    'In 1984': 'in nineteen eighty four', '1,984': 'one thousand nine hundred eighty four', '1905': 'nineteen oh five',
    '3.14': 'three point one four', '0256': 'zero two five six', '-5': 'minus five', '$2.50': 'two dollars and fifty cents',
    '$1': 'one dollar', '3:05': 'three oh five', '7:00': 'seven', 'the 3rd': 'the third', '50%': 'fifty percent',
    '10-20': 'ten twenty',
  }, words);
});

test('punctuation and abbreviations', () => check({
  'Hello, world.': 'hello , world .', 'Really?!': 'really ?', 'Wait... what': 'wait . what', 'Dr. Smith': 'doctor smith',
  'the IBM PC': 'the i b m p c', 'well-known': 'well known', '“It’s fine”': "it's fine", 'café': 'cafe', '': '', '?!': '',
}, words));

test('little words adapt to their neighbours', () => {
  assert.equal(formatPhonemes(textToTokens('the apple')), 'DH IY / AE1 P AX L');
  assert.equal(formatPhonemes(textToTokens('the dog')), 'DH AX / D AO1 G');
  assert.match(formatPhonemes(textToTokens('Who are you?')), /Y UW1 \?$/); // something must be stressed
});

test('phoneme input', () => {
  const line = 'HH AX L OW1 / W ER1 L D .';
  const { tokens, errors } = parsePhonemes(line);
  assert.deepEqual(errors, []);
  assert.equal(formatPhonemes(tokens), line);
  assert.equal(formatPhonemes(parsePhonemes('hh ax l ow1').tokens), 'HH AX L OW1');
  assert.deepEqual(parsePhonemes('HH QQ T1 OW7 constructor').errors, ['QQ', 'T1', 'OW7', 'CONSTRUCTOR']);
});

test('text survives the trip through the phoneme line', () => {
  for (const t of ['Hello, I am a talking computer.', 'Is it 3:30? No!', 'USA, 21st; (really)']) {
    const line = formatPhonemes(textToTokens(t));
    const back = parsePhonemes(line);
    assert.deepEqual(back.errors, []);
    assert.equal(formatPhonemes(back.tokens), line);
  }
});

test('every word-list entry uses real phonemes, with one main stress', () => {
  for (const [name, list] of Object.entries({ EXCEPTIONS, FUNCTION_WORDS, LETTERS })) for (const [w, ph] of list) {
    assert.ok(ph.length && ph.every(p => PHONES[bare(p)]), `${w}: ${ph}`);
    assert.equal(ph.filter(p => p.endsWith('1')).length, name === 'FUNCTION_WORDS' ? 0 : 1, w);
  }
});
