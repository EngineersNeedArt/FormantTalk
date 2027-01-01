// The phoneme tables: everything the synthesizer knows about English sounds.
//
// Vowel formants are the adult-male averages of Peterson & Barney (1952), "Control Methods Used in
// a Study of the Vowels". The consonant loci, durations and noise shapes are rounded, typical
// acoustic-phonetics values chosen for this project and adjusted by measurement; they aren't
// copied from another synthesizer.
//
// Common fields
//   type     vowel | glide | nasal | stop | fric | affr | asp | flap
//   dur,min  typical and shortest durations, ms (for stops: the silent closure only)
//   f        [F1, F2, F3] target in Hz.  f2: where a diphthong ends up
//   av       voicing level, 0..1
// Consonants
//   locus    where the formants point at the edge of the consonant
//   k        how far each formant at that edge is pulled toward the neighbouring vowel (0..1)
//   ramp     ms the neighbouring vowel takes to travel from that edge to its own target
//   ramp1    the same for F1 alone, which moves faster
//   tilt     low-pass on the voice, Hz: dulls sounds made with the mouth closed
//   noise    shape of the hiss: [freq, bandwidth, gain] x 2, then a flat broadband gain
//   af       hiss level
// Stops
//   voiced, burst (ms), vot (ms of breath after the burst when stressed)

export const PHONES = {
  // Steady vowels
  IY: { type: 'vowel', dur: 155, min: 60, f: [270, 2290, 3010], av: 1.25, ex: 'beet' },
  IH: { type: 'vowel', dur: 130, min: 45, f: [390, 1990, 2550], av: 1.1, ex: 'bit' },
  EH: { type: 'vowel', dur: 150, min: 65, f: [530, 1840, 2480], av: 1, ex: 'bet' },
  AE: { type: 'vowel', dur: 215, min: 85, f: [660, 1720, 2410], av: 0.95, ex: 'bat' },
  AA: { type: 'vowel', dur: 225, min: 95, f: [730, 1090, 2440], av: 0.8, ex: 'pot' },
  AO: { type: 'vowel', dur: 225, min: 95, f: [570, 840, 2410], av: 0.85, ex: 'bought' },
  AH: { type: 'vowel', dur: 145, min: 60, f: [640, 1190, 2390], av: 0.9, ex: 'but' },
  AX: { type: 'vowel', dur: 95, min: 45, f: [500, 1400, 2400], av: 0.95, ex: 'about' },
  UH: { type: 'vowel', dur: 155, min: 60, f: [440, 1020, 2240], av: 1, ex: 'book' },
  UW: { type: 'vowel', dur: 190, min: 70, f: [300, 870, 2240], av: 1.25, ex: 'boot' },
  ER: { type: 'vowel', dur: 180, min: 75, f: [490, 1350, 1690], av: 0.9, ex: 'bird' },
  // Diphthongs glide from f to f2
  EY: { type: 'vowel', dur: 190, min: 80, f: [480, 1950, 2530], f2: [310, 2230, 2850], av: 1.1, ex: 'bait' },
  AY: { type: 'vowel', dur: 245, min: 125, f: [710, 1150, 2430], f2: [360, 2050, 2600], av: 0.9, ex: 'bite' },
  OY: { type: 'vowel', dur: 270, min: 140, f: [530, 820, 2380], f2: [360, 1980, 2550], av: 0.95, ex: 'boy' },
  AW: { type: 'vowel', dur: 255, min: 115, f: [720, 1250, 2430], f2: [400, 900, 2300], av: 0.85, ex: 'bout' },
  OW: { type: 'vowel', dur: 215, min: 85, f: [530, 980, 2380], f2: [370, 800, 2280], av: 1, ex: 'boat' },

  // Glides and liquids
  W: { type: 'glide', dur: 75, min: 55, f: [300, 650, 2200], k: [0.1, 0.12, 0.3], ramp: 65, av: 0.85, ex: 'wet' },
  WH: { type: 'glide', dur: 80, min: 60, f: [310, 680, 2200], k: [0.1, 0.12, 0.3], ramp: 65, av: 0.55, ah: 0.25, ex: 'which' },
  Y: { type: 'glide', dur: 75, min: 45, f: [270, 2250, 2950], k: [0.1, 0.12, 0.3], ramp: 65, av: 0.9, ex: 'yet' },
  R: { type: 'glide', dur: 75, min: 40, f: [350, 1100, 1480], k: [0.15, 0.15, 0.1], ramp: 65, av: 0.85, ex: 'red' },
  L: { type: 'glide', dur: 75, min: 45, f: [350, 1050, 2750], k: [0.2, 0.25, 0.4], ramp: 35, av: 0.75, ex: 'let' },

  // Nasals
  M: { type: 'nasal', dur: 75, min: 55, locus: [280, 850, 2150], k: [0.1, 0.45, 0.4], ramp: 40, ramp1: 8, tilt: 900, av: 0.75, ex: 'met' },
  N: { type: 'nasal', dur: 65, min: 40, locus: [280, 1750, 2650], k: [0.1, 0.35, 0.3], ramp: 45, ramp1: 8, tilt: 900, av: 0.75, ex: 'net' },
  NG: { type: 'nasal', dur: 85, min: 60, locus: [280, 2100, 2500], k: [0.1, 0.4, 0.3], ramp: 55, ramp1: 8, tilt: 900, av: 0.75, ex: 'sing' },

  // Stops. Burst noise for K and G follows the next vowel; see prosody.js.
  P: { type: 'stop', dur: 85, min: 50, locus: [240, 750, 2150], k: [0.1, 0.65, 0.5], ramp: 40, ramp1: 25, burst: 8, vot: 48, noise: [900, 900, 1, 2200, 1500, 0.4, 0.15], af: 0.35, ex: 'pet' },
  B: { type: 'stop', voiced: true, dur: 75, min: 50, locus: [220, 750, 2150], k: [0.1, 0.65, 0.5], ramp: 40, ramp1: 25, burst: 7, vot: 0, noise: [900, 900, 1, 2200, 1500, 0.4, 0.15], af: 0.45, ex: 'bet' },
  T: { type: 'stop', dur: 65, min: 40, locus: [240, 1800, 2700], k: [0.1, 0.4, 0.4], ramp: 50, ramp1: 25, burst: 14, vot: 50, noise: [3900, 1100, 1, 6200, 2200, 0.7, 0.12], af: 0.75, ex: 'ten' },
  D: { type: 'stop', voiced: true, dur: 60, min: 40, locus: [220, 1800, 2700], k: [0.1, 0.4, 0.4], ramp: 50, ramp1: 25, burst: 9, vot: 3, noise: [3700, 1100, 1, 6000, 2200, 0.6, 0.12], af: 0.75, ex: 'den' },
  K: { type: 'stop', dur: 70, min: 45, locus: [240, 2300, 2500], k: [0.1, 0.45, 0.4], ramp: 55, ramp1: 25, burst: 20, vot: 52, noise: [2000, 500, 1, 4500, 1500, 0.15, 0.03], af: 0.8, ex: 'kit' },
  G: { type: 'stop', voiced: true, dur: 65, min: 45, locus: [220, 2300, 2500], k: [0.1, 0.45, 0.4], ramp: 55, ramp1: 25, burst: 14, vot: 6, noise: [2000, 500, 1, 4500, 1500, 0.15, 0.03], af: 0.9, ex: 'get' },
  DX: { type: 'flap', dur: 28, min: 24, locus: [260, 1750, 2650], k: [0.25, 0.5, 0.5], ramp: 30, ramp1: 25, av: 0.3, ex: 'water (flapped T)' },

  // Fricatives
  F: { type: 'fric', dur: 100, min: 70, locus: [290, 950, 2150], k: [0.15, 0.55, 0.5], ramp: 40, ramp1: 25, av: 0, noise: [1500, 1600, 0.35, 7800, 4000, 1, 0.25], af: 0.2, ex: 'fit' },
  V: { type: 'fric', dur: 60, min: 42, locus: [270, 950, 2150], k: [0.15, 0.55, 0.5], ramp: 40, ramp1: 25, av: 0.22, noise: [1500, 1600, 0.35, 7800, 4000, 1, 0.25], af: 0.1, ex: 'vet' },
  TH: { type: 'fric', dur: 95, min: 65, locus: [290, 1400, 2600], k: [0.15, 0.45, 0.4], ramp: 45, ramp1: 25, av: 0, noise: [1700, 1500, 0.25, 6500, 3500, 1, 0.2], af: 0.17, ex: 'thin' },
  DH: { type: 'fric', dur: 52, min: 34, locus: [270, 1400, 2600], k: [0.15, 0.45, 0.4], ramp: 45, ramp1: 25, av: 0.25, noise: [1700, 1500, 0.25, 6500, 3500, 1, 0.2], af: 0.15, ex: 'then' },
  S: { type: 'fric', dur: 105, min: 65, locus: [290, 1700, 2600], k: [0.15, 0.4, 0.4], ramp: 45, ramp1: 25, av: 0, noise: [4900, 900, 0.9, 7000, 1900, 1, 0.03], af: 0.4, ex: 'set' },
  Z: { type: 'fric', dur: 75, min: 45, locus: [270, 1700, 2600], k: [0.15, 0.4, 0.4], ramp: 45, ramp1: 25, av: 0.2, noise: [4900, 900, 0.9, 7000, 1900, 1, 0.03], af: 0.25, ex: 'zoo' },
  SH: { type: 'fric', dur: 110, min: 75, locus: [290, 1900, 2600], k: [0.15, 0.35, 0.3], ramp: 50, ramp1: 25, av: 0, noise: [2700, 500, 1, 4600, 1500, 0.55, 0.03], af: 0.48, ex: 'ship' },
  ZH: { type: 'fric', dur: 75, min: 50, locus: [270, 1900, 2600], k: [0.15, 0.35, 0.3], ramp: 50, ramp1: 25, av: 0.25, noise: [2700, 500, 1, 4600, 1500, 0.55, 0.03], af: 0.27, ex: 'measure' },
  HH: { type: 'asp', dur: 65, min: 40, locus: [500, 1450, 2450], k: [1, 1, 1], ramp: 15, ah: 0.6, ex: 'hat' },

  // Affricates: a stop closure, then a fricative
  CH: { type: 'affr', dur: 60, min: 40, hiss: 75, locus: [250, 1900, 2600], k: [0.1, 0.35, 0.3], ramp: 50, ramp1: 25, noise: [2900, 600, 1, 4700, 1500, 0.6, 0.04], af: 0.55, ex: 'chin' },
  JH: { type: 'affr', voiced: true, dur: 50, min: 35, hiss: 60, locus: [230, 1900, 2600], k: [0.1, 0.35, 0.3], ramp: 50, ramp1: 25, av: 0, noise: [2900, 600, 1, 4700, 1500, 0.6, 0.04], af: 0.65, ex: 'gin' },
};

// "AE1" -> "AE"
export const bare = p => p.replace(/\d$/, '');
export const isVowelPh = p => !!p && PHONES[bare(p)]?.type === 'vowel';
