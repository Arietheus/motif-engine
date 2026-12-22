// "snow globe (endless)" - Christmas music that never ends
// A swung, easy shuffle with sleigh bells in eighth notes and a glockenspiel doubling the tune
// two octaves up. The chords lean on the old Christmas tricks: the major IV chord that melts
// into a minor iv6 and back home, the tune stepping down 6, flat 6, 5 over it, and chains of
// dominant chords going round the circle of fifths.
// Every 8 bars it picks a theme and a part, every 16 bars a key.
// The sleigh bells, glockenspiel, horn, violins, temple blocks, triangle and bass drum are
// recordings from VSCO 2: Community Edition (samples/winter), as are the double bass
// (samples/chamber); the piano is the Salamander grand, the celesta and choir are
// will-o'-the-wisp's, and the brushes are velvet hour's.
// Its twelve themes come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(116 / 4) // 116 beats a minute, 4 beats a bar; swung (see the last line)

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// Overall loudness: turn it down if it distorts, up if it's too quiet.
const VOLUME = .55

// ---------- THE THEMES ----------
// Each theme is 8 bars, written in C major:  < bar1 bar2 ... bar8 >
//   tune:   the melody, 8 steps a bar (eighth notes, played swung). ~ is a rest, @3 holds a
//           note for three steps, [a | b] picks a or b at random. Each bar's steps add up to 8.
//           Keep it between about G4 and A5, so the glockenspiel two octaves up stays in range.
//   chords: one chord per bar, or [two chords] for a bar that changes halfway
//           (see CHORDS below for the ones you can use).
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
const themes = [
  // set 1
  { name: 'first snow', set: 1, weight: 4,
    chords: 'C6 A7 Dm7 G7 [C6 Cmaj7] [E7 Am7] [Fmaj7 Fm6] [C6 G7]',
    tune: '<[~ g4 a4 c5 e5@3 d5] [c#5@4 ~ e5 g5 e5] [d5@3 c5 a4@3 f4] [g4@4 ~ f4 e4 d4]' +
          ' [e4 g4 c5 e5 d5@2 b4@2] [g#4@3 b4 c5@3 e5] [a5@3 g5 ab5@3 f5] [e5@6 ~@2 | e5@4 ~ g4 a4 b4]>' },
  { name: 'tinsel', set: 1, weight: 3,
    chords: 'C6 Caug C6 C7 F6 Fm6 [C6 A7] [D9 G13]',
    tune: '<[g5@2 e5 g5 a5@3 g5] [g#5@4 e5@2 c5@2] [a5@3 g5 e5@2 c5@2] [bb4@4 ~ c5 d5 e5]' +
          ' [f5@3 a5 c6@2 a5@2] [ab5@3 g5 f5@2 d5@2] [e5@3 c5 c#5@2 e5@2] [f#5@2 e5@2 d5@4 | f#5@2 e5@2 b4 a4 g4 f4]>' },
  { name: 'cocoa', set: 1, weight: 3,
    chords: 'Fmaj7 G13 Em7 A7 Dm7 G7 C6 [Dm7 G7]',
    tune: '<[c5@2 e5 f5 a5@3 g5] [f5@4 e5@2 d5@2] [g5@3 e5 b4@4] [c#5@4 ~ e5 g5 e5]' +
          ' [f5@3 a5 c5@2 d5@2] [b4@4 ~ d5 f5 a5] [g5@3 e5 c5@4] [d5@4 b4@4 | f5@3 e5 d5 b4 a4 g4]>' },
  { name: 'mittens', set: 1, weight: 3,
    chords: 'C6 Am7 Dm7 G7 C6 A7 [Dm7 G7] C6',
    tune: '<[e5 g5 ~ e5 a5@2 g5@2] [e5 g5 ~ e5 c5@4] [f5 a5 ~ f5 d5@2 e5@2] [d5@6 ~@2]' +
          ' [g5 a5 ~ g5 e5@2 c5@2] [c#5@3 e5 g5@2 e5@2] [f5@2 a5@2 g5@2 f5@2] [e5@6 ~@2 | e5@4 ~ g4 a4 b4]>' },
  // set 2
  { name: 'melting', set: 2, weight: 3,
    chords: 'Cmaj7 C7 Fmaj7 Fm6 C6 [Am7 D9] [Dm7 G7] C6',
    tune: '<[e5@3 d5 c5@2 b4@2] [c5@4 ~ c5 d5 e5] [a5@4 g5 f5 e5 c5] [ab5@4 g5 f5 d5 c5]' +
          ' [g5@6 ~ e5] [c5@3 b4 a4@2 f#4@2] [f4@3 a4 b4@2 d5@2] [c5@6 ~@2 | c5@4 ~ g4 a4 b4]>' },
  { name: 'evergreen', set: 2, weight: 3,
    chords: 'C6 E7 Am7 [Gm7 C7] Fmaj7 [Fm6 Bb9] [Em7 A7] [Dm7 G7]',
    tune: '<[g4@2 c5@2 e5@3 d5] [b4@4 g#4@2 b4@2] [c5@3 b4 a4@2 e5@2] [d5@2 bb4@2 c5@2 e5@2]' +
          ' [f5@3 e5 c5@4] [ab4@2 f4@2 d5@2 c5@2] [b4@3 g4 c#5@2 e5@2] [d5@4 b4@2 g4@2 | f5@4 d5 b4 g4 f4]>' },
  { name: 'chimney smoke', set: 2, weight: 2,
    chords: 'Fmaj7 Fm6 C6 A7 Dm7 [Fm6 Bb9] C6 [Dm7 G7]',
    tune: '<[a5@3 g5 f5@2 e5@2] [ab5@3 g5 f5@2 d5@2] [e5@6 ~ g4] [a4@3 c#5 e5@2 g5@2]' +
          ' [f5@4 e5 d5 c5 a4] [ab4@3 c5 d5@2 f5@2] [e5@6 ~@2] [~ a4 c5 e5 d5@2 b4@2]>' },
  { name: 'sled hill', set: 2, weight: 3,
    chords: 'C6 C7 Fmaj7 Fm6 Em7 A7 D9 G13',
    tune: '<[c5 e5 g5 a5 g5@2 e5@2] [g5@2 bb4@2 c5@2 e5@2] [a5@3 g5 f5 e5 c5 a4] [ab4@4 ~ c5 d5 f5]' +
          ' [g5@3 f#5 e5@2 b4@2] [c#5@3 e5 a5@2 g5@2] [f#5@3 e5 c5@2 a4@2] [b4@4 ~ a4 b4 d5 | b4@6 ~@2]>' },
  // set 3
  { name: 'window lights', set: 3, weight: 2,
    chords: 'Dm7 G13 Cmaj7 Am7 Dm7 G13 [Em7 Ebdim7] [Dm7 G7]',
    tune: '<[~ a4 c5 e5 f5@4] [e5@3 d5 b4@4] [c5@6 ~@2] [~ e5 g5 e5 c5@4]' +
          ' [d5@3 f5 a5@3 g5] [f5@3 e5 d5@2 b4@2] [g5@3 e5 f#5@2 eb5@2] [d5@4 b4@4 | d5@4 ~ g4 a4 b4]>' },
  { name: 'paper stars', set: 3, weight: 2,
    chords: 'Fmaj7 Em7 Dm7 [Fm6 Bb9] Cmaj7 A7 D9 [Dm7 G13]',
    tune: '<[c5@3 e5 a5@4] [g5@3 f#5 e5@2 b4@2] [a4@3 c5 f5@4] [ab5@2 f5@2 d5@3 c5]' +
          ' [b4@3 c5 e5@2 g5@2] [a5@3 g5 e5@2 c#5@2] [d5@3 e5 f#5@2 a5@2] [f5@4 e5@2 d5@2 | f5@3 e5 d5 b4 a4 g4]>' },
  { name: 'ribbon', set: 3, weight: 2,
    chords: 'Am7 D9 Gm7 C7 Fmaj7 Fm6 [Em7 A7] [Dm7 G7]',
    tune: '<[e5@3 c5 a4@2 c5@2] [f#5@4 e5@2 c5@2] [d5@3 bb4 g4@2 bb4@2] [e5@4 ~ d5 c5 bb4]' +
          ' [a4@3 c5 f5@2 a5@2] [ab5@4 f5@2 d5@2] [g5@3 e5 c#5@2 e5@2] [d5@4 b4@4 | f5@2 d5@2 b4 a4 g4 b4]>' },
  { name: 'hearth', set: 3, weight: 3,
    chords: 'Cmaj7 Em7 Fmaj7 G13 Am7 Fm6 [C6 A7] [D9 G7]',
    tune: '<[g4@2 b4 d5 e5@4] [d5@3 b4 g4@4] [a4@2 c5 e5 f5@4] [e5@4 ~ d5 b4 g4]' +
          ' [c5@2 e5 g5 a5@4] [ab5@4 ~ f5 d5 c5] [e5@3 g5 c#5@2 e5@2] [f#5@2 e5@2 d5@4 | f#5@2 a5@2 g5 f5 d5 b4]>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 80

// ---------- CHORDS ----------
// Each chord is its bass note | then the notes the piano's chords use, low to high: close,
// warm voicings in the middle of the keyboard, with the colour notes (6ths, 7ths and 9ths) in.
const CHORDS = {
  C6: 'c2 | e3 g3 a3 c4',      Cmaj7: 'c2 | e3 g3 b3 d4',   C7: 'c2 | e3 g3 bb3 d4',
  Dm7: 'd2 | f3 a3 c4 e4',     D9: 'd2 | f#3 a3 c4 e4',     Em7: 'e2 | g3 b3 d4 f#4',
  E7: 'e2 | g#3 b3 d4 e4',     F6: 'f2 | a3 c4 d4 f4',      Fmaj7: 'f2 | a3 c4 e4 g4',
  Fm6: 'f2 | ab3 c4 d4 f4',    Gm7: 'g1 | f3 a3 bb3 d4',    G7: 'g1 | f3 g3 b3 d4',
  G13: 'g1 | f3 a3 b3 e4',     Am7: 'a1 | e3 g3 c4 e4',     A7: 'a1 | e3 g3 c#4 e4',
  Bb9: 'bb1 | ab3 c4 d4 f4',   Ebdim7: 'eb2 | a3 c4 eb4 gb4', Caug: 'c2 | e3 g#3 c4 e4',
}

// ---------- KEYS ----------
// Every 16 bars it picks one of these keys (half steps away from C): B flat, C, D, E flat and F.
// The weights make C, home, come up most often.
const KEYS = [-2, 0, 2, 3, 5]
const KEY_WEIGHTS = [1, 3, 1, 1, 2]

// ---------- THE PARTS ----------
// Every 8 bars it picks one of these, by weight:
//   fireside: quiet. A soft piano with a celesta an octave above it, held chords, a choir
//             underneath, the double bass on long notes and a shake of sleigh bells now and then
//   swing:    the whole band. Piano on the tune with the glockenspiel doubling it, sleigh bells
//             in eighths, brushes on 2 and 4, a walking double bass, piano chords and soft horns
//   carol:    violins on the tune, horns holding the chords, the choir, the glockenspiel,
//             a triangle and the bass drum, and the sleigh bells on the beat
//   trot:     a sleigh ride. Temple blocks clip-clop, sleigh bells, the tune in octaves on the
//             piano with the glockenspiel, horns on the chord changes and the walking bass
const PART_WEIGHTS = { fireside: 2, swing: 4, carol: 3, trot: 2 }

// ---------- THE RHYTHMS ----------
// Piano chords: 8 steps a bar, 1 to 4 are the chord's notes. One is picked every 4 bars.
const compRhythms = [
  '~ ~ [1,2,3,4] ~ ~ ~ [1,2,3,4] ~',
  '[1,2,3,4]@3 [1,2,3,4] ~ ~ [1,2,3,4] ~',
  '~ ~ [1,2,3,4] ~ ~ [1,2,3,4] ~ ~',
  '~ ~ [1,2,3,4] ~ ~ ~ [1,2,3,4] [2,3,4]',
]
// the quiet part's chords: held, with the top two notes again near the end of the bar
const heldComp = '[1,2,3,4]@6 [3,4]@2'
// Walking double bass, one note a beat: 0 the root, 1 the fifth below it, 2 the third.
// The fourth beat leads into the next bar's chord from a half step below or above.
const walks = ['0 2 1 ~', '0 1 2 ~', '0 ~ 1 ~', '0 2 0 ~']
const leadIns = ['~ ~ ~ 3', '~ ~ ~ 4']
// the carol's bass: two long notes a bar
const twoFeel = ['0@2 1@2', '0@3 1', '0@4']
// the celesta's answers in the gap at the end of the tune's 4th and 8th bars
// (5 to 8 are the chord's notes an octave up)
const answers = ['~@4 5 6 7 8', '~@4 8 7 6 5', '~@5 6 7 8', '~@4 [5,8] ~ 6 7']

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more themes, written the same way as the ones above: each borrows the chords of one of
// these hosts, and its tune is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'C major', steps: 8, beat: 2, chords: CHORDS,
  hosts: ['first snow', 'mittens'],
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

// each chord as midi numbers: [its root, the four chord notes, the same four an octave up],
// and for the bass [root, the fifth below, the third, a half step below, a half step above]
const PC = { c: 0, 'c#': 1, db: 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, gb: 6, g: 7, 'g#': 8, ab: 8, a: 9, 'a#': 10, bb: 10, b: 11 }
const midi = x => { const m = /^([a-g][#b]?)(\d)$/.exec(x); return PC[m[1]] + 12 * (Number(m[2]) + 1) }
const VOICE = {}
const BASS = {}
for (const [name, text] of Object.entries(CHORDS)) {
  const [bass, hands] = text.split('|').map(s => s.trim())
  const notes = hands.split(/\s+/).map(midi)
  const root = midi(bass)
  const third = /m(?!aj)|dim/.test(name) ? 3 : 4
  VOICE[name] = [root, ...notes, ...notes.map(n => n + 12)]
  BASS[name] = [root, root - 5, root + third, root - 1, root + 1]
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
const key = steer.lock('key', weighted(KEY_WEIGHTS, 16, 4.27, 8).fmap(i => KEYS[i]))
const section = steer.lock('part', weighted(Object.values(PART_WEIGHTS), 8, 7.31), Object.keys(PART_WEIGHTS))

// turns steps up the chord into the notes of whatever chord is playing (h can be the harmony
// a beat early, for the bass's lead-ins)
const onChord = (shape, h = harmony, table = VOICE) => note(shape.fmap(i => c => table[c][i]).appLeft(h))
// the chord's own notes held for as long as each chord lasts (for the horns and the choir)
const heldChord = (steps) => stack(...steps.map(i => note(harmony.fmap(c => VOICE[c][i]))))
// the double bass never goes under E1, its lowest string
const noRumble = x => x.fmap(v => (v.note < 28 ? { ...v, note: v.note + 12 } : v))
// the glockenspiel's top note is C8: anything higher comes down an octave
const glockRange = x => x.fmap(v => (v.note > 105 ? { ...v, note: v.note - 12 } : v))
// a gentle swell over each 4 bars, so phrases breathe
const SWELL = [.86, .93, 1, .9]
const swell = (lo, hi) => signal(t => SWELL[((Math.floor(t) % 4) + 4) % 4]).mul(rand.range(lo, hi))
// the tune's phrases end on bars 4 and 8; this lets things play only there
const atEnds = '<0 0 0 1 0 0 0 1>'

// every sound goes through here: into the key, a little loose
const dress = (x, sound, k = key) => x.add(note(k)).s(sound).velocity(rand.range(.85, 1))
// a warm room for the band, a big hall for the strings, horns and choir, and an echo for the
// bells. (Orbits 7 to 9, which no other piece uses, so switching to this piece doesn't cut off
// the last piece's reverb with a click.)
const room = (x) => x.orbit(7).room(.28).roomsize(3)
const hall = (x) => x.orbit(8).room(.45).roomsize(6)
const sparkle = (x) => x.orbit(9).room(.4).roomsize(5).delay(.25).delaytime(60 / 116 * .75).delayfeedback(.25)

// ---- the tune ----
const pianoTune = (g, sound = 'piano') => layer('melody', room(dress(tune, sound)).velocity(swell(.8, .92))
  .clip(1.1).release(.25).gain(g))
// the tune in octaves. The tune, the octave under it and the chords each use a different
// layer of the piano, so a note they share never plays the same recording twice at once.
const pianoOctaves = (g) => stack(pianoTune(g), pianoTune(g * .6, 'piano_loud').add(note(-12)).lpf(2500))
const glockTune = (g) => layer('melody', sparkle(dress(tune.add(note(24)), 'glock').apply(glockRange))
  .velocity(swell(.8, .95)).clip(1).release(.6).hpf(600).gain(g))
const celestaTune = (g) => layer('melody', sparkle(dress(tune.add(note(12)), 'celesta')).velocity(swell(.8, .9))
  .clip(1.2).release(.5).lpf(5000).gain(g))
const violinTune = (g) => layer('melody', hall(dress(tune, 'violins')).velocity(swell(.85, .95)).attack(.03)
  .clip(1).release(.4).lpf(6000).gain(g))

// ---- piano chords ----
const pianoComp = (shape, g, sound = 'piano') => layer('chords', room(dress(onChord(shape), sound)).clip(.9).release(.15)
  .lpf(3200).velocity(rand.range(.7, .85)).gain(g))

// ---- double bass ----
const walkingBass = (g) => layer('bass', room(stack(
  dress(onChord(choice(walks, 4, .61), harmony, BASS), 'upright').apply(noRumble).clip(.95).gain(g),
  dress(onChord(choice(leadIns, 4, .83), harmony.early(1 / 4), BASS), 'upright', key.early(1 / 4))
    .apply(noRumble).clip(.95).gain(g * .8),
)).release(.12).lpf(1800))
const longBass = (lines, g) => layer('bass', room(dress(onChord(choice(lines, 4, .47), harmony, BASS), 'upright'))
  .apply(noRumble).clip(1).release(.2).lpf(1500).gain(g))

// ---- bells and drums ----
// sleigh bells: every eighth, leaning on beats 2 and 4, a different shake each time
const sleighBells = (g) => layer('drums', room(s('sleigh*8').n(irand(7)))
  .velocity(mini('.62 .45 .95 .45 .62 .45 .95 .5')).mul(gain(rand.range(.85, 1))).hpf(2500).gain(g))
const sleighBeat = (g) => layer('drums', room(s('~ sleigh ~ sleigh').n(irand(7))).velocity(rand.range(.8, 1)).hpf(2500).gain(g))
// a long shake of the bells leading into the next 8 bars
const shakeIn = (g) => layer('drums', hall(s('~@3 shake').mask(mini('<0 0 0 0 0 0 0 1>'))).hpf(2000).gain(g))
const brushes = (g) => layer('drums', room(s('~ brush ~ brush')).velocity(rand.range(.75, 1)).gain(g))
const hatFoot = (g) => layer('drums', room(s('~ chick ~ chick')).velocity(rand.range(.8, 1)).gain(g))
const bassDrum = (g, pattern = 'bdrum ~ ~ ~') => layer('drums', room(s(pattern).n(irand(2))).velocity(rand.range(.8, 1))
  .lpf(900).gain(g))
const ting = (g) => layer('drums', hall(s('<triangle ~>').n(irand(2))).velocity(rand.range(.8, 1)).gain(g))
// temple blocks: a horse's hooves, high and low, with the odd extra step
const clipClop = (g) => layer('drums', room(s('blocks*8').n(mini('<[0 1 0 1 0 1 0 1] [0 1 0 1 0 1 [0|2] 1]>')))
  .velocity(mini('1 .7 .85 .7 1 .7 .85 .75')).mul(gain(rand.range(.85, 1))).gain(g))

// ---- glockenspiel, celesta, horns, choir ----
const celestaAnswers = (g) => layer('chords', sparkle(dress(onChord(choice(answers, 8, 1.37)).add(note(24)).mask(mini(atEnds)), 'celesta'))
  .clip(1.2).release(.5).velocity(rand.range(.7, .85)).lpf(5000).gain(g))
// the celesta rings the chord's top note on every chord change
const celestaRing = (g) => layer('chords', sparkle(dress(note(harmony.fmap(c => VOICE[c][8] + 12)), 'celesta'))
  .clip(1.5).release(.5).lpf(5000).gain(g))
const hornPad = (g) => layer('pads', hall(dress(heldChord([1, 2, 3]), 'horn')).attack(.18).clip(1.02).release(.7)
  .lpf(2400).gain(g))
const hornStabs = (g) => layer('chords', hall(dress(onChord(mini('[1,2,3]@2 ~@6')), 'horn')).attack(.03).clip(.8)
  .release(.3).lpf(2600).velocity(rand.range(.75, .9)).gain(g))
const choir = (g) => layer('pads', hall(dress(heldChord([1, 3, 4]), 'choir')).attack(.4).clip(1.02).release(1)
  .lpf(3200).gain(g))

// ---- the four kinds of part ----
const firesidePart = stack(
  pianoTune(1.4, 'piano_soft'),
  celestaTune(.12),
  pianoComp(mini(heldComp), .42, 'piano'),
  choir(.12),
  longBass(['0@4', '0@3 1'], .6),
  shakeIn(.1),
)
const swingPart = stack(
  pianoTune(1.3),
  glockTune(.4),
  pianoComp(choice(compRhythms, 4, .53), .5, 'piano_soft'),
  walkingBass(.42),
  hornPad(.12),
  sleighBells(.4),
  brushes(.42),
  hatFoot(.22),
  bassDrum(.35, 'bdrum ~ bdrum ~'),
  celestaAnswers(.1),
  shakeIn(.16),
)
const carolPart = stack(
  violinTune(1.1),
  glockTune(.28),
  hornPad(.16),
  choir(.12),
  longBass(twoFeel, .7),
  pianoComp(mini(heldComp), .28, 'piano_soft'),
  sleighBeat(.32),
  ting(.25),
  bassDrum(.4),
  celestaRing(.16),
)
const trotPart = stack(
  pianoOctaves(1.15),
  glockTune(.38),
  pianoComp(choice(compRhythms, 4, .53), .4, 'piano_soft'),
  walkingBass(.42),
  hornStabs(.2),
  clipClop(.22),
  sleighBells(.34),
  brushes(.35),
  celestaAnswers(.1),
)

// swingBy(1/3, 4): every second eighth note comes a little late, which gives the shuffle
section.pick([firesidePart, swingPart, carolPart, trotPart]).swingBy(1 / 3, 4).mul(gain(VOLUME)).early(SEED * SET_BARS)
