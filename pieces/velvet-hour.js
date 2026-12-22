// "velvet hour (endless)" - a slow bossa nova with no singer: the cello sings the tune instead
// A soft nylon guitar plays the bossa rhythm under jazz chords (minor 9ths, 13ths and major 9ths
// that slide down by half steps), a plucked double bass and brushes keep it moving, a felted
// piano answers the tune, and a celesta rings on the chord changes.
// Every 8 bars it picks a theme and how full the band is, every 16 bars a key, and it keeps
// changing the guitar's rhythm, the bass line and the piano's answers.
// The cello, viola, flute, double bass, rim and shaker are recordings from VSCO 2: Community
// Edition (samples/chamber); the guitar and the soft drums are made from scratch (samples/bossa);
// the piano is the Salamander grand, and the celesta and choir are will-o'-the-wisp's.
// Its twelve themes come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(84 / 4) // 84 beats a minute, 4 beats a bar, with no swing

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a theme.
const SEED = Math.floor(Math.random() * 1000)

// Overall loudness: turn it down if it distorts, up if it's too quiet.
const VOLUME = .42

// ---------- THE THEMES ----------
// Each theme is 8 bars, written in D flat major:  < bar1 bar2 ... bar8 >
//   tune:   the melody, 8 steps a bar (eighth notes). ~ is a rest, @3 holds a note for three
//           steps, [a | b] picks a or b at random. Each bar's steps should add up to 8.
//           Keep it between about G3 and D5: that's where the cello sings best.
//   chords: one chord per bar, or [two chords] for a bar that changes halfway
//           (see CHORDS below for the ones you can use).
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
// The bossa tricks in here: ii-V-I loops (Ebm9 Ab13 Dbmaj9), the iii-VI turnaround with a
// darkened dominant (Fm9 Bb7b9), the rising half-diminished chord (Gbmaj9 Gm7b5), chords that
// slide down a half step at a time (Fm9 Em9 Ebm9), the borrowed minor iv (Gbm6) and the
// "backdoor" B9 that slips home to D flat.
const themes = [
  // set 1
  { name: 'from the window', set: 1, weight: 4,
    chords: 'Ebm9 Ab13 Dbmaj9 Db69 Ebm9 Ab13 [Fm9 Bb7b9] [Ebm9 Ab13]',
    tune: '<[~ bb3 db4 f4@3 eb4 db4] [eb4@4 ~ c4 db4 eb4] [f4@6 eb4 c4] [db4@5 ~@3]' +
          ' [~ bb3 db4 gb4@3 f4 eb4] [f4@4 ~ eb4 f4 ab4 | f4@4 ~ ab4 bb4 ab4]' +
          ' [ab4@3 g4 gb4@3 f4] [eb4@3 db4 c4@4]>' },
  { name: 'tram lights', set: 1, weight: 3,
    chords: 'Gbmaj9 Gm7b5 Dbmaj9 Bb7b9 Ebm9 Ab13 Dbmaj9 [Ebm9 Ab13]',
    tune: '<[~ db4 f4 ab4@4 gb4] [f4@3 db4 bb3@3 g3] [ab3 c4 db4 f4@4 ~] [~ f4 gb4 f4 d4@4]' +
          ' [eb4@3 f4 gb4@3 bb4] [ab4@4 f4 eb4 c4 eb4] [db4@6 ~@2] [~@4 bb3 c4 db4 eb4]>' },
  { name: 'rain on glass', set: 1, weight: 3,
    chords: 'Bbm9 Ebm9 Ab13 Dbmaj9 Gbmaj9 Fm9 [Ebm9 Ab13] Db69',
    tune: '<[~ f4 ab4 c5@3 bb4 ab4] [gb4@4 ~ f4 gb4 bb4] [ab4@3 gb4 f4@3 eb4] [f4@6 ~@2]' +
          ' [~ bb3 db4 f4@3 ab4 bb4] [ab4@4 g4 f4 eb4 c4] [db4@3 eb4 c4@4] [db4@5 ~@3 | db4@4 ~ eb4 f4 ab4]>' },
  { name: 'paper lanterns', set: 1, weight: 2,
    chords: 'Dbmaj9 Ebm9 Fm9 Gbmaj9 Fm9 Bb7b9 Ebm9 Ab13sus',
    tune: '<[ab3 c4 eb4 f4@5] [bb3 db4 f4 gb4@5] [c4 eb4 g4 ab4@5] [db4 f4 ab4 bb4@3 ~@2]' +
          ' [c5@3 ab4 g4@3 eb4] [f4@3 d4 b3@3 ab3] [gb4@3 f4 eb4@4] [~ db4 eb4 f4 gb4@4 | ~ f4 eb4 db4 eb4@4]>' },
  // set 2
  { name: 'slow slide', set: 2, weight: 3,
    chords: 'Fm9 Em9 Ebm9 Ab13 Dbmaj9 Bb7b9 Ebm9 [Ab13sus Ab7b9]',
    tune: '<[c5@3 ab4 g4@3 eb4] [b4@3 g4 f#4@3 d4] [bb4@3 gb4 f4@3 db4] [eb4@4 ~ c4 eb4 f4]' +
          ' [f4@3 eb4 c4@4] [~ d4 f4 ab4 gb4@4] [f4@4 gb4 f4 eb4 db4] [eb4@4 c4@4]>' },
  { name: 'back door', set: 2, weight: 3,
    chords: 'Dbmaj9 Gbmaj9 Gbm6 B9 Fm9 Bb7b9 Ebm9 [Ab13 Ab7b9]',
    tune: '<[~ f4 ab4 c5@4 ab4] [bb4@3 ab4 f4@4] [a4@3 gb4 eb4@4] [eb4@3 db4 b3@4]' +
          ' [c4 eb4 ab4 c5@4 ~] [b4@3 ab4 f4@4] [gb4@3 f4 eb4@4] [~ db4 eb4 f4 e4@4]>' },
  { name: 'last tram', set: 2, weight: 3,
    chords: 'Gbmaj9 Gbm6 Fm9 Bb7b9 Ebm9 Ab13 Dbmaj9 [Ebm9 Ab7b9]',
    tune: '<[~ ab4 bb4 db5@4 ~] [a4@3 gb4 eb4@4] [ab4@3 g4 f4@3 c4] [d4@4 ~ b3 d4 f4]' +
          ' [gb4@3 f4 db4@3 bb3] [c4@4 ~ eb4 f4 gb4] [f4@6 eb4 c4] [db4@4 c4@4]>' },
  { name: 'smoke rings', set: 2, weight: 2,
    chords: 'Ebm9 D9 Dbmaj9 Bbm9 Ebm9 E9 [Ebm9 Ab13] Dbmaj9',
    tune: '<[bb4@3 gb4 f4@3 db4] [e4@3 c4 f#4@4] [f4@6 ~ eb4] [db4@4 c4 bb3 ab3 c4]' +
          ' [~ gb4 bb4 db5@4 ~] [b4@3 g#4 f#4@4] [gb4@3 f4 eb4@3 c4] [db4@6 ~@2 | db4@4 ~ ab3 bb3 c4]>' },
  // set 3
  { name: 'half steps', set: 3, weight: 3,
    chords: 'Dbmaj9 Bbm9 Ebm9 Ab13 Fm9 E9 [Ebm9 D9] Dbmaj9',
    tune: '<[ab3 c4 db4 eb4 f4@4] [db4@3 c4 bb3@4] [~ eb4 gb4 bb4 ab4@3 gb4] [f4@6 ~@2]' +
          ' [ab4@3 g4 eb4@3 c4] [g#4@3 f#4 d4@3 b3] [gb4@3 f4 e4@4] [f4@5 ~@3]>' },
  { name: 'late cello', set: 3, weight: 2,
    chords: 'Gbmaj9 Fm9 Ebm9 Dbmaj9 Gbmaj9 Gm7b5 Ab13sus Ab13',
    tune: '<[bb4@8] [ab4@6 g4 f4] [gb4@8] [f4@6 ~@2]' +
          ' [~ db4 f4 ab4 bb4@4] [bb4@3 db5 g4@4] [gb4@4 f4@2 eb4@2] [c4@6 ~@2]>' },
  { name: 'sea glass', set: 3, weight: 3,
    chords: 'Dbmaj9 Bb7b9 Ebm9 Ab13 Fm9 Bb7b9 Ebm9 Ab13',
    tune: '<[~ c4 db4 eb4 f4@3 ab4] [ab4@3 f4 d4@4] [db5@3 bb4 gb4@4] [f4@4 ~ eb4 c4 eb4]' +
          ' [ab4@3 c5 g4@4] [f4@3 ab4 b3@4] [db4@3 eb4 f4 gb4 f4 eb4] [c4@4 ~ db4 eb4 f4 | c4@6 ~@2]>' },
  { name: 'blue hour', set: 3, weight: 2,
    chords: 'Bbm9 Gbmaj9 Ebm9 Ab13 Bbm9 Gbmaj9 Gm7b5 Ab13sus',
    tune: '<[db5@8] [bb4@6 ab4 f4] [gb4@8] [f4@6 ~@2]' +
          ' [~ f4 ab4 c5 db5@4] [db5@3 bb4 f4@4] [db5@4 bb4@2 g4@2] [gb4@4 f4@2 eb4@2]>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 64

// ---------- CHORDS ----------
// Each chord is its bass note | then the notes the guitar plays, low to high. These are the
// close, soft voicings of bossa guitar: the root goes in the bass, and the hands play the
// colour notes (the 3rd, 7th, 9th and 13th) in the middle of the keyboard.
const CHORDS = {
  Dbmaj9: 'db2 | f3 ab3 c4 eb4',   Db69: 'db2 | f3 bb3 eb4 ab4',
  Ebm9: 'eb2 | gb3 bb3 db4 f4',    Ab13: 'ab1 | gb3 bb3 c4 f4',
  Ab13sus: 'ab1 | gb3 bb3 db4 f4', Ab7b9: 'ab1 | gb3 a3 c4 e4',
  Fm9: 'f2 | ab3 c4 eb4 g4',       Bb7b9: 'bb1 | ab3 b3 d4 gb4',
  Bbm9: 'bb1 | ab3 c4 db4 f4',     Gbmaj9: 'gb2 | bb3 db4 f4 ab4',
  Gbm6: 'gb2 | a3 db4 eb4 gb4',    Gm7b5: 'g2 | f3 bb3 db4 g4',
  Em9: 'e2 | g3 b3 d4 f#4',        E9: 'e2 | g#3 b3 d4 f#4',
  D9: 'd2 | f#3 c4 e4 g#4',        B9: 'b1 | a3 c#4 d#4 f#4',
}

// ---------- KEYS ----------
// Every 16 bars it picks one of these keys (half steps away from D flat): A flat, B, D flat
// and E flat. The weights make D flat, home, come up most often.
const KEYS = [-5, -2, 0, 2]
const KEY_WEIGHTS = [1, 1, 3, 1]

// ---------- HOW FULL THE BAND IS ----------
// Every 8 bars it picks one of these, by weight:
//   guitar:  just the guitar, a flute playing the tune softly, a little shaker and the celesta
//   band:    the whole band: the cello sings the tune, the felted piano answers it, the double
//            bass, a cross-stick on the bossa clave, shaker, the hi-hat foot and a soft kick
//   strings: the band, softer, with violas holding the chords and the choir underneath
//   hush:    no guitar and no drums: the cello with the violas, the choir and the flute
const ENERGY_WEIGHTS = { guitar: 2, band: 4, strings: 3, hush: 1 }

// ---------- THE RHYTHMS ----------
// Guitar: 8 steps a bar. 0 is the bass note (the thumb), 1 to 4 the chord's notes (the fingers).
// The classic bossa: the thumb on beats 1 and 3, the fingers on 1, 2 and just after 3.
// One is picked every 4 bars.
const guitarRhythms = [
  '[0,1,2,3,4] ~ [1,2,3,4] ~ 0 [1,2,3,4] ~ ~',
  '[0,1,2,3,4] [1,2,3,4] ~ [1,2,3,4] 0 ~ [1,2,3,4] ~',
  '[0,1,2,3,4] ~ [2,3,4] [1,2,3,4] 0 ~ [1,2,3,4] ~',
  '[0,1,2,3,4] ~ ~ [1,2,3,4] 0 [1,2,3,4] ~ ~',
]
// in the quiet guitar part it leaves beat 2 out
const quietGuitar = '[0,1,2,3,4] ~ ~ ~ 0 [1,2,3,4] ~ ~'
// Some bars end with the next bar's chord played an eighth early, as bossa guitarists do
// (1 = this bar does, for each of the 8 bars of a theme).
const anticipate = '<0 1 0 1 0 1 1 0>'
// Double bass: 0 is the root, 1 the fifth below it. Long notes on 1 and 3, and a quiet note
// just before each (the pickups). One is picked every 4 bars.
const bassLines = ['0@3 ~ 0@3 ~', '0@3 ~ 1@3 ~', '0@4 1@4', '0@3 ~ 1@2 0@2']
const pickups = ['~@3 1 ~@3 0', '~@3 0 ~@3 1', '~@7 1', '~@3 1 ~@3 ~']
// The felted piano's answers: in the gap at the end of the tune's 4th and 8th bars, a few
// chord notes an octave above the guitar (5 to 8 count up the chord, like 1 to 4 do).
const answers = ['~@4 5 6 7 ~', '~@4 8 7 6 5', '~@5 [6,8] ~ 5', '~@4 6 ~ 7 8', '~@3 7 8 7 6 ~']
// The flute's answers in the hush part: fewer notes, held longer.
const fluteAnswers = ['~@4 7@2 6@2', '~@5 8@3', '~@4 6 7@3']

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more themes, written the same way as the ones above: each borrows the chords of one of
// these hosts, and its tune is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'Db major', steps: 8, beat: 2, chords: CHORDS,
  hosts: ['from the window', 'rain on glass'],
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

// each chord as midi numbers: [root on the guitar's low strings, the four guitar notes,
// the same four an octave up]
// and, for the bass, [root, the fifth below it]
const PC = { c: 0, 'c#': 1, db: 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, gb: 6, g: 7, 'g#': 8, ab: 8, a: 9, 'a#': 10, bb: 10, b: 11 }
const midi = x => { const m = /^([a-g][#b]?)(\d)$/.exec(x); return PC[m[1]] + 12 * (Number(m[2]) + 1) }
const VOICE = {}
const BASS = {}
for (const [name, text] of Object.entries(CHORDS)) {
  const [bass, hands] = text.split('|').map(s => s.trim())
  const notes = hands.split(/\s+/).map(midi)
  const root = midi(bass)
  VOICE[name] = [40 + (((root - 40) % 12) + 12) % 12, ...notes, ...notes.map(n => n + 12)]
  BASS[name] = [root, root - 5]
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
const key = steer.lock('key', weighted(KEY_WEIGHTS, 16, 3.71, 8).fmap(i => KEYS[i]))
const energy = steer.lock('part', weighted(Object.values(ENERGY_WEIGHTS), 8, 9.13), Object.keys(ENERGY_WEIGHTS))

// turns steps up the chord into the notes of whatever chord is playing (h can be the harmony
// an eighth early, for the guitar's anticipations)
const onChord = (shape, h = harmony, table = VOICE) => note(shape.fmap(i => c => table[c][i]).appLeft(h))
// the chord's own notes held for as long as each chord lasts (for the strings and the choir)
const heldChord = (steps) => stack(...steps.map(i => note(harmony.fmap(c => VOICE[c][i]))))
// the double bass never goes under E1, the lowest string
const noRumble = x => x.fmap(v => (v.note < 28 ? { ...v, note: v.note + 12 } : v))
// the guitar's thumb plays the root on the low strings (E2 and up), whatever the key
const thumb = x => x.fmap(v => (v.note < 38 ? { ...v, note: v.note + 12 } : v))
// a gentle swell over each 4 bars, so phrases breathe
const SWELL = [.86, .93, 1, .9]
const swell = (lo, hi) => signal(t => SWELL[((Math.floor(t) % 4) + 4) % 4]).mul(rand.range(lo, hi))
// the tune's phrases end on bars 4 and 8; this lets things play only there (or not there)
const atEnds = '<0 0 0 1 0 0 0 1>'

// every sound goes through here: into the key, a little loose
const dress = (x, sound, k = key) => x.add(note(k)).s(sound).velocity(rand.range(.85, 1))
// a small, close room for the band; a slightly bigger one for the strings and choir;
// the celesta gets its own, with the echo. (Orbits 4 to 6, which no other piece uses, so
// switching to this piece doesn't cut off the last piece's reverb with a click.)
const nearby = (x) => x.orbit(4).room(.22).roomsize(2.5)
const hall = (x) => x.orbit(5).room(.35).roomsize(4.5)

// ---- the tune ----
const cello = (g) => layer('melody', hall(dress(tune, 'cello')).velocity(swell(.85, .95)).attack(.02).clip(1).release(.35).gain(g))
const flute = (g) => layer('melody', hall(dress(tune.add(note(12)), 'flute')).velocity(swell(.8, .9)).clip(.98).release(.3).gain(g))

// ---- guitar ----
const guitar = (shape, g) => layer('chords', nearby(dress(onChord(shape), 'nylon').apply(thumb)).lpf(2800).clip(1.6).release(.12)
  .velocity(rand.range(.78, .92)).gain(g))
// the anticipations: the next bar's chord, played on the last eighth of this one
const ahead = (g) => layer('chords', nearby(dress(onChord(mini('~@7 [1,2,3,4]').mask(mini(anticipate)), harmony.early(1 / 8)),
  'nylon', key.early(1 / 8)).apply(thumb)).lpf(2800).clip(1.4).release(.12).velocity(rand.range(.75, .85)).gain(g))

// ---- double bass ----
const upright = (g) => layer('bass', nearby(stack(
  dress(onChord(choice(bassLines, 4, .61), harmony, BASS), 'upright').apply(noRumble).clip(1).gain(g),
  dress(onChord(choice(pickups, 4, .83), harmony, BASS), 'upright').apply(noRumble).clip(1).gain(g * .55),
)).release(.15).lpf(1800))

// ---- drums ----
// the cross-stick on the bossa clave, two bars long
const clave = (g) => layer('drums', nearby(s('<[x ~ ~ x ~ ~ x ~] [~ ~ x ~ ~ x ~ ~]>').s('rim')).lpf(5000)
  .velocity(rand.range(.75, .95)).gain(g))
// shaker in sixteenths, leaning on the offbeats, a different take each time
const shaker = (g) => layer('drums', nearby(s('shaker*16').n(irand(8))).velocity(mini('.55 .8 .65 .95').fast(4))
  .mul(gain(rand.range(.85, 1))).hpf(1500).gain(g))
const chick = (g) => layer('drums', nearby(s('~ chick ~ chick').s('chick')).velocity(rand.range(.8, 1)).gain(g))
const brush = (g) => layer('drums', nearby(s('~ brush ~ [brush ~ ~ brush]').s('brush')).velocity(rand.range(.7, 1)).gain(g))
const kick = (g) => layer('drums', nearby(stack(s('kick@3 ~ kick@3 ~').gain(g), s('~@3 kick ~@3 kick').gain(g * .45)).s('kick'))
  .velocity(rand.range(.85, 1)))

// ---- piano, celesta, strings and choir ----
// a felted piano: the soft piano with its brightness taken off
const pianoAnswers = (g) => layer('chords', nearby(dress(onChord(choice(answers, 8, 1.37)).mask(mini(atEnds)), 'piano_soft'))
  .lpf(1900).clip(1.6).release(.3).velocity(rand.range(.7, .85)).gain(g))
const fluteAnswer = (g) => layer('melody', hall(dress(onChord(choice(fluteAnswers, 8, 2.41)).mask(mini(atEnds)), 'flute'))
  .clip(1).release(.3).velocity(rand.range(.75, .85)).gain(g))
// the celesta rings one note on every chord change, with an echo a dotted eighth later
const celesta = (g) => layer('chords', dress(note(harmony.fmap(c => VOICE[c][8])), 'celesta')
  .orbit(6).room(.3).roomsize(3).delay(.35).delaytime(60 / 84 * .75).delayfeedback(.3)
  .clip(1.5).release(.4).lpf(4500).gain(g))
const violas = (g) => layer('pads', hall(dress(heldChord([1, 2, 3, 4]), 'viola')).attack(.25).clip(1.02).release(.8)
  .lpf(3200).gain(g))
const choir = (g) => layer('pads', hall(dress(heldChord([1, 3, 4]), 'choir')).attack(.5).clip(1.02).release(1)
  .lpf(3000).gain(g))

// ---- the four kinds of part ----
const guitarPart = stack(
  guitar(mini(quietGuitar), .24),
  ahead(.14),
  flute(1.05),
  pianoAnswers(1.2),
  shaker(.25),
  celesta(.12),
)
const bandPart = stack(
  cello(1.2),
  pianoAnswers(1.4),
  guitar(choice(guitarRhythms, 4, .53), .2),
  ahead(.14),
  upright(.75),
  clave(.3),
  shaker(.17),
  chick(.22),
  kick(.42),
  celesta(.14),
)
const stringsPart = stack(
  cello(1.2),
  pianoAnswers(1.25),
  guitar(choice(guitarRhythms, 4, .53), .17),
  ahead(.12),
  upright(.68),
  violas(.24),
  choir(.1),
  brush(.35),
  shaker(.17),
  chick(.25),
  celesta(.12),
)
const hushPart = stack(
  cello(1.2),
  fluteAnswer(1),
  violas(.26),
  choir(.18),
  celesta(.14),
)

energy.pick([guitarPart, bandPart, stringsPart, hushPart]).mul(gain(VOLUME)).early(SEED * SET_BARS)
