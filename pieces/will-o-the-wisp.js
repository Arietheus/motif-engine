// "will-o'-the-wisp (endless)" - a fairytale in a minor key that keeps turning to major light
// A slow waltz lilt (3 beats a bar). Every 8 bars it picks a theme and how full the glade is,
// every 16 bars a key, and it keeps changing the fingerpicking, the harp and the choir.
// All the sounds are made from scratch for this piece (samples/glade), not Strudel's own.
// Its twelve themes come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(96 / 3) // 96 beats a minute, 3 beats a bar

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// Overall loudness: turn it down if it distorts, up if it's too quiet.
const VOLUME = .35

// ---------- THE THEMES ----------
// Each theme is 8 bars, written in G minor:  < bar1 bar2 ... bar8 >
//   tune:   the melody, 6 steps a bar (eighth notes). ~ is a rest, @2 holds a note for two
//           steps, [a | b] picks a or b at random. Each bar's steps should add up to 6.
//   chords: one chord per bar, by name (see CHORDS below for the ones you can use).
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
//   pedal:  true if a low G can be held under the whole theme in the quiet parts
//           (only for themes whose chords all sit well over a G).
// The magic tricks in here: minor chords that turn to the major chord a fifth below
// (Gm to C, with its bright E natural), major chords a third apart (E flat to B),
// and the old storybook ending, D7 back home to G minor.
const themes = [
  // set 1
  { name: 'the lantern',    set: 1, weight: 4, chords: 'Gm Eb Bb F Gm C D7 Gm',
    tune: '<[d5@2 g5 a5 bb5 d6] [c6@3 bb5 g5 eb5] [f5@2 bb5 c6 d6 f6] [eb6@3 d6 c6 a5]' +
          ' [bb5@2 a5 g5 d5 g5] [e6@4 d6 c6 | e6@2 g6 e6 d6 c6] [f#5@2 a5 c6 a5 f#5] [g5@6]>' },
  { name: 'moss steps',     set: 1, weight: 3, pedal: true, chords: 'Gm C Gm C Eb Bb Cm D',
    tune: '<[g5@2 bb5 d6 ~ c6] [e6@3 g6 e6 c6] [d6@2 bb5 g5 bb5 d6] [g6@4 e6 c6]' +
          ' [bb5@2 g5 eb6@2 d6] [d6@2 c6 bb5 f5@2] [eb6@2 c6 g5 c6 eb6] [d6@2 a5 f#5 a5@2]>' },
  { name: 'bramble path',   set: 1, weight: 3, chords: 'Gm D Gm Bb Eb Cm D7 Gm',
    tune: '<[g5@2 bb5 a5 g5 d5] [f#5@3 a5 d6@2] [bb5@2 d6 c6 bb5 g5] [d6@4 bb5 c6]' +
          ' [g5@2 bb5 eb6@2 d6] [c6@3 bb5 g5 eb5] [a5@2 c6 a5 f#5 a5 | f#5@2 a5 c6 d6 c6] [g5@6]>' },
  { name: 'mirror pool',    set: 1, weight: 2, pedal: true, chords: 'Gm Eb Gm Eb C Cm Gm D',
    tune: '<[d6@3 bb5 g5@2] [eb6@3 bb5 g5@2] [d6@2 bb5 c6 d6 bb5] [g5@6]' +
          ' [e6@3 c6 g5@2] [eb6@3 c6 g5@2] [bb5@2 g5 a5 bb5 g5] [a5@4 f#5@2]>' },
  // set 2
  { name: 'the hill opens', set: 2, weight: 3, chords: 'Eb B Eb Bb Cm Ab D7 Gm',
    tune: '<[g5@2 bb5 eb6@3] [d#6@2 f#6 d#6 b5@2] [eb6@2 g6 eb6 bb5@2] [d6@3 c6 bb5 f5]' +
          ' [g5@2 c6 eb6 d6 c6] [c6@2 eb6 c6 ab5@2] [c6@2 a5 f#5 d5 f#5] [g5@6]>' },
  { name: 'far fifth',      set: 2, weight: 3, chords: 'Gm C Bb F Eb Ab Gm D',
    tune: '<[bb5@3 a5 g5 a5] [g5@2 e5 g5 c6@2] [d6@3 c6 bb5 d6] [c6@4 a5 f5]' +
          ' [g5@2 bb5 eb6 d6 bb5] [c6@2 eb6 c6 ab5 c6] [bb5@3 a5 g5 d5] [a5@4 f#5 a5]>' },
  { name: 'owl light',      set: 2, weight: 3, chords: 'Bb Gm Eb F Bb Gm Ab D7',
    tune: '<[f5@2 bb5 c6 d6 bb5] [d6@3 bb5 g5@2] [g5@2 bb5 eb6@2 d6] [c6@4 a5@2]' +
          ' [d6@2 f6 d6 bb5 f5] [g5@3 bb5 d6 g6] [eb6@3 c6 ab5@2] [a5@2 c6 a5 f#5@2 | f#5@4 a5@2]>' },
  { name: 'deep hollow',    set: 2, weight: 3, chords: 'Gm B Gm Eb Cm Ab D7 Gm',
    tune: '<[bb5@3 a5 g5 d5] [d#6@3 b5 f#5@2] [g5@2 bb5 d6@3] [eb6@3 d6 bb5 g5]' +
          ' [c6@2 eb6 g6 eb6 c6] [ab5@3 c6 eb6@2] [d6@2 c6 a5 f#5 a5] [g5@6 | g5@4 d5@2]>' },
  // set 3
  { name: 'wonder',         set: 3, weight: 2, chords: 'Bb F Gm Eb Bb D Eb F',
    tune: '<[f5@2 bb5 d6 f6@2] [c6@3 a5 f5 a5] [bb5@2 d6 g6 f6 d6] [eb6@4 d6 bb5]' +
          ' [d6@2 f6 d6 bb5 f5] [f#5@3 a5 d6 f#6] [g6@3 f6 eb6 bb5] [c6@2 a5 f5 a5@2]>' },
  { name: 'firefly',        set: 3, weight: 2, pedal: true, chords: 'Gm Gm C C Eb Eb D D',
    tune: '<[~@3 d6@3] [g5@6] [~@3 e6@3] [g6@6] [~@3 bb5 c6 d6] [g6@6] [~@3 f#6 e6 d6] [a5@6]>' },
  { name: 'thistledown',    set: 3, weight: 3, chords: 'Eb Bb F Gm Eb Bb C D',
    tune: '<[g5@2 bb5 eb6@2 g6] [f6@3 d6 bb5@2] [c6@2 a5 f5 a5 c6] [d6@4 bb5 g5]' +
          ' [bb5@2 eb6 f6 g6 eb6] [d6@3 bb5 f5@2] [e6@2 g6 e6 c6 g5] [f#5@3 a5 d6@2]>' },
  { name: 'sleeping fox',   set: 3, weight: 2, pedal: true, chords: 'Gm Cm Gm C Eb Cm D D',
    tune: '<[d6@4 ~@2] [~@3 g6 eb6 c6] [bb5@6] [~@2 e6 g6@3] [g6@3 eb6 bb5@2] [c6@6] [~@3 a5 d6 f#6] [f#5@6]>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 96

// ---------- CHORDS ----------
// The notes of each chord the themes can use. Add your own the same way.
const CHORDS = {
  Gm: 'g bb d', Cm: 'c eb g', D: 'd f# a', D7: 'd f# a c', C: 'c e g', Eb: 'eb g bb',
  Bb: 'bb d f', F: 'f a c', Ab: 'ab c eb', B: 'b d# f#',
}

// ---------- KEYS ----------
// Every 16 bars it picks one of these keys (half steps away from G minor): E, G, A and B minor.
// The weights make G minor, home, come up twice as often.
const KEYS = [-3, 0, 2, 4]
const KEY_WEIGHTS = [1, 2, 1, 1]

// ---------- HOW FULL THE GLADE IS ----------
// Every 8 bars it picks one of these, by weight:
//   dusk:  fingerpicked guitar, the tune on celesta or harp, a faint choir and low strings
//   glow:  rolled harp chords, the guitar, a fuller choir, and a harp sweep into the next part
//   bloom: everything: rippling harp, the choir singing the tune too, celesta sparkles
//   mist:  only the choir, a harp roll each bar and the celesta, like a clearing at night
const ENERGY_WEIGHTS = { dusk: 3, glow: 3, bloom: 2, mist: 1 }

// ---------- ACCOMPANIMENT ----------
// These count up the current chord: 0 is its low root, 1 the lowest chord note from G3 up,
// 2 the next chord note above that, and so on (3 steps is about an octave, so 10 is near G6).
// 6 steps a bar unless it says otherwise.
// Guitar fingerpicking: one is picked every 4 bars. [2,3] plays two strings at once, and the
// notes are allowed to ring into each other, so the chord stays whole under the picking.
const picking = ['0 [2,3] 4 [2,3] 4 [2,3]', '0 ~ [2,3,4] ~ [2,3,4] ~', '[0,2] 3 4 [2,3] 4 3',
                 '0 [2 3] [4 3] [2 3] [4 3] [2 3]', '[0,3] 2 [3,4] 2 [3,4] 2']
// Harp: a quick roll from the bottom on the first beat, almost a plain chord
// (each roll takes half of one of the bar's 12 steps).
const rolls = ['[[0 2 3 4 5 6] ~] ~@11', '[[0 3 4 5 6 7] ~] ~@7 [[3 4 5 6] ~] ~@3',
               '[[0 2 3 4 5 6 7 8] ~] ~@11']
// Harp ripples for bloom, 12 steps a bar.
const ripples = ['3 4 5 6 7 6 5 4 3 4 5 6', '4 5 6 5 4 5 6 7 6 5 4 5', '3 4 5 4 3 4 5 6 5 4 5 6']
// The harp sweep on the last beat of a part: up, down, or none.
const sweep = '<~!7 [~@2 [2 3 4 5 6 7 8 9 10 11] | ~@2 [11 10 9 8 7 6 5 4 3 2] | ~]>'
// Choir chords, held for the bar.
const softChoir = '[2,3,4]'
const fullChoir = '[1,2,3,4,5]'
// Celesta sparkles high over the chord.
const sparkles = ['~ 8 ~ 9 ~ 10', '10 ~ 9 ~ 8 ~', '~ ~ 9 10 ~ 8', '8 ~ ~ 10 ~ 9']

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more themes, written the same way as the ones above: each borrows the chords of one of
// these hosts, and its tune is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'G minor', steps: 6, beat: 2, chords: CHORDS,
  hosts: ['the lantern', 'far fifth'],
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

// each chord laid out as [low root (E2 to D#3), then its notes upward from G3]
const PC = { c: 0, 'c#': 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, ab: 8, a: 9, bb: 10, b: 11 }
const VOICE = {}
for (const [name, notes] of Object.entries(CHORDS)) {
  const pcs = notes.split(' ').map(x => PC[x])
  const up = []
  for (let m = 55; up.length < 24; m++) if (pcs.includes(m % 12)) up.push(m)
  VOICE[name] = [40 + (pcs[0] - 4 + 12) % 12, ...up]
}

// the main themes: only the set that's on now gets picked from, and the sets take turns,
// one every SET_BARS bars (the Variety slider stretches that too, and Still stays on the set)
const SETS = [...new Set(themes.map(t => t.set ?? 1))]
const mainThemes = (bars, phrase) => signal(t => Math.floor(t)).segment(1).fmap(k => {
  const set = SETS[steer.block(k, SET_BARS, phrase) % SETS.length]
  const bag = themes.flatMap((t, i) => ((t.set ?? 1) === set ? Array(t.weight).fill(i) : []))
  return bag[Math.floor(dice(steer.block(k, bars, phrase), 0) * bag.length)]
})
const which = steer.lock('theme', mainThemes(8, 8), themes.map(t => t.name))
const tune = which.pick(themes.map(t => note(mini(t.tune))))
const harmony = which.pick(themes.map(t => mini('<' + t.chords + '>')))
const key = steer.lock('key', weighted(KEY_WEIGHTS, 16, 3.71).fmap(i => KEYS[i]))
const energy = steer.lock('part', weighted(Object.values(ENERGY_WEIGHTS), 8, 9.13), Object.keys(ENERGY_WEIGHTS))

// turns steps up the chord into the notes of whatever chord is playing
const onChord = (shape) => note(shape.fmap(i => c => VOICE[c][i]).appLeft(harmony))

// every sound goes through here: into the key, a little loose
const dress = (x, sound) => x.add(note(key)).s(sound).velocity(rand.range(.8, 1))
// plucked things share one room, the choir and the low strings a bigger, softer one
const glade = (x) => x.orbit(1).room(.3).roomsize(4)
const hall = (x) => x.orbit(2).room(.55).roomsize(7)

// ---- the tune ----
const celestaTune = (g) => layer('melody', glade(dress(tune, 'celesta')).clip(2).release(.5).gain(g)
  .delay(.22).delaytime(.625).delayfeedback(.35))
const harpTune = (g) => layer('melody', glade(dress(tune, 'harp')).clip(3).release(.6).gain(g))
const choirTune = (g) => layer('melody', hall(dress(tune.add(note(-12)), 'choir')).clip(1.05).release(.4).gain(g))
const softSinger = weighted([3, 2], 8, 5.21).pick([celestaTune(.62), harpTune(.62)])

// ---- strings, choir and sparkle ----
const guitar = (g) => layer('chords', glade(dress(onChord(choice(picking, 4, .53)), 'guitar')).clip(4).release(.5).gain(g))
const harpRoll = (g) => layer('chords', glade(dress(onChord(choice(rolls, 4, .29)), 'harp'))
  .clip(80).release(.6).gain(g))
const harpRipple = (g) => layer('chords', glade(dress(onChord(choice(ripples, 4, 1.37)), 'harp')).clip(8).release(.5).gain(g))
const harpSweep = (g) => layer('chords', glade(dress(onChord(mini(sweep)), 'harp')).clip(16).release(.6)
  .gain(g))
const choirPad = (shape, g) => layer('choir', hall(dress(onChord(mini(shape)), 'choir')).attack(.5).clip(1.02).release(1.2).gain(g))
const pedal = (g) => layer('bass', hall(dress(note('g2').slow(2), 'bowed')).attack(.6).clip(1).release(1.5).gain(g))
const lowStrings = (g) => layer('bass', hall(dress(onChord(mini('0')), 'bowed')).attack(.4).clip(1.02).release(1).gain(g))
// in the quiet parts: a held low G under the themes that allow it, else the chord roots
const lowNote = (g) => which.pick(themes.map(t => t.pedal ? pedal(g) : lowStrings(g * .85)))
const sparkle = (g) => layer('chords', glade(dress(onChord(choice(sparkles, 4, 2.11)), 'celesta')).degradeBy(.35)
  .clip(2).release(.4).gain(g))

// ---- the four kinds of part ----
const dusk = stack(
  softSinger,
  guitar(.5),
  choirPad(softChoir, .16),
  lowNote(.3)
)
const glow = stack(
  softSinger,
  harpRoll(.42),
  guitar(.38),
  harpSweep(.3),
  choirPad(softChoir, .26),
  lowStrings(.3)
)
const bloom = stack(
  harpTune(.5),
  celestaTune(.42),
  choirTune(.2),
  harpRipple(.3),
  guitar(.32),
  harpSweep(.32),
  choirPad(fullChoir, .24),
  sparkle(.22),
  lowStrings(.36)
)
const mist = stack(
  celestaTune(.5),
  harpRoll(.3),
  choirPad(fullChoir, .18),
  lowNote(.24)
)

energy.pick([dusk, glow, bloom, mist]).mul(gain(VOLUME)).early(SEED * SET_BARS)
