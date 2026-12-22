// "skip rope (endless)" - bright and bouncy, plays forever and never the same way twice
// Every 4 bars it picks a theme, every 8 bars how busy the band is and who sings the tune,
// every 16 bars a key, and it keeps changing the chopped chords, the bass and the drums.
// All the sounds are made from scratch for this piece (samples/toybox), not Strudel's own.
// Its twelve themes come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(148 / 4) // 148 beats a minute, 4 beats a bar

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// Overall loudness: turn it down if it distorts, up if it's too quiet.
const VOLUME = .38

// ---------- THE THEMES ----------
// Each theme is 4 bars, written in C major:  < bar1 bar2 bar3 bar4 >
//   tune:   the melody, 8 steps a bar (eighth notes). ~ is a rest, [a b] squeezes two notes
//           into one step, @2 holds a note for two steps, [a | b] picks a or b at random.
//   chords: one chord per bar, named by its root (C D E F G A B). The chord is built from
//           C major's own notes, so F = F major 7, G = G7, E = E minor 7, A = A minor 7.
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
// To add your own theme: copy a line, change the tune and chords, and give it a weight.
const themes = [
  // set 1
  { name: 'skip rope',    set: 1, weight: 4, chords: 'F G E A',
    tune: '<[a5 ~ c6 ~ d6 c6 ~ a5] [g5 ~ b5 d6 ~ b5 g5 ~] [e5 g5 ~ b5 ~ e6 d6 b5] [c6 ~ a5 ~ e5@2 ~ ~ | c6 ~ a5 ~ ~ [g5 a5] c6 ~]>' },
  { name: 'hopscotch',    set: 1, weight: 4, chords: 'C G A F',
    tune: '<[c6 ~ e6 g6 ~ e6 ~ d6] [d6 ~ b5 g5 ~ d6 b5 ~] [c6 e6 ~ a6 g6 ~ e6 ~] [f6 e6 d6 c6 ~ a5 c6@2]>' },
  { name: 'jelly beans',  set: 1, weight: 3, chords: 'A D G C',
    tune: '<[e6 ~ c6 e6 ~ a6 ~ e6] [f6 ~ d6 a5 ~ d6 f6 ~] [g6 ~ f6 d6 ~ b5 ~ d6] [c6 ~ e6 ~ g6 ~ [e6 d6] ~ | c6 ~ ~ g5 c6 ~ ~ ~]>' },
  { name: 'chalk lines',  set: 1, weight: 2, chords: 'F E D G',
    tune: '<[a6 ~ f6 ~ c6 ~ f6 a6] [g6 ~ e6 ~ b5 ~ e6 g6] [f6 ~ d6 ~ a5 ~ d6 f6] [d6 e6 f6 g6 ~ b6 ~ ~ | d6 ~ b5 ~ g5 ~ ~ ~]>' },
  // set 2
  { name: 'bubblegum',    set: 2, weight: 3, chords: 'A F C G',
    tune: '<[e6 ~ ~ e6 ~ d6 c6 ~] [a5 ~ c6 ~ ~ f6 ~ e6] [g6 ~ e6 ~ c6 d6 e6 ~] [d6 ~ b5 ~ g5 ~ [a5 b5] ~ | d6 ~ g6 ~ ~ ~ ~ ~]>' },
  { name: 'paper planes', set: 2, weight: 3, chords: 'F C D G',
    tune: '<[c6 d6 f6 ~ a6 ~ g6 f6] [e6 ~ c6 ~ g5 ~ c6 ~] [d6 f6 a6 ~ f6 ~ d6 ~] [b5 d6 g6 ~ ~ f6 ~ d6]>' },
  { name: 'scooter',      set: 2, weight: 3, chords: 'C E F G',
    tune: '<[c6 d6 e6 ~ g6 ~ e6 ~] [b5 ~ e6 ~ g6 ~ b6 ~] [a6 ~ f6 ~ c6 ~ a5 c6] [b5 ~ d6 ~ g6 ~ f6@2]>' },
  { name: 'lemonade',     set: 2, weight: 2, chords: 'D G C A',
    tune: '<[~ f6 ~ a6 ~ f6 d6 ~] [~ g6 ~ b6 ~ g6 d6 ~] [e6 ~ g6 c7 ~ g6 e6 ~] [c6 ~ e6 ~ a6 ~ ~ ~ | c6 ~ e6 ~ ~ [d6 e6] c6 ~]>' },
  // set 3
  { name: 'kite string',  set: 3, weight: 3, chords: 'F G A G',
    tune: '<[c6 ~ a5 ~ c6 f6 ~ e6] [d6 ~ b5 ~ d6 g6 ~ f6] [e6 ~ c6 ~ e6 a6 ~ g6] [f6 e6 d6 ~ b5 ~ g5 ~]>' },
  { name: 'tiny parade',  set: 3, weight: 2, chords: 'C A D G',
    tune: '<[g6 ~ e6 c6 ~ c6 d6 e6] [~ c6 ~ a5 e6 ~ c6 ~] [f6 ~ d6 a5 ~ a5 b5 c6] [d6 ~ g6 ~ f6 e6 d6 b5]>' },
  { name: 'puddles',      set: 3, weight: 2, chords: 'F G C A',
    tune: '<[~ ~ a6 ~ g6 ~ e6 ~] [~ ~ g6 ~ f6 ~ d6 ~] [~ e6 g6 ~ c7 ~ g6 ~] [a6 ~ e6 ~ c6 ~ ~ ~]>' },
  { name: 'breather',     set: 3, weight: 1, chords: 'F G E A',
    tune: '<[~ ~ c6 ~ ~ ~ a5 ~] [~ ~ b5 ~ ~ d6 ~ ~] [~ ~ e6 ~ ~ ~ b5 ~] ~>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 112

// ---------- KEYS ----------
// Every 16 bars it picks one of these keys (half steps away from C): A, B flat, C, D.
const KEYS = [-3, -2, 0, 2]

// ---------- HOW BUSY THE BAND IS ----------
// Every 8 bars it picks one of these, by weight:
//   bubble: chopped chords, bass, a shaker and soft hats, the tune on bells or whistle
//   bounce: adds the kick and claps, and the tune on the lead or the whistle
//   shine:  everything, with sixteenth-note hats, a four-on-the-floor kick and sparkling bells
const ENERGY_WEIGHTS = { bubble: 2, bounce: 3, shine: 3 }

// ---------- CHOPPED CHORDS ----------
// The electric piano plays short, bouncing chord stabs instead of holding the chords.
// Rhythms: 8 steps a bar, x = a stab, [x x] = two quick stabs (a stutter). One is picked every 4 bars.
const softStabs = ['~ x ~ x ~ x ~ x', 'x ~ ~ x ~ ~ x ~', '~ x ~ [x x] ~ x ~ ~']
const busyStabs = ['~ x ~ x [~ x] ~ x ~', 'x ~ [x x] ~ x ~ [~ x] x', '[x x] ~ x ~ [x x] ~ x [~ x]',
                   'x ~ ~ x ~ ~ x [x x]']
// Which notes of the chord the stabs use (steps up the scale from the root: 0 root, 2 third,
// 4 fifth, 6 seventh, 7 root an octave up, 9 third up). One is picked every 4 bars.
const voicings = ['[2,4,6,7]', '[4,6,7,9]', '[0,4,6,9]', '[2,4,7,9]']

// ---------- BASS ----------
// Steps up the scale from the chord's root (7 = an octave up), 8 steps a bar.
const softBass = ['0 ~ ~ ~ 0 ~ ~ ~', '0 ~ ~ 0 ~ ~ 7 ~']
const busyBass = ['0 ~ 7 ~ 0 0 7 ~', '0 ~ ~ 0 ~ 0 [7 7] ~', '0 7 ~ 0 7 ~ 0 4', '0 ~ 0 ~ ~ 7 ~ 0']

// ---------- SPARKLE ----------
// Bell runs over the chord in the busiest sections (steps up the scale from the root).
const sparkles = ['0 4 7 4 2 4 9 4', '7 4 2 4 7 9 11 9', '0 ~ 4 ~ 7 ~ 11 9', '9 7 4 2 4 7 4 2']

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more themes, written the same way as the ones above: each borrows the chords of one of
// these hosts, and its tune is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'C major', steps: 8, beat: 2, chords: 'sevenths', notes: 'short',
  hosts: ['hopscotch', 'scooter'],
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

const DEG = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }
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
const tune = which.pick(themes.map(t => note(mini(t.tune))))
const root = which.pick(themes.map(t => roots(t.chords)))
const key = steer.lock('key', every(16, KEYS.length, 3.71).fmap(i => KEYS[i]))
const energy = steer.lock('part', weighted(Object.values(ENERGY_WEIGHTS), 8, 9.13), Object.keys(ENERGY_WEIGHTS))

// every sound goes through here: into the key, a little loose, a small room
const dress = (x, sound) => x.add(note(key)).s(sound)
  .velocity(rand.range(.8, 1)).room(.18).roomsize(2)

// ---- the tune, on one of four voices ----
// The themes are written high for the bells; the lead and the whistle play them an octave lower.
const lead = (g) => dress(tune.add(note(-12)), 'lead').clip(.75).release(.06).gain(g)
  .delay(.18).delaytime(.304).delayfeedback(.3)
const whistle = (g) => dress(tune.add(note(-12)), 'whistle').clip(.95).release(.08).gain(g)
  .delay(.18).delaytime(.304).delayfeedback(.3)
const bellTune = (g) => dress(tune, 'bells').clip(2).release(.4).gain(g)
const keysTune = (g) => dress(tune.add(note(-12)), 'keys').clip(.6).release(.1).gain(g)

const softSinger = layer('melody', every(8, 3, 5.21).pick([bellTune(.72), whistle(.6), keysTune(.55)]))
const busySinger = layer('melody', weighted([3, 2], 8, 5.21).pick([lead(.72), whistle(.62)]))

// ---- chords, bass, sparkle ----
const stabs = (rhythms, g) => layer('chords', dress(
  n(choice(voicings, 4, .53)).add(n(root)).scale('C3:major'), 'keys')
  .struct(choice(rhythms, 4, .29)).clip(.35).release(.05).gain(g))

const bassline = (shapes, g) => layer('bass', dress(
  n(choice(shapes, 4, .87)).add(n(root)).scale('C2:major'), 'bass')
  .clip(.6).release(.05).gain(g))

const sparkle = layer('chords', dress(
  n(choice(sparkles, 4, 1.37)).add(n(root)).scale('C5:major'), 'bells')
  .degradeBy(.25).clip(1.5).release(.3).gain(.28))

// ---- drums ----
// the last bar of every 8 is sometimes a fill
const fillBar = mini('<0!7 [0|0|1]>')
const hats = (pattern, g) => s(pattern).gain(g).velocity(rand.range(.6, 1))
const drumFill = stack(
  s('[snare snare snare snare] [snare snare snare snare] [snare*4] [clap clap ~ ~]')
    .velocity(saw.range(.35, 1)).gain(.8),
  s('kick ~ ~ ~').gain(.37)
)

const bubbleDrums = stack(
  s('shaker*8').velocity('[1 .55 .75 .55]*2').gain(.45),
  hats('~ hat ~ hat ~ hat ~ hat', .55),
  s('<~ [~ ~ ~ clap]>').gain(.65)
)
const bounceDrums = fillBar.pick([stack(
  s('kick ~ ~ kick ~ ~ kick ~ | kick ~ ~ ~ kick ~ ~ [~ kick]').gain(.37),
  s('~ clap ~ clap').gain(.95),
  hats('~ hat ~ hat ~ hat ~ [hat hat]', .65),
  s('shaker*8').velocity('[1 .55 .75 .55]*2').gain(.32)
), drumFill])
const shineDrums = fillBar.pick([stack(
  s('kick*4').gain(.37),
  s('~ clap ~ clap').gain(1),
  s('~ ~ ~ ~ ~ ~ ~ snare | ~ ~ ~ ~ ~ snare ~ ~').velocity(.5).gain(.6),
  s('hat*16').velocity('[1 .45 .7 .45]*4').gain(.75),
  s('~ openhat ~ openhat ~ openhat ~ openhat').clip(.5).gain(.4)
), drumFill])

// ---- the three energies ----
const bubble = stack(
  softSinger,
  stabs(softStabs, .32),
  bassline(softBass, .38),
  layer('drums', bubbleDrums)
)
const bounce = stack(
  busySinger,
  stabs(busyStabs, .35),
  bassline(busyBass, .4),
  layer('drums', bounceDrums)
)
const shine = stack(
  busySinger,
  layer('melody', bellTune(.32)),
  sparkle,
  stabs(busyStabs, .35),
  bassline(busyBass, .42),
  layer('drums', shineDrums)
)

energy.pick([bubble, bounce, shine]).mul(gain(VOLUME)).early(SEED * SET_BARS)
