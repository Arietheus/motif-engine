// "never home (endless)" - all piano, plays forever and never the same way twice
// Every 4 bars it picks a theme, every 8 bars a key and a loudness,
// and it keeps changing the rolling piano underneath.
// Its twelve themes come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(23)

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// ---------- THE MOTIF ----------
// M = the never home motif: climbs to the home note (G), then slips a half step off it.
// Each time it plays it takes one of these three rhythms at random ( | means "or" ).
const M = '[[b4 d5 g5 f#5@3] | [b4@2 d5 g5@2 f#5@5] | [b4 d5 g5@3 f#5@3]]'

// ---------- THE THEMES ----------
// Each theme is 4 bars, written in G major:  < bar1 bar2 bar3 bar4 >
//   tune:   the right-hand melody. Write M anywhere to play the motif in that bar.
//           ~ is a rest, @3 holds a note 3 times as long, [a | b] picks a or b at random.
//   chords: one chord per bar, named by its root (G A B C D E F#). The chord is built from
//           G major's own notes, so C = C major 7, E = E minor 7, D = D7, B = B minor 7.
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
// To add your own theme: copy a line, change the tune and chords, and give it a weight.
// To hear the motif more or less often, change the weights of the themes that have M in them.
const themes = [
  // set 1
  { name: 'never home',        set: 1, weight: 4, chords: 'C B A E',
    tune: '<M [~@3 e5@2 d5] [c5@4 b4@2] g4>' },
  { name: 'drift',             set: 1, weight: 2, chords: 'A E C D',
    tune: '<[d5@4 c5@2] [b4@2 a4@4] [g4 a4 b4@4 | g4@2 a4 b4@3] [a4@6 | M]>' },
  { name: 'porch light',       set: 1, weight: 3, chords: 'G E C D',
    tune: '<[d5@2 b4 d5 g5@2] [e5@4 d5@2] [c5@2 e5 g5 a5@2 | c5@2 e5@2 g5@2] M>' },
  { name: 'paper boat',        set: 1, weight: 2, chords: 'A D G C',
    tune: '<[a4@2 c5 e5@3 | a4 c5 e5@4] [f#5@3 e5 d5@2] M [e5@4 c5@2 | e5@2 g5@2 e5@2]>' },
  // set 2
  { name: 'never home chorus', set: 2, weight: 4, chords: 'C D B E',
    tune: '<M [a5@4 g5@2] [f#5@2 d5@4] [~@2 d5 e5 g5@2]>' },
  { name: 'lantern',           set: 2, weight: 2, chords: 'E C D B',
    tune: '<[e5@2 f#5 g5@3] [a5@4 e5@2] [d5@2 e5 f#5@3 | d5 e5 f#5@4] [b4@6 | M]>' },
  { name: 'streetlamp',        set: 2, weight: 3, chords: 'E C G D',
    tune: '<[g5@2 e5 b4@3] [c5 e5 g5@3 e5] M [a5@4 f#5@2 | a5@2 g5@2 f#5@2]>' },
  { name: 'long way round',    set: 2, weight: 2, chords: 'A B C D',
    tune: '<[e5@3 c5 a4@2] [f#5@3 d5 b4@2] [g5@3 e5 c5@2] [M | a5@4 ~@2]>' },
  // set 3
  { name: 'turned around',     set: 3, weight: 3, chords: 'G C A D',
    tune: '<[g5 f#5 d5 b4@3] M [e5@4 d5@2 | e5@2 d5@4] [b4@2 c5@4]>' },
  { name: 'breathe',           set: 3, weight: 1, chords: 'C D B E',
    tune: '<~ [~@3 a5@3] ~ [~@3 f#5@3]>' },
  { name: 'quiet road',        set: 3, weight: 2, chords: 'G B E C',
    tune: '<[b4@4 a4 g4] [d5@4 f#5@2] [e5@6 | M] [~@2 c5 e5 g5@2]>' },
  { name: 'last bus',          set: 3, weight: 3, chords: 'C D G G',
    tune: '<[e5 g5 a5@4 | e5@2 g5@4] [a5@3 f#5 d5@2] M [d5@2 b4@2 g4@2 | ~@6]>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 72

// ---------- PIANO SOUNDS ----------
// Which recorded piano layer each loudness uses. These come from the Salamander Grand Piano
// in samples/salamander: piano_soft = played gently, piano = medium, piano_loud = played hard.
// If you paste this file into strudel.cc instead, set all three to 'piano'.
const PIANO = { hush: 'piano_soft', warm: 'piano', full: 'piano_loud' }

// ---------- KEYS ----------
// Every 8 bars it picks one of these keys (half steps away from G): Eb, G, B.
// They are a major third apart, so every key change is the same kind of lift or drop.
const KEYS = [-4, 0, 4]

// ---------- LOUDNESS ----------
// Every 8 bars it picks one of these, by weight: hush (soft and dark), warm, full (loud,
// with the tune doubled an octave down and the bass in octaves).
const ENERGY_WEIGHTS = { hush: 2, warm: 3, full: 2 }

// ---------- ROLLING PIANO SHAPES ----------
// Numbers are steps up the scale from the chord's root (0 root, 2 third, 4 fifth, 6 seventh,
// 7 root an octave up, 9 third up, 11 fifth up...). One shape is picked every 4 bars.
const hushShapes = ['0 4 ~ 9@2 4', '[0,4,9]@3 ~ 6@2', '11 9 7 ~ 4@2', '0 ~ 4 6@3']
const warmShapes = ['0 4 7 9 7 4', '0 7 4 9 4 7', '11 9 7 6 4 2', '0 4 9 [11@2] 7']
const fullShapes = ['0 4 6 7 9 11 14 11 9 7 6 4', '0 4 7 9 11 14 0 4 7 9 11 16',
                    '0 4 7 9 11 14@3 11 9 7 4', '0 9 4 11 7 14 9 16 11 14 9 7']

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more themes, written the same way as the ones above: each borrows the chords of one of
// these hosts, and its tune is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'G major', steps: 6, beat: 2, chords: 'sevenths',
  hosts: ['never home', 'porch light'],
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

const DEG = { G: 0, A: 1, B: 2, C: 3, D: 4, E: 5, 'F#': 6 }
const sing = t => note(mini(t.replaceAll('M', M)))
const roots = c => mini('<' + c.split(' ').map(x => DEG[x]).join(' ') + '>')

// the main themes: only the set that's on now gets picked from, and the sets take turns,
// one every SET_BARS bars (the Variety slider stretches that too, and Still stays on the set)
const SETS = [...new Set(themes.map(t => t.set ?? 1))]
const mainThemes = (bars, phrase) => signal(t => Math.floor(t)).segment(1).fmap(k => {
  const set = SETS[steer.block(k, SET_BARS, phrase) % SETS.length]
  const bag = themes.flatMap((t, i) => ((t.set ?? 1) === set ? Array(t.weight).fill(i) : []))
  return bag[Math.floor(dice(steer.block(k, bars, phrase), 0) * bag.length)]
})
const which = steer.lock('theme', mainThemes(4, 4), themes.map(t => t.name))
const tune = which.pick(themes.map(t => sing(t.tune)))
const root = which.pick(themes.map(t => roots(t.chords)))
const key = steer.lock('key', every(8, KEYS.length, 3.71).fmap(i => KEYS[i]))
const energy = steer.lock('part', weighted(Object.values(ENERGY_WEIGHTS), 8, 9.13), Object.keys(ENERGY_WEIGHTS))

const piano = (x, sound) => x.add(note(key)).add(note(-.48)).s(sound)
  .velocity(rand.range(.75, 1)).release(.5).room(.6).roomsize(6)

// melody, sometimes with a soft echo an octave up
const melody = (pat, g, sound) => layer('melody', piano(pat, sound)
  .someCyclesBy(.2, x => x.off(1/12, y => y.add(note(12)).velocity(.3)))
  .clip(1.3).gain(g))

const roll = (shapes, salt, sound) => layer('chords', piano(
  n(every(4, shapes.length, salt).pick(shapes.map(s => mini(s)))).add(n(root)).scale('G2:major'), sound))

const bass = (octaves, sound) => layer('bass', piano(n(root).scale(octaves ? 'G1:major' : 'G2:major')
  .add(note(octaves ? "0,12" : "0")), sound))

const hush = stack(
  melody(tune, .55, PIANO.hush),
  roll(hushShapes, .29, PIANO.hush).clip(4).gain(.3),
  bass(false, PIANO.hush).clip(1.1).gain(.42)
).lpf(1800)

const warm = stack(
  melody(tune, .62, PIANO.warm),
  roll(warmShapes, .53, PIANO.warm).clip(4).gain(.36),
  bass(false, PIANO.warm).clip(1.1).gain(.5)
).lpf(2600)

const full = stack(
  melody(tune.add(note("0,-12")), .78, PIANO.full),
  roll(fullShapes, .87, PIANO.full).clip(3).gain(.38),
  bass(true, PIANO.full).clip(1.05).gain(.62)
).lpf(5000).mul(gain(.6)) // full is played hard: brought down so it doesn't go over full volume

energy.pick([hush, warm, full]).early(SEED * SET_BARS)
