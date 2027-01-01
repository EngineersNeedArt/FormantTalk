# FormantTalk

Type English, hear a 1984-style computer voice. It's written in the spirit of MacinTalk, and uses no
recorded sound: vowels, hisses and pops are all calculated.

**Try it: <https://engineersneedart.com/FormantTalk/>**

It isn't a clone. No code or tables come from MacinTalk or S.A.M.

## Running it yourself

Plain JavaScript, no dependencies. Browsers won't load modules from `file://`, so serve the folder:

```bash
python3 -m http.server 8257 --bind 127.0.0.1
```

then open <http://127.0.0.1:8257/>. Or, from the command line (playback uses macOS's `afplay`):

```bash
node tools/say.mjs "Hello, I am a talking computer."
```

Options: `--rate 0.8`, `--pitch 90`, `--intonation 0`, `--eight-bit`, `--show` (print the phonemes),
`--out file.wav`, and `--phonemes "HH AX L OW1 / W ER1 L D ."` to skip the English stage.

Tests:

```bash
npm test
```

## How it works

Your voice is a buzz (the vocal folds) or a hiss (air through a gap), shaped by the mouth. The mouth
resonates at a few frequencies called **formants**, and the lowest two or three are enough to tell
"ee" from "ah". So a voice can be built from a pulse generator, a noise generator and some tunable
filters, which is small enough to fit on a floppy disk.

1. **Text to phonemes** (`js/text.js`). Numbers, money, times and abbreviations become words. Each
   word is looked up in a list of irregular ones (`js/words.js`). Otherwise endings such as *-ing* and
   *-ed* are peeled off and the rest goes through letter-to-sound rules (`js/nrl-rules.js`). Rules of
   thumb then choose the stressed syllable and weaken the vowels around it.
2. **Phonemes to targets** (`js/phonemes.js`). A table gives each sound its formants, loudness, hiss
   shape and length. Diphthongs have two sets of formants. Stops such as T are a silence, a burst
   of noise and a puff of breath.
3. **Making it flow** (`js/prosody.js`).
   - *Length:* stressed and phrase-final vowels stretch, weak ones shrink, and a vowel is longer
     before D than before T.
   - *Movement:* formants slide between sounds. Much of what you hear as B, D or G is the slide into
     the next vowel, so each consonant has a place its slides point to.
   - *Melody:* pitch drifts down through a phrase with a bump on each stressed word, then falls at a
     full stop, rises at a question mark, and stays up slightly at a comma. "Intonation" scales all
     of it, and zero is a true monotone.
4. **Sound** (`js/synth.js`). Glottal pulses and breath noise pass through a nasal filter and five
   resonators in a row. Hiss for S, F, T and so on goes through its own pair of filters. Output is
   22,050 Hz.

S.A.M. is described as adding three oscillators and restarting them at every glottal pulse. Filters
driven by pulses, used here, give a similar buzz and make the consonants easier to get right.

## Checking it without ears

This was built by an AI that can't hear it. In its place:

- `tests/audio.test.mjs` measures the rendered waveform: vowel formants by linear prediction, pitch by
  autocorrelation, noisiness of fricatives, silence before stops, levels and clipping.
- During development, macOS's on-device speech recogniser transcribed 60 sentences (many of them
  Harvard sentences) at three pitches. It got about 14% of words wrong. The Mac's own "Fred" voice,
  on the same sentences at its default pitch, got 32%. Several consonants were tuned against those
  sentences, so the comparison flatters this voice, and a recogniser isn't a person. It says the words
  are probably clear, not that the voice is pleasant.

The recogniser script isn't part of the project.

## Known rough edges

- Stress and pronunciation come from rules, so unusual words will sometimes be wrong. Fix one in the
  phoneme box, or for good in `js/words.js`.
- Words spelled alike but said differently (*read*, *live*, *wind*, *record*) always get one reading.
- Every question rises, including "where" and "why" questions, which people usually let fall.

## Sources

- Vowel formants: Peterson & Barney (1952), male averages, checked against
  [this copy of the table](https://www.cs.princeton.edu/courses/archive/spr99/cs325/formants.html).
  The schwa, diphthongs and consonants aren't in that table; their values are typical textbook figures,
  then adjusted.
- Letter-to-sound rules: Elovitz, Johnson, McHugh & Shore, NRL Report 7948 (1976), from the SP0256
  project, with additions marked `// +`.
- The length formula, `min + (typical - min) × factor`, is Klatt's (1979). The numbers are this project's.

## License

MIT; see `LICENSE`.
