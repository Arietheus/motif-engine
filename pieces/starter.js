// starter - the smallest piece that works with the page, to copy when you make your own.
// Two themes, three keys, two parts, all on the piano. See MAKING-A-PIECE.md.
setcpm(96 / 4) // 96 beats a minute, 4 beats a bar

// a new stream every time you press play. Put a number here (like 42) to hear the same one.
const SEED = Math.floor(Math.random() * 1000)

// ---------- THE THEMES ----------
// 4 bars each, in C major:  < bar1 bar2 bar3 bar4 >
// In a bar, notes share the time evenly. ~ is a rest, @3 makes a note 3 times as long,
// [c5,e5] plays two notes together and [a | b] picks one of them at random.
// chords: one per bar, by letter. The left hand plays that chord's root and fifth.
const themes = [
  { name: 'climb', weight: 2, chords: 'C F G C',
    tune: '<[c5 e5 g5 e5] [f5 a5 c6 a5] [g5 b5 d6 [b5 | g5]] [c6@3 ~]>' },
  { name: 'fall', weight: 1, chords: 'A F G G',
    tune: '<[e5 d5 c5 a4] [c5@2 a4 f4] [b4 d5 g5 f5] [e5@2 d5@2 | d5@4]>' },
]

// keys to wander through, in half steps from C: B♭, C and E♭
const KEYS = [-2, 0, 3]

// the parts, and how often each one comes up
const PART_WEIGHTS = { soft: 2, full: 1 }

// your own motif: when a listener taps one in on the page, it becomes two more themes here,
// on the chords of these two (4 steps a bar, a beat is 1 step). Nothing happens on strudel.cc.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'C major', steps: 4, beat: 1, chords: 'triads', hosts: ['climb', 'fall'],
}) ?? []))

// ======== machinery: copy it as it is ========
const dice = (k, salt) => {
  let h = Math.imul((k | 0) ^ Math.round(salt * 1000), 2654435761)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
// the page's Steer it panel talks to the piece through motifEngine; on strudel.cc it plays by itself
const steer = globalThis.motifEngine ?? { block: (k, bars) => Math.floor(k / bars), lock: (name, x) => x }
// ...and its mixer through motifEngine.layer: each sound says which layer it's in (list them in pieces.json)
const layer = globalThis.motifEngine?.layer ?? ((name, x) => x)
const every = (bars, n, salt, phrase = 1) => signal(t => Math.floor(t)).segment(1)
  .fmap(k => Math.floor(dice(steer.block(k, bars, phrase), salt) * n))
const weighted = (weights, bars, salt, phrase) => {
  const bag = weights.flatMap((w, i) => Array(w).fill(i))
  return every(bars, bag.length, salt, phrase).fmap(i => bag[i])
}

// a theme every 4 bars, a key every 8, a part every 8
const which = steer.lock('theme', weighted(themes.map(t => t.weight), 4, 0, 4), themes.map(t => t.name))
const key = steer.lock('key', every(8, KEYS.length, 3.71).fmap(i => KEYS[i]))
const section = steer.lock('part', weighted(Object.values(PART_WEIGHTS), 8, 9.13), Object.keys(PART_WEIGHTS))

const ROOTS = { C: 48, D: 50, E: 52, F: 53, G: 43, A: 45, B: 47 } // the low note of each chord (48 = C3)
const tune = which.pick(themes.map(t => note(mini(t.tune))))
const lows = which.pick(themes.map(t => note(mini('<' + t.chords.split(' ').map(c => ROOTS[c]).join(' ') + '>'))))

const piano = (x, sound, g) => x.add(note(key)).s(sound).gain(g).room(.4).roomsize(4)

// ======== the parts, in the same order as PART_WEIGHTS ========
const soft = stack(
  layer('melody', piano(tune, 'piano_soft', .6)),
  layer('chords', piano(lows.add(note("0,7")).struct("x ~ x ~"), 'piano_soft', .45)),
).lpf(2200)

const full = stack(
  layer('melody', piano(tune.add(note("0,-12")), 'piano_loud', .55)),
  layer('chords', piano(note("[0,12] 7 [0,12] 7").add(lows), 'piano', .5)),
)

section.pick([soft, full]).early(SEED * 8)
