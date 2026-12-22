// "sonatina (endless)" - a classical piano sonata in the style of Mozart that never ends
// A singing right hand full of runs, turns and trills over a busy left hand, with chromatic
// chords (borrowed dominants, diminished sevenths, the augmented sixth), a stormy theme in
// C minor, a theme where the hands answer each other, and a development that sequences
// through keys. Every 16 bars it picks a theme (so you usually hear it twice, like the repeats
// in a sonata) and a key, and every 8 bars how it's played (dolce, alberti or brillante).
// Its twelve themes come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(120 / 4) // 120 beats a minute, 4 beats a bar

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// ---------- THE THEMES ----------
// Each theme is 8 bars, written in C (major or minor):  < bar1 bar2 ... bar8 >
//   tune:   the right hand, 16 steps a bar (sixteenth notes). ~ is a rest, @4 holds a note for
//           four steps (a quarter note), [c5,e5] plays two notes at once, [a | b] picks a or b
//           at random (that's how the cadences sometimes get a trill). Each bar adds up to 16.
//   chords: the harmony, one chord per bar or [two] or [four] in a bar (see CHORDS below).
//   left:   (optional) the left hand written out note by note, for a theme where the hands
//           answer each other. Without it the left hand plays a pattern on the chords.
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
const themes = [
  // set 1
  { name: 'allegro', set: 1, weight: 4,
    chords: 'C [G65 C] [Fc C] [Dm6 D7 G@2] C [F F#o7] [C64 G7] C',
    tune: '<[c5@6 e5@2 g5@4 c6@2 b5 c6] [d6@4 b5 a5 g5 f5 e5@4 c5@2 e5@2]' +
          ' [a5@4 c6 a5 g5 f5 e5@2 g5@2 c6@2 e5@2] [f5 e5 d5 e5 f#5 g5 a5 f#5 g5@4 ~@4]' +
          ' [c5@6 e5@2 g5@4 c6@2 b5 c6 | e5@6 g5@2 c6@4 e6@2 d6 c6]' +
          ' [a5@4 g5 f5 e5 d5 c6@2 a5@2 f#5@2 a5@2]' +
          ' [g5 e5 c5 e5 g5 c6 e6 c6 d6 c6 b5 a5 g5 f5 e5 d5 | g5@4 e5@2 c5@2 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5]' +
          ' [c6@2 g5 e5 c5@2 g4@2 c5@2 ~@6]>' },
  { name: 'cantabile', set: 1, weight: 3,
    chords: 'C G7 [Am Dm6] [C64 G] C [F Ger] [C64 G7] C',
    tune: '<[g5@6 a5 g5 f#5 g5 a5 g5 e6@4] [d6@6 c6 b5 c6@2 b5 a5 g5@4]' +
          ' [c6@4 e6 c6 b5 a5 f5@4 d6@4] [c6@2 b5 a5 g5 e5 g5 c6 b5@8]' +
          ' [g5@6 a5 g5 f#5 g5 a5 g5 c6@4] [a5@4 c6 a5 f5 a5 ab5@4 f#5@4]' +
          ' [g5@4 e6@2 c6 a5 g5 a5 g5 f#5 g5@2 f5 d5 | g5@4 e6@2 c6 a5 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5]' +
          ' [c5@2 e5 g5 c6@2 e5@2 c5@2 ~@6]>' },
  { name: 'grazioso', set: 1, weight: 3,
    chords: 'C [Dm G7] [C Am] [D7 G] [C E7] [Am F] [C64 G7] C',
    tune: '<[e5@4 g5@2 e5@2 c6@4 g5@4] [f5@2 a5@2 d6@4 d6 c6 b5 a5 g5@2 f5@2]' +
          ' [e5@2 g5@2 c6@4 c6 b5 a5 g#5 a5@4] [f#5@2 a5@2 c6@2 a5@2 g5@4 ~@4 | f#5@2 a5@2 c6@2 a5@2 b5 a5 g5 f#5 g5@4]' +
          ' [e5@4 g5@2 e5@2 d6@4 b5@2 g#5@2] [a5 g#5 a5 b5 c6@4 f6@2 c6@2 a5@2 f5@2]' +
          ' [e5@2 c6@2 e6@4 d6 c6 b5 a5 g5 f5 e5 d5 | e5@2 c6@2 g5@4 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5] [c5@2 e5 g5 c6@4 ~@8]>' },
  { name: 'scherzando', set: 1, weight: 2,
    chords: 'C G7 C [F G7] [C Am] [Dm6 G7] [C64 G7] C',
    tune: '<[g5 ~ e5 ~ c5 ~ e5 ~ g5 ~ c6 ~ ~@4] [f5 ~ d5 ~ b4 ~ d5 ~ f5 ~ b5 ~ ~@4]' +
          ' [c6 b5 c6 d6 e6 ~ c6 ~ g5 ~ e5 ~ c5@4] [a5 g5 f5 a5 c6@4 b5 a5 g5 f5 d5@4]' +
          ' [e5 g5 c6 e6 ~@4 e6 c6 a5 e5 ~@4] [f5 a5 d6 f6 ~@4 f6 d6 b5 g5 ~@4]' +
          ' [e6@4 d6@2 c6 b5 c6@2 b5 a5 g5 f5 e5 d5 | g5@4 e6@2 c6 a5 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5] [c6 ~ g5 ~ e5 ~ c5 ~ ~@8]>' },
  // set 2
  { name: 'dialogue', set: 2, weight: 3,
    chords: 'C G7 [C C6] [Dm6 G] C [F D7] [C64 G7] C',
    tune: '<[e5 f5 g5 e5 c6@4 ~@8] [f5 g5 a5 f5 d6@4 ~@8]' +
          ' [g5 f5 e5 d5 c5@2 e5@2 g5 f5 e5 d5 c5@2 e5@2] [d5 e5 f5 a5 d6@4 b5@4 ~@4]' +
          ' [c6 b5 c6 g5 e5@4 ~@8] [a5 g5 f5 a5 c6@4 ~@4 c6 a5 f#5 a5]' +
          ' [g5@4 e6@2 c6 g5 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5] [c5@2 e5 g5 c6@2 ~@10]>',
    left: '<[c3@2 [e3,g3]@2 ~@4 e3 f3 g3 e3 c4@4] [g2@2 [b2,f3]@2 ~@4 d3 e3 f3 d3 b3@4]' +
          ' [c3@2 [e3,g3]@2 c3@2 [e3,g3]@2 e3@2 [g3,c4]@2 e3@2 [g3,c4]@2]' +
          ' [f2@2 [a2,d3]@2 f2@2 [a2,d3]@2 g2@4 ~@2 d3 b2]' +
          ' [c3@2 [e3,g3]@2 ~@4 c4 b3 c4 g3 e3@4] [f2@2 [a2,c3]@2 a2 g2 f2 a2 f#2@2 [a2,c3,d3]@2 ~@4]' +
          ' [g2@2 [c3,e3]@2 g2@2 [c3,e3]@2 g2@2 [b2,f3]@2 g2@2 [b2,f3]@2] [[c3,e3,g3]@4 [g2,g3]@4 c3@4 ~@4]>' },
  { name: 'rondo', set: 2, weight: 3,
    chords: 'C G7 [C Am] [D7 G] C [F Fm] [C64 G7] C',
    tune: '<[e5 d#5 e5@2 g5@2 e5@2 c6 b5 c6@2 g5@4] [f5 e5 f5@2 g5@2 f5@2 d6 c#6 d6@2 b5@4]' +
          ' [e6 d6 c6 b5 c6@2 g5@2 a5 g#5 a5 b5 c6@2 e5@2] [f#5 g5 a5 c6 a5@2 f#5@2 g5@4 ~@4]' +
          ' [e5 d#5 e5@2 g5@2 e5@2 c6 b5 c6@2 g5@4 | e5 d#5 e5 g5 c6 b5 c6 e6 e6 d#6 e6 c6 g5@4]' +
          ' [a5 g#5 a5 c6 f6@2 c6@2 ab5 g5 ab5 c6 f6@2 c6@2]' +
          ' [g5 c6 e6 c6 g5 e5 c5 e5 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5] [c5@2 g4@2 c5@2 ~@10]>' },
  { name: 'arietta', set: 2, weight: 3,
    chords: 'C Am Dm G7 [C E7] [Am A7] [Dm G7] C',
    tune: '<[e5@6 f5 d#5 e5 g5 c6 e6 c6@4] [c6@6 b5 g#5 a5 c6 e6 c6 a5@4]' +
          ' [f5@4 a5@4 d6@6 c6 b5] [b5@4 a5 g5 f5 a5 g5@4 ~@4 | b5@4 g5@4 d5@4 ~@4]' +
          ' [e5@4 g5@2 c6@2 b5@4 g#5@2 e5@2] [a5@4 c6@2 e6@2 g5@2 e5@2 c#5@2 e5@2]' +
          ' [d5 e5 f5 g5 a5@4 b5@4 a5 g5 f5 d5] [c5@4 e5 g5 c6@2 ~@8]>' },
  { name: 'tempesta', set: 2, weight: 2,
    chords: 'Cm Bo7 Cm G7 [Ab Fm] [Db G7] [Cm64 G7] Cm',
    tune: '<[c6 g5 eb5 g5 c6 g5 eb5 g5 c6 d6 eb6 d6 c6 bb5 ab5 g5] [ab5 f5 d5 f5 ab5 f5 d5 f5 b5@4 ab5@4]' +
          ' [g5 eb5 c5 eb5 g5 c6 eb6 c6 g5@8] [f5 d5 b4 d5 f5 d5 b4 d5 g5@4 ~@4]' +
          ' [c6 eb6 c6 ab5 eb5 ab5 c6 eb6 f6 c6 ab5 f5 c5 f5 ab5 c6] [db6@2 ab5@2 f5@2 db5@2 b4@2 d5@2 f5@2 g5@2]' +
          ' [g5@4 eb6@2 c6@2 f6 d6 b5 g5 f5 d5 b4 d5 | g5@2 eb6@2 c6@2 g5@2 [eb5 d5 eb5 d5 eb5 d5 eb5 d5 eb5 d5 eb5 d5]@6 c5 d5] [c5@4 g4@4 c4@4 ~@4]>' },
  // set 3
  { name: 'minore', set: 3, weight: 2,
    chords: 'Cm [Bo7 Cm] [Fm Ab] [Db G] Cm [Fm6 F#o7] [Cm64 G7] Cm',
    tune: '<[c5@2 eb5@2 g5@2 c6@2 eb6@6 d6 c6] [b5@4 ab5 g5 f5 ab5 g5@4 eb5@2 c5@2]' +
          ' [ab5@4 c6 ab5 g5 f5 eb5@4 ab5 c6 eb6 c6] [db6@4 ab5 f5 db5 f5 b4@4 d5 f5 g5@2]' +
          ' [c5@2 eb5@2 g5@2 c6@2 eb6@6 d6 c6 | c6@4 g5@2 eb5@2 c5@4 ~@2 g4 c5]' +
          ' [ab5@4 f5 ab5 c6 ab5 eb6@2 c6@2 a5@2 f#5@2]' +
          ' [g5@2 eb6@2 c6@2 g5@2 eb5 d5 eb5 d5 eb5 d5 c5 d5] [c5@2 g4@2 eb4@2 c4@2 ~@8]>' },
  { name: 'sviluppo', set: 3, weight: 2,
    chords: '[E7 Am] [A7 Dm] [D7 G] [G7 C] [C7 F] [Bo7 Cm] [Fm Ger] G',
    tune: '<[g#5 b5 d6 b5 g#5 b5 d6 b5 c6 a5 e5 a5 c6 a5 e5 a5]' +
          ' [g5 e5 c#5 e5 g5 e5 c#5 e5 f5 d5 a4 d5 f5 a5 d6 a5]' +
          ' [f#5 a5 c6 a5 f#5 a5 c6 a5 b5 g5 d5 g5 b5 g5 d5 g5]' +
          ' [f5 d5 b4 d5 f5 d5 b4 d5 e5 c5 g4 c5 e5 g5 c6 g5]' +
          ' [bb5 g5 e5 g5 bb5 g5 e5 g5 a5 f5 c5 f5 a5 c6 f6 c6]' +
          ' [ab5 f5 d5 f5 ab5 f5 d5 b4 c5 eb5 g5 c6 eb6 c6 g5 eb5]' +
          ' [ab5 f5 c5 f5 ab5 f5 c5 f5 ab5 c6 eb6 c6 f#5 ab5 c6 ab5]' +
          ' [g5 a5 b5 c6 d6 c6 b5 a5 g5 f5 d5 b4 g4@4]>' },
  { name: 'galante', set: 3, weight: 3,
    chords: 'C [G65 C] F [C6 G] [Am F] [C6 G7] [C64 G7] C',
    tune: '<[g5@6 e5 c5 g5@4 c6@4] [d6@4 b5 a5 g5 f5 e5@4 g5@4]' +
          ' [a5@6 b5 c6 f6@4 c6 a5 f5 a5] [g5@4 e5 f5 g5 a5 g5@4 ~@4 | g5@4 e5 f5 g5 c6 [b5 a5 b5 a5 b5 a5]@2 g5@2 ~@4]' +
          ' [c6@4 a5 b5 c6 e6 f6@4 c6 a5 g5 f5] [e5@4 g5 c6 e6 c6 b5@2 a5 g5 f5@4]' +
          ' [e5@4 g5@2 c6@2 [d6 c6 d6 c6 d6 c6 d6 c6 d6 c6 d6 c6]@6 b5 c6 | e5@4 g5@2 c6@2 b5 a5 g5 f5 e5 d5 g5@2] [c6@4 g5@2 e5@2 c5@4 ~@4]>' },
  { name: 'corrente', set: 3, weight: 3,
    chords: 'C [A7 Dm] [G7 C] [D7 G] [C C7] [F Fm] [C64 G7] C',
    tune: '<[c5 e5 g5 c6 e6 c6 g5 e5 c5 e5 g5 c6 e6 d6 c6 b5] [a5 c#6 e6 c#6 a5 g5 e5 c#5 d5 f5 a5 d6 f6 d6 a5 f5]' +
          ' [g5 b5 d6 b5 g5 f5 d5 b4 c5 e5 g5 c6 e6 c6 g5 e5] [f#5 a5 c6 a5 f#5 a5 d6 c6 b5@4 g5@4]' +
          ' [e6 d6 c6 b5 c6 g5 e5 g5 bb5 g5 e5 g5 bb5 c6 d6 bb5] [a5 c6 f6 c6 a5 f5 c5 f5 ab5 c6 f6 c6 ab5 f5 c5 ab4]' +
          ' [g5 c6 e6 c6 g5 e5 c5 e5 d5 f5 b5 d6 c6 b5 a5 b5 | g5 c6 e6 c6 g5 e5 c5 e5 [e5 d5 e5 d5 e5 d5 e5 d5 e5 d5 e5 d5]@6 c5 d5] [c6@2 g5@2 e5@2 c5@2 ~@8]>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 96

// ---------- CHORDS ----------
// The left hand's three notes for each chord, low to high (c3 is the C below middle C).
// The lowest note is the bass. 64, 6, 65 mean the chord is turned so another note is in the bass;
// o7 is a diminished seventh, Ger the "augmented sixth" that leans hard into the cadence.
const CHORDS = {
  C: 'c3 e3 g3', C6: 'e3 g3 c4', C64: 'g2 c3 e3', C7: 'e3 bb3 c4',
  Cm: 'c3 eb3 g3', Cm64: 'g2 c3 eb3', Db: 'f3 ab3 db4',
  Dm: 'd3 f3 a3', Dm6: 'f3 a3 d4', D7: 'f#2 c3 d3', E7: 'g#2 d3 e3',
  F: 'f3 a3 c4', Fc: 'c3 f3 a3', Fm: 'f3 ab3 c4', Fm6: 'ab2 c3 f3', 'F#o7': 'f#2 c3 eb3',
  G: 'b2 d3 g3', G7: 'g2 b2 f3', G65: 'b2 f3 g3',
  Ab: 'ab2 c3 eb3', Ger: 'ab2 c3 f#3', Am: 'a2 c3 e3', A7: 'c#3 g3 a3', Bo7: 'b2 f3 ab3',
}

// ---------- KEYS ----------
// Every 16 bars it picks one of these keys (half steps away from C): G (the dominant), C, E flat
// and F. The weights make C, home, come up most often, and G more often than the others.
const KEYS = [-5, 0, 3, 5]
const KEY_WEIGHTS = [2, 3, 1, 1]

// ---------- HOW IT'S PLAYED ----------
// Every 8 bars it picks one of these, by weight, so a repeat often comes back softer or louder:
//   dolce:     played gently, the left hand in eighth notes
//   alberti:   the left hand in running sixteenths, the Alberti bass and broken chords
//   brillante: played hard, sixteenths in the left hand and octaves in the bass
const ENERGY_WEIGHTS = { dolce: 2, alberti: 3, brillante: 2 }

// ---------- LEFT HAND PATTERNS ----------
// These count up the chord: 0 its bass, 1 the middle note, 2 the top note, 3 4 5 the same an
// octave up, 6 the bass an octave down. One is picked every 4 bars.
const dolceShapes = ['0 2 1 2 0 2 1 2', '0 [1,2] [1,2] [1,2] 0 [1,2] [1,2] [1,2]', '0 1 2 3 2 1 2 1']
const albertiShapes = ['0 2 1 2 0 2 1 2 0 2 1 2 0 2 1 2', '0 2 1 2 3 2 1 2 0 2 1 2 3 2 1 2',
                       '0 1 2 1 3 1 2 1 0 1 2 1 3 1 2 1']
const brillanteShapes = ['0 2 1 2 0 2 1 2 0 2 1 2 0 2 1 2', '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1',
                         '0 3 1 3 2 3 1 3 0 3 1 3 2 3 1 3']
// the last bar of every period: the chord, then a breath before the next one
const cadence = '[0,1,2]@12 ~@4'

// a swell over each 4-bar half (louder toward the third bar, easing off at the cadence)
const SWELL = [.82, .88, .95, .86, .84, .9, .97, .86]

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more themes, written the same way as the ones above: each borrows the chords of one of
// these hosts, and its tune is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'C major', steps: 16, beat: 4, chords: CHORDS, drop: ['left'],
  hosts: ['allegro', 'cantabile'],
}) ?? []))

// ======== the machinery below - no need to touch it to add themes ========

// a random whole number from 0 to n-1 that changes every `bars` bars, always on a bar line
// (salt keeps the different choices from moving together). It's worked out from the bar's
// number, so the same SEED always gives the same stream.
const dice = (k, salt) => {
  let h = Math.imul((k | 0) ^ Math.round(salt * 1000), 2654435761)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
// The page's controls (how much it varies, and holding a theme, key or part) reach the piece
// through motifEngine. Without the page, e.g. pasted into strudel.cc, it just plays by itself.
const steer = globalThis.motifEngine ?? { block: (k, bars) => Math.floor(k / bars), lock: (name, x) => x }
// The page's mixer reaches the piece through motifEngine too: layer('drums', x) tells it which
// layer a sound is in, so it can be turned up or down, muted or played on another instrument.
const layer = globalThis.motifEngine?.layer ?? ((name, x) => x)
// phrase: the fewest bars a choice may last when the page asks for lots of variety
const every = (bars, n, salt, phrase = 1) => signal(t => Math.floor(t)).segment(1)
  .fmap(k => Math.floor(dice(steer.block(k, bars, phrase), salt) * n))
const weighted = (weights, bars, salt, phrase) => {
  const bag = weights.flatMap((w, i) => Array(w).fill(i))
  return every(bars, bag.length, salt, phrase).fmap(i => bag[i])
}
const choice = (list, bars, salt) => every(bars, list.length, salt).pick(list.map(x => mini(x)))

// each chord as midi numbers: [bass, middle, top, the three an octave up, bass an octave down]
const PC = { c: 0, 'c#': 1, db: 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, gb: 6, g: 7, 'g#': 8, ab: 8, a: 9, bb: 10, b: 11 }
const midi = x => { const m = /^([a-g][#b]?)(\d)$/.exec(x); return PC[m[1]] + 12 * (Number(m[2]) + 1) }
const VOICE = {}
for (const [name, notes] of Object.entries(CHORDS)) {
  const [b, m, t] = notes.split(' ').map(midi)
  VOICE[name] = [b, m, t, b + 12, m + 12, t + 12, b - 12]
}

// the main themes: only the set that's on now gets picked from, and the sets take turns,
// one every SET_BARS bars (the Variety slider stretches that too, and Still stays on the set)
const SETS = [...new Set(themes.map(t => t.set ?? 1))]
const mainThemes = (bars, phrase) => signal(t => Math.floor(t)).segment(1).fmap(k => {
  const set = SETS[steer.block(k, SET_BARS, phrase) % SETS.length]
  const bag = themes.flatMap((t, i) => ((t.set ?? 1) === set ? Array(t.weight).fill(i) : []))
  return bag[Math.floor(dice(steer.block(k, bars, phrase), 0) * bag.length)]
})
const which = steer.lock('theme', mainThemes(16, 8), themes.map(t => t.name))
const tune = which.pick(themes.map(t => note(mini(t.tune))))
const harmony = which.pick(themes.map(t => mini('<' + t.chords + '>')))
const key = steer.lock('key', weighted(KEY_WEIGHTS, 16, 3.71, 8).fmap(i => KEYS[i]))
// the hands stay in the same part of the keyboard: in the higher keys they go down an octave
const tuneKey = key.fmap(k => (k >= 4 ? k - 12 : k))
const handKey = key.fmap(k => (k >= 3 ? k - 12 : k))
const energy = steer.lock('part', weighted(Object.values(ENERGY_WEIGHTS), 8, 9.13), Object.keys(ENERGY_WEIGHTS))

// turns steps up the chord into the notes of whatever chord is playing
const onChord = (shape) => note(shape.fmap(i => c => VOICE[c][i]).appLeft(harmony))
// the low octaves leave out anything under E1, so the bass never turns to rumble
const noRumble = x => x.filterValues(v => v.note >= 28)
// how loud each note is: the swell, the downbeat a little stronger than the beats, and the
// beats stronger than the quick notes between them, a little loose
const accent = t => { const f = t - Math.floor(t); return f < 1e-6 ? 1 : Math.abs(f * 4 - Math.round(f * 4)) < 1e-6 ? .95 : .88 }
const touch = (lo, hi) => signal(t => SWELL[((Math.floor(t) % 8) + 8) % 8] * accent(t)).mul(rand.range(lo, hi))
// the piano in a small hall
const piano = (x, sound) => x.s(sound).room(.38).roomsize(5)

// the right hand
const melody = (sound, g) => layer('melody', piano(tune.add(note(tuneKey)), sound)
  .velocity(touch(.92, 1)).clip(1.05).release(.35).gain(g))

// the left hand: written out for themes that have it, else a pattern for bars 1-7 and one
// chord on bar 8
const pattern = (shapes, salt, extra) => stack(
  onChord(choice(shapes, 4, salt)).mask('<1!7 0>'),
  onChord(mini(cadence.replace('[0,1,2]', '[0,1,2' + extra + ']'))).mask('<0!7 1>'),
)
const leftHand = (shapes, salt, sound, g, clip, extra = '') => layer('chords', piano(
  which.pick(themes.map(t => (t.left ? note(mini(t.left)) : pattern(shapes, salt, extra))))
    .add(note(handKey)).apply(noRumble), sound)
  .velocity(touch(.76, .86)).clip(clip).release(.3).gain(g))

// octaves on the first and third beat, low in the bass (not under a written-out left hand)
const octaveBass = (sound, g) => layer('bass', piano(which.pick(themes.map(t => (t.left ? silence
  : onChord(mini('6@8 6@8')).mask('<1!7 0>')))).add(note(handKey)).apply(noRumble), sound)
  .velocity(touch(.8, .9)).clip(1).release(.35).gain(g))

const dolce = stack(
  melody('piano_soft', .7),
  leftHand(dolceShapes, .29, 'piano_soft', .38, 1.1),
).lpf(2800)

const alberti = stack(
  melody('piano', .72),
  leftHand(albertiShapes, .53, 'piano', .32, 1.2),
).lpf(4400)

const brillante = stack(
  melody('piano_loud', .76),
  leftHand(brillanteShapes, .87, 'piano_loud', .27, 1.2, ',6'),
  octaveBass('piano_loud', .32),
).lpf(6000)

energy.pick([dolce, alberti, brillante]).early(SEED * SET_BARS)
