// "sonatina (endless)" - a little classical piano sonata that never ends
// One clear tune in the right hand over light chords in the left, plain major and minor chords,
// and every 8 bars a question that stops on the V chord and an answer that comes home to I.
// Every 16 bars it picks a theme (so you usually hear it twice, like the repeats in a sonata),
// every 8 bars how it's played (dolce, alberti or brillante), and every 16 bars a key.
setcpm(112 / 4) // 112 beats a minute, 4 beats a bar

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// ---------- THE THEMES ----------
// Each theme is an 8-bar period, written in C major:  < bar1 bar2 ... bar8 >
//   tune:   the right hand, 8 steps a bar (eighth notes). ~ is a rest, @2 holds a note for two
//           steps, [a | b] picks a or b at random, which is how the cadences sometimes get a
//           trill ([e5 d5 e5 d5 ...]) or a turn. Each bar's steps should add up to 8.
//   chords: one chord per bar, or [two chords] for a bar that changes halfway.
//           Bar 4 always ends on V (the question), bars 7 and 8 are always I64 V7 to I (the answer).
//   weight: how often it gets picked compared with the others (bigger = more often).
const themes = [
  { name: 'allegro',   weight: 4, chords: 'I V65 I [ii6 V] I V65 [I64 V7] I',
    tune: '<[c5@4 e5 d5 c5 e5] [d5@4 f5 e5 d5 f5] [e5@2 g5@2 c6@2 g5@2]' +
          ' [a5 g5 f5 e5 d5@4 | a5 g5 f5 e5 [e5 d5 c#5 d5]@2 d5@2]' +
          ' [c5@4 e5 d5 c5 e5 | c6@4 g5 e5 c5 e5] [d5@4 f5 e5 d5 f5 | b5@4 g5 f5 d5 f5]' +
          ' [e5@2 g5@2 d5@4 | g5@2 e5@2 [e5 d5 e5 d5 e5 d5 c5 d5]@4] [c5@6 ~@2]>' },
  { name: 'aria',      weight: 3, chords: 'I IV [I V7] [I V] IVr I6 [ii6 V7] I',
    tune: '<[e5@3 f5 g5@2 e5@2] [a5@3 g5 f5@2 a5@2] [g5@2 e5@2 f5@2 d5@2]' +
          ' [c5@2 e5@2 d5@4 | c5@2 e5@2 [e5 d5 c#5 d5]@2 d5@2]' +
          ' [a5@4 c6 a5 f5 a5] [g5@4 e5 g5 c6 g5]' +
          ' [f5@2 a5 f5 e5@2 d5@2 | f5@2 a5 f5 [e5 d5 e5 d5 e5 d5 c5 d5]@4] [c5@2 g4@2 c5@2 ~@2]>' },
  { name: 'fanfare',   weight: 3, chords: 'I [I IV] [V7 I] [ii6 V] [I I6] [IV II] [I64 V7] I',
    tune: '<[g4 c5 e5 g5 c6@2 g5@2] [e5@2 c5@2 f5@2 a5@2] [g5 f5 d5 b4 c5@2 e5@2]' +
          ' [f5 e5 d5 c5 b4@4 | f5 e5 d5 c5 [c5 b4 a4 b4]@2 b4@2]' +
          ' [c6@2 g5@2 e5 g5 c6@2] [a5@2 f5@2 f#5@2 a5@2]' +
          ' [g5@2 e5@2 d5@4 | g5 e5 c5 e5 [e5 d5 e5 d5]@2 [c5 d5]@2] [c5 e5 g5 e5 c5@2 ~@2]>' },
  { name: 'shadow',    weight: 2, chords: 'vi III vi [ii6 V] I V65 [I64 V7] I',
    tune: '<[c5@2 e5@2 a5@3 g#5] [b5@2 g#5@2 e5@2 d5@2] [c5@2 e5@2 a5@2 c6@2] [d6 c6 b5 a5 g5@4]' +
          ' [e5@3 f5 g5@2 c6@2] [b5@3 a5 g5@2 f5@2]' +
          ' [e5@2 c5@2 [e5 d5 e5 d5 e5 d5 c5 d5]@4 | e5@2 g5@2 d5@4] [c5@6 ~@2]>' },
  { name: 'scales',    weight: 3, chords: 'I [V65 I] [IV V43] [I6 V] [vi ii] [II V] [I64 V7] I',
    tune: '<[c5 d5 e5 f5 g5@2 e5@2] [f5 d5 b4 d5 c5@2 e5@2] [a5 g5 f5 a5 g5 f5 d5 b4]' +
          ' [c5 e5 g5 c6 b5@4] [c6 b5 a5 e5 f5 e5 d5 a5] [f#5 a5 c6 a5 g5@2 b5@2]' +
          ' [c6@2 g5@2 [e5 d5 e5 d5 e5 d5 c5 d5]@4 | c6@2 e5@2 d5@4] [c5@2 e5 g5 c6@2 ~@2]>' },
  { name: 'pastorale', weight: 2, chords: 'I V65 vi [IV V] I [II V] [I64 V7] I',
    tune: '<[g5@6 a5 g5] [f5@4 d5@4] [e5@4 c6@2 a5@2] [a5@2 f5@2 d5@4 | c6@2 a5@2 g5@4]' +
          ' [g5@6 c6 b5] [a5@2 f#5@2 g5@4]' +
          ' [e5@2 c6@2 [e5 d5 e5 d5 e5 d5 c5 d5]@4 | g5@2 e5@2 d5@4] [c5@6 ~@2]>' },
]

// ---------- CHORDS ----------
// The left hand's notes for each chord, low to high (C3 = c3). The lowest is the bass.
// I64 is the "cadential six-four": the bass already on G under a C chord, just before V7.
// II and III are the borrowed dominants (D7 leading to G, E7 leading to A minor).
const CHORDS = {
  I: 'c3 e3 g3', I6: 'e3 g3 c4', I64: 'g2 c3 e3', IV: 'c3 f3 a3', IVr: 'f3 a3 c4',
  ii: 'd3 f3 a3', ii6: 'f3 a3 d4', vi: 'a2 c3 e3',
  V: 'b2 d3 g3', V7: 'g2 b2 f3', V65: 'b2 f3 g3', V43: 'd3 f3 g3',
  II: 'f#2 c3 d3', III: 'g#2 d3 e3',
}

// ---------- KEYS ----------
// Every 16 bars it picks one of these keys (half steps away from C): G (the dominant), C and F.
// The weights make C, home, come up most often, and G more often than F, as in a sonata.
const KEYS = [-5, 0, 5]
const KEY_WEIGHTS = [2, 3, 1]

// ---------- HOW IT'S PLAYED ----------
// Every 8 bars it picks one of these, by weight, so a repeat often comes back softer or louder:
//   dolce:     played gently, the left hand in soft held or broken chords
//   alberti:   the left hand in the classic Alberti bass (low, high, middle, high)
//   brillante: played hard, a quick Alberti bass in sixteenths and octaves in the bass
const ENERGY_WEIGHTS = { dolce: 2, alberti: 3, brillante: 2 }

// ---------- LEFT HAND SHAPES ----------
// These count up the chord: 0 its bass, 1 the middle note, 2 the top note,
// 3 the bass an octave up, 5 the bass an octave down. One is picked every 4 bars.
const dolceShapes = ['[0,1,2]@4 [0,1,2]@4', '0@2 [1,2]@2 0@2 [1,2]@2', '0 1 2 1 0 1 2 1']
const albertiShapes = ['0 2 1 2 0 2 1 2', '0 2 1 2 0 2 1 2', '0 [1,2] 0 [1,2] 0 [1,2] 0 [1,2]']
const brillanteShapes = ['0 2 1 2 0 2 1 2 0 2 1 2 0 2 1 2', '0 3 2 3 1 3 2 3 0 3 2 3 1 3 2 3']
// the last bar of every period: one chord, then a breath before the next one
const cadence = '[0,1,2]@6 ~@2'

// a swell over each 4-bar half (louder toward the third bar, easing off at the cadence)
const SWELL = [.82, .88, .95, .86, .84, .9, .97, .86]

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
// phrase: the fewest bars a choice may last when the page asks for lots of variety
const every = (bars, n, salt, phrase = 1) => signal(t => Math.floor(t)).segment(1)
  .fmap(k => Math.floor(dice(steer.block(k, bars, phrase), salt) * n))
const weighted = (weights, bars, salt, phrase) => {
  const bag = weights.flatMap((w, i) => Array(w).fill(i))
  return every(bars, bag.length, salt, phrase).fmap(i => bag[i])
}
const choice = (list, bars, salt) => every(bars, list.length, salt).pick(list.map(x => mini(x)))

// each chord as midi numbers: [bass, middle, top, bass an octave up, -, bass an octave down]
const PC = { c: 0, 'c#': 1, d: 2, eb: 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, ab: 8, a: 9, bb: 10, b: 11 }
const midi = x => { const m = /^([a-g][#b]?)(\d)$/.exec(x); return PC[m[1]] + 12 * (Number(m[2]) + 1) }
const VOICE = {}
for (const [name, notes] of Object.entries(CHORDS)) {
  const [b, m, t] = notes.split(' ').map(midi)
  VOICE[name] = [b, m, t, b + 12, m + 12, b - 12]
}

const which = steer.lock('theme', weighted(themes.map(t => t.weight), 16, 0, 8), themes.map(t => t.name))
const tune = which.pick(themes.map(t => note(mini(t.tune))))
const harmony = which.pick(themes.map(t => mini('<' + t.chords + '>')))
const key = steer.lock('key', weighted(KEY_WEIGHTS, 16, 3.71, 8).fmap(i => KEYS[i]))
// the left hand stays in the same part of the keyboard: keys above E go down an octave instead
const handKey = key.fmap(k => (k >= 3 ? k - 12 : k))
const energy = steer.lock('part', weighted(Object.values(ENERGY_WEIGHTS), 8, 9.13), Object.keys(ENERGY_WEIGHTS))

// turns steps up the chord into the notes of whatever chord is playing
const onChord = (shape) => note(shape.fmap(i => c => VOICE[c][i]).appLeft(harmony))
// the low octaves leave out anything under E1, so the bass never turns to rumble
const noRumble = x => x.filterValues(v => v.note >= 28)
// how loud each bar is: the swell, a little loose
const swell = (lo, hi) => signal(t => SWELL[((Math.floor(t) % 8) + 8) % 8]).mul(rand.range(lo, hi))
// the piano in a small hall
const piano = (x, sound) => x.s(sound).room(.4).roomsize(5)

// the right hand
const melody = (sound, g) => piano(tune.add(note(key)), sound)
  .velocity(swell(.9, 1)).clip(1.05).release(.4).gain(g)

// the left hand: the shape for bars 1-7 of a period, one chord on bar 8
const leftHand = (shapes, salt, sound, g, clip, extra = '') => piano(stack(
  onChord(choice(shapes, 4, salt)).mask('<1!7 0>'),
  onChord(mini(cadence.replace('[0,1,2]', '[0,1,2' + extra + ']'))).mask('<0!7 1>'),
).add(note(handKey)).apply(noRumble), sound).velocity(swell(.78, .88)).clip(clip).release(.35).gain(g)

// octaves on the first and third beat, low in the bass
const octaveBass = (sound, g) => piano(onChord(mini('5@4 5@4')).mask('<1!7 0>').add(note(handKey)).apply(noRumble), sound)
  .velocity(swell(.8, .9)).clip(1).release(.4).gain(g)

const dolce = stack(
  melody('piano_soft', .72),
  leftHand(dolceShapes, .29, 'piano_soft', .4, 1.1),
).lpf(2600)

const alberti = stack(
  melody('piano', .76),
  leftHand(albertiShapes, .53, 'piano', .38, 1.25),
).lpf(4200)

const brillante = stack(
  melody('piano_loud', .8),
  leftHand(brillanteShapes, .87, 'piano_loud', .32, 1.3, ',5'),
  octaveBass('piano_loud', .38),
).lpf(6000)

energy.pick([dolce, alberti, brillante]).early(SEED * 16)
