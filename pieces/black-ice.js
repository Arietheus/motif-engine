// "black ice (endless)" - drift phonk: a crushed cowbell riff over a distorted 808, plays
// forever and never the same way twice.
// Every 8 bars it picks what kind of part comes next (the drop, a switch, a rush, a slow
// half-time part or a break), every 16 bars a riff, every 32 bars a key, and it keeps changing
// the 808 line, the hat rolls and the fills. The cowbell never plays a riff quite the same way
// twice: some notes stutter or jump an octave, more so in the rush.
// All the sounds are made from scratch for this piece (samples/garage), not Strudel's own.
// Its twelve riffs come in three sets. One set plays at a time, and every three minutes
// or so it moves on to the next, so a long listen keeps changing.
setcpm(145 / 4) // 145 beats a minute, 4 beats a bar

// SEED decides where the endless stream starts. Random = a new stream every time you press play.
// Put a number here (like 42) to hear the same stream again, e.g. while you edit a riff.
const SEED = Math.floor(Math.random() * 1000)

// Overall loudness: turn it down if it distorts, up if it's too quiet.
const VOLUME = .26

// ---------- THE RIFFS ----------
// Each theme is 2 bars, written in D phrygian (D minor with a flat 2nd: d eb f g a bb c),
// the dark scale most cowbell riffs live in.  < bar1 bar2 >
//   riff:   the cowbell, 16 steps a bar (sixteenth notes). ~ is a rest. A bar of 12 steps
//           plays in triplets instead.
//   answer: a second riff for the switch parts, the same length.
//   roots:  where the 808 and the drone sit, two per bar (one per half bar).
//   weight: how often it gets picked compared with the others (bigger = more often).
//   set:    which set of main themes it belongs to (see MAIN THEMES below).
// To add your own: copy a line, change the notes, and give it a weight.
const themes = [
  // set 1
  { name: 'black ice', set: 1, weight: 4, roots: '<[d d] [bb a]>',
    riff:   '<[d5 ~ ~ d5 ~ ~ d5 ~ eb5 ~ ~ d5 ~ ~ a4 ~] [bb4 ~ ~ bb4 ~ ~ a4 ~ ~ ~ a4 ~ bb4 ~ ~ ~]>',
    answer: '<[f5 ~ ~ eb5 ~ ~ d5 ~ eb5 ~ ~ f5 ~ ~ a5 ~] [g5 ~ ~ f5 ~ ~ eb5 ~ ~ ~ d5 ~ eb5 ~ ~ ~]>' },
  { name: 'tail lights', set: 1, weight: 3, roots: '<[d d] [g a]>',
    riff:   '<[d5 ~ d5 ~ eb5 ~ d5 ~ a4 ~ bb4 ~] [a4 ~ a4 ~ bb4 ~ c5 ~ bb4 ~ a4 ~]>',
    answer: '<[a5 ~ a5 ~ bb5 ~ a5 ~ f5 ~ eb5 ~] [d5 ~ d5 ~ eb5 ~ f5 ~ eb5 ~ d5 ~]>' },
  { name: 'cold start', set: 1, weight: 3, roots: '<[d d] [c bb]>',
    riff:   '<[d5 ~ d5 d5 ~ ~ eb5 ~ d5 ~ ~ c5 ~ ~ a4 ~] [bb4 ~ bb4 bb4 ~ ~ c5 ~ bb4 ~ ~ a4 ~ ~ ~ ~]>',
    answer: '<[a5 ~ a5 a5 ~ ~ bb5 ~ a5 ~ ~ g5 ~ ~ f5 ~] [g5 ~ g5 g5 ~ ~ a5 ~ g5 ~ ~ f5 ~ ~ eb5 ~]>' },
  { name: 'smoke signal', set: 1, weight: 2, roots: '<[d d] [g g]>',
    riff:   '<[d5 ~ ~ ~ ~ ~ d5 ~ ~ ~ eb5 ~ ~ ~ d5 ~] [g4 ~ ~ ~ ~ ~ g4 ~ ~ ~ a4 ~ ~ ~ bb4 ~]>',
    answer: '<[f5 ~ ~ ~ ~ ~ eb5 ~ ~ ~ d5 ~ ~ ~ eb5 ~] [d5 ~ ~ ~ ~ ~ c5 ~ ~ ~ bb4 ~ ~ ~ a4 ~]>' },
  // set 2
  { name: 'night shift', set: 2, weight: 3, roots: '<[d d] [bb a]>',
    riff:   '<[~ ~ d5 ~ ~ ~ d5 ~ ~ ~ eb5 ~ ~ ~ f5 ~] [~ ~ eb5 ~ ~ ~ d5 ~ ~ ~ bb4 ~ ~ ~ a4 ~]>',
    answer: '<[~ ~ a5 ~ ~ ~ a5 ~ ~ ~ bb5 ~ ~ ~ a5 ~] [~ ~ g5 ~ ~ ~ f5 ~ ~ ~ eb5 ~ ~ ~ d5 ~]>' },
  { name: 'red smoke', set: 2, weight: 3, roots: '<[d d] [bb a]>',
    riff:   '<[d5 d5 ~ a4 ~ ~ d5 ~ ~ eb5 ~ d5 ~ a4 ~ ~] [bb4 bb4 ~ f4 ~ ~ bb4 ~ ~ c5 ~ bb4 ~ a4 ~ ~]>',
    answer: '<[d5 ~ f5 ~ a5 ~ f5 ~ eb5 ~ d5 ~ eb5 ~ ~ ~] [bb4 ~ d5 ~ f5 ~ d5 ~ c5 ~ bb4 ~ a4 ~ ~ ~]>' },
  { name: 'overpass', set: 2, weight: 3, roots: '<[d d] [f eb]>',
    riff:   '<[d5 ~ f5 d5 ~ a4 d5 ~ eb5 d5 ~ ~] [f5 ~ eb5 d5 ~ c5 eb5 ~ d5 c5 ~ ~]>',
    answer: '<[a5 ~ a5 g5 ~ f5 g5 ~ a5 bb5 ~ ~] [c6 ~ bb5 a5 ~ g5 bb5 ~ a5 g5 ~ ~]>' },
  { name: 'sideways', set: 2, weight: 2, roots: '<[d d] [eb d]>',
    riff:   '<[d5 eb5 ~ d5 ~ f#5 ~ d5 eb5 ~ d5 ~ a4 ~ ~ ~] [bb4 a4 ~ bb4 ~ eb5 ~ d5 ~ ~ eb5 ~ d5 ~ ~ ~]>',
    answer: '<[a5 bb5 ~ a5 ~ g5 ~ f#5 ~ ~ eb5 ~ d5 ~ ~ ~] [eb5 f#5 ~ eb5 ~ d5 ~ eb5 ~ ~ f#5 ~ a5 ~ ~ ~]>' },
  // set 3
  { name: 'hairpin', set: 3, weight: 2, roots: '<[d c] [bb a]>',
    riff:   '<[a5 ~ ~ g5 ~ ~ f5 ~ eb5 ~ ~ d5 ~ ~ eb5 ~] [f5 ~ ~ eb5 ~ ~ d5 ~ ~ ~ c5 ~ d5 ~ ~ ~]>',
    answer: '<[d5 ~ ~ d5 ~ ~ eb5 ~ d5 ~ ~ d5 ~ ~ eb5 ~] [f5 ~ ~ f5 ~ ~ eb5 ~ ~ ~ d5 ~ eb5 ~ ~ ~]>' },
  { name: 'drift', set: 3, weight: 2, roots: '<[d d] [eb d]>',
    riff:   '<[d5 ~ eb5 ~ f#5 ~ ~ eb5 ~ ~ d5 ~ ~ ~ ~ ~] [d5 ~ eb5 ~ f#5 ~ g5 ~ f#5 ~ eb5 ~ d5 ~ ~ ~]>',
    answer: '<[a5 ~ ~ a5 ~ ~ g5 ~ f#5 ~ ~ eb5 ~ ~ d5 ~] [eb5 ~ ~ eb5 ~ ~ f#5 ~ eb5 ~ ~ d5 ~ ~ ~ ~]>' },
  { name: 'redline', set: 3, weight: 3, roots: '<[d d] [bb c]>',
    riff:   '<[a4 ~ d5 ~ a4 ~ d5 ~ eb5 ~ d5 ~ a4 ~ c5 ~] [bb4 ~ f5 ~ bb4 ~ f5 ~ eb5 ~ d5 ~ c5 ~ ~ ~]>',
    answer: '<[d5 ~ a5 ~ d5 ~ a5 ~ bb5 ~ a5 ~ f5 ~ g5 ~] [f5 ~ d6 ~ f5 ~ d6 ~ c6 ~ bb5 ~ a5 ~ ~ ~]>' },
  { name: 'last exit', set: 3, weight: 3, roots: '<[d bb] [c a]>',
    riff:   '<[d5 d5 ~ f5 ~ d5 bb4 bb4 ~ d5 ~ bb4] [c5 c5 ~ eb5 ~ c5 a4 a4 ~ c5 ~ eb5]>',
    answer: '<[a5 a5 ~ f5 ~ a5 f5 f5 ~ d5 ~ f5] [g5 g5 ~ eb5 ~ g5 eb5 eb5 ~ c5 ~ a4]>' },
]

// ---------- MAIN THEMES ----------
// The themes come in sets (set: 1, 2 or 3 above). Only one set plays at a time, and every
// SET_BARS bars (about three minutes) the piece moves on to the next set, so a long listen keeps
// moving through different main themes. Holding a theme from the page still holds it,
// whichever set it's in. To change how long a set lasts, change SET_BARS.
const SET_BARS = 112

// ---------- KEYS ----------
// Every 32 bars it picks one of these keys (half steps away from D): C, D and E flat.
// The weights make D, home, come up most.
const KEYS = [-2, 0, 1]
const KEY_WEIGHTS = [1, 3, 1]

// ---------- THE PARTS ----------
// Every 8 bars it picks one of these, by weight:
//   drop:   the riff, a four-on-the-floor kick with the 808 on every kick, claps and snares on
//           2 and 4, sixteenth hats with fast rolls, and the drone pumping around the kick
//   switch: the same beat with the theme's answer riff (or, for the low riffs, the riff an
//           octave up) and open hats
//   rush:   the wildest part: the 808 bouncing in eighth notes between its note and the octave,
//           extra kicks, snare rolls, thirty-second-note hats and the riff at its most chaotic
//   half:   a slower-feeling half-time beat (snare on 3), like the old Memphis tapes
//   break:  no kick: the riff, the drone and long 808 notes, then a snare roll into what's next
const PART_WEIGHTS = { drop: 4, switch: 3, rush: 3, half: 1, break: 1 }

// ---------- CHAOS ----------
// How wild the cowbell plays its riff, from 0 (exactly as written) to about .5: the chance that
// a note stutters into two quick hits or jumps an octave. The rush part uses twice as much.
const CHAOS = .25

// ---------- 808 ----------
// Half steps from the root (-5 = the fifth below, 12 = an octave up), in sixteenths: @4 holds
// a note for 4 sixteenths (a beat), and each bar adds up to 16. One is picked every 4 bars.
// The 808 lands on every kick, so the low end never drops out.
const drop808 = ['0@4 0@4 0@4 0@4', '0@3 0@3 0@2 0@4 0@2 0@2', '0@4 0@2 0@2 0@4 0@3 -5',
                 '0@3 0@3 0@2 0@3 0@3 0@2']
const rush808 = ['0@2 0@2 12@2 0@2 0@2 0@2 12@2 0@2', '0@2 0 0 0@2 12@2 0@2 0 0 0@2 7@2',
                 '0@3 0@3 0@2 12@2 0@2 0@2 0@2']
const half808 = ['0@10 0@6', '0@7 -5@3 0@6', '0@6 0@4 0@6']
const break808 = ['0@16', '0@8 -5@8']
// Now and then an 808 note starts a fifth higher and slides down onto its note.
const SLIDES = .08

// ---------- HATS ----------
// 16 steps a bar. [hat*2] is a quick double, [hat*3] a triplet roll, [hat*4] a fast buzz.
// One is picked every bar, and every hit gets a different strength.
const dropHats = ['hat*16', 'hat hat hat hat hat hat [hat*3] hat hat hat hat hat hat [hat*2] [hat*3] hat',
                  'hat hat [hat*2] hat hat hat hat hat hat hat [hat*2] hat [hat*4] [hat*4] hat hat',
                  'hat hat hat hat [hat*3] [hat*3] hat hat hat hat hat hat hat [hat*3] [hat*4] ~',
                  '[hat*2] hat hat [hat*2] hat hat [hat*3] hat [hat*2] hat hat [hat*2] [hat*4] hat [hat*3] hat']
const rushHats = ['hat*32', '[hat*2] [hat*2] [hat*3] [hat*2] [hat*2] [hat*2] [hat*4] [hat*2]',
                  'hat*16 [hat*24]', '[hat*3] [hat*2] [hat*2] [hat*3] [hat*2] [hat*4] [hat*2] [hat*6]']
const halfHats = ['hat ~ hat ~ hat ~ hat ~ hat ~ hat ~ hat ~ [hat*3] ~',
                  'hat ~ hat ~ hat ~ [hat*3] ~ hat ~ hat ~ [hat*4] [hat*4] hat ~']

// ---------- YOUR OWN MOTIF ----------
// On the page, a listener can tap in a short tune of their own. When they do, it arrives here and
// becomes two more riffs, written the same way as the ones above: each borrows the roots of one of
// these hosts, and its riff (and its answer) is made from the listener's notes, in this key and range.
// While a motif is set the piece plays those (the Theme menu can still hold any other one).
// Pasted into strudel.cc there's no page, so nothing is added.
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'D phrygian', steps: 16, beat: 4, chords: 'triads',
  harmony: 'roots', tune: 'riff', answer: 'answer', fill: 'repeat', notes: 'short',
  hosts: ['black ice', 'cold start'],
}) ?? []))

// ======== the machinery below - no need to touch it to add riffs ========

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

// the main themes: only the set that's on now gets picked from, and the sets take turns,
// one every SET_BARS bars (the Variety slider stretches that too, and Still stays on the set)
const SETS = [...new Set(themes.map(t => t.set ?? 1))]
const mainThemes = (bars, phrase) => signal(t => Math.floor(t)).segment(1).fmap(k => {
  const set = SETS[steer.block(k, SET_BARS, phrase) % SETS.length]
  const bag = themes.flatMap((t, i) => ((t.set ?? 1) === set ? Array(t.weight).fill(i) : []))
  return bag[Math.floor(dice(steer.block(k, bars, phrase), 0) * bag.length)]
})
const which = steer.lock('theme', mainThemes(16, 2), themes.map(t => t.name))
const riff = which.pick(themes.map(t => note(mini(t.riff))))
const answer = which.pick(themes.map(t => note(mini(t.answer))))
const root = which.pick(themes.map(t => note(mini(t.roots))))
const key = steer.lock('key', weighted(KEY_WEIGHTS, 32, 3.71).fmap(i => KEYS[i]))
const part = steer.lock('part', weighted(Object.values(PART_WEIGHTS), 8, 9.13), Object.keys(PART_WEIGHTS))

// the 4th and 8th bars of every 8 are sometimes a fill: 1 = a snare roll, 2 = everything stops
// on beat 4, 3 = everything stutters on beat 4 (each hit played twice as fast)
const fill = mini('<0!3 [0|0|0|3] 0!3 [0|1|2|3]>')
const ending = (x) => fill.pick([x, x, x.mask('1 1 1 0'), stack(x.mask('1 1 1 0'), x.mask('0 0 0 1').ply(2))])

// ---- cowbell ----
// a little uneven, the way a hand plays it, and a little room around it. Anything that would
// land above F6 comes down an octave, so the cowbell never gets thin and piercing.
// (adding the key turns the note names into numbers, 89 = F6)
const fold = (x) => x.withValue(v => typeof v.note === 'number' && v.note > 89 ? { ...v, note: v.note - 12 } : v)
// chaos: some notes stutter into two quick hits, some jump up or down an octave (a jump, never
// a slide, so nothing squeaks)
const jump = (amount) => rand.fmap(r => {
  const x = (r * 13.7) % 1
  return x < amount * .6 ? 12 : x > 1 - amount * .3 ? -12 : 0
})
const wild = (x, amount) => amount > 0
  ? x.add(note(jump(amount))).sometimesBy(amount * .5, y => y.ply(2)) : x
const cowbell = (x, g, amount = CHAOS) => layer('melody', fold(wild(x, amount).add(note(key))).s('cowbell').clip(2).release(.05)
  .velocity(rand.range(.75, 1)).room(.15).roomsize(2).gain(g))
// in a switch: the answer riff, or the riff an octave up (a touch quieter, so it doesn't sting).
// Only riffs that stay at or below F5 go up an octave; the higher ones always use the answer.
const PITCH = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const top = (riff) => Math.max(...riff.match(/[a-g][#b]?\d/g).map(n =>
  12 * (+n.slice(-1) + 1) + PITCH[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0)))
const upOrAnswer = which.pick(themes.map(t => top(t.riff) <= 77
  ? cowbell(note(mini(t.riff)).add(note(12)), .42) : cowbell(note(mini(t.answer)), .5)))
const switchBell = every(4, 2, 4.4).pick([cowbell(answer, .5), upOrAnswer])

// ---- 808 ----
// a clean sine for the weight and a distorted copy on top so it's heard on small speakers
const slide = rand.fmap(r => (r * 9.7) % 1 < SLIDES)
const eight = (shapes, g) => {
  const notes = note(choice(shapes, 4, .87)).add(root.add(note(-12))).add(note(key))
  return layer('bass', stack(
    notes.s(slide.fmap(d => d ? 'subdrop' : 'sub')).gain(g),
    notes.s(slide.fmap(d => d ? 'dirtdrop' : 'dirt')).gain(g * .7),
  ).clip(1).release(.06))
}

// ---- the drone, pumping ----
// it starts again softly on every kick and swells in between, like it's ducking under the kick
const drone = (beats, g) => layer('drone', root.add(note(key)).s('reese').struct(mini(beats))
  .attack(.12).clip(1).release(.1).gain(g))

// ---- drums ----
const hats = (shapes, g) => s(choice(shapes, 1, 1.37)).gain(g).velocity(rand.range(.35, 1))
const backbeat = stack(s('~ clap ~ clap').gain(.62), s('~ snare ~ snare').gain(.5))
// ghost snares that fall in different places every time
const ghosts = (chance) => s('snare*16').degradeBy(1 - chance).velocity(rand.range(.15, .4)).gain(.5)
const roll = stack(
  s('[snare*4] [snare*4] [snare*8] [snare*8]').velocity(saw.range(.3, 1)).gain(.5),
  s('kick ~ ~ ~').gain(.8),
  hats(['hat*16'], .4)
)
// a deep thud on the first beat of some parts
const boom = (chance) => s('<boom ~!7>').degradeBy(1 - chance).gain(.55)

const dropDrums = fill.pick([stack(
  s('kick*4').gain(.8),
  backbeat,
  ghosts(.12),
  hats(dropHats, .42),
  boom(.5)
), roll, stack(s('kick*4').gain(.8), backbeat, hats(dropHats, .42))])

const switchDrums = fill.pick([stack(
  s('kick*4').gain(.8),
  backbeat,
  ghosts(.15),
  hats(dropHats, .4),
  s('~ openhat ~ openhat ~ openhat ~ openhat').gain(.26),
  boom(.7)
), roll, stack(s('kick*4').gain(.8), backbeat, hats(dropHats, .4))])

const rushDrums = fill.pick([stack(
  s('kick*4, <[~ ~ ~ kick ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ kick ~ ~ ~ ~]>').gain(.8),
  backbeat,
  s('~ ~ ~ [~ ~ snare snare] ~ ~ ~ [snare snare snare snare]').velocity(saw.range(.3, .8)).gain(.5),
  ghosts(.2),
  hats(rushHats, .36),
  s('~ openhat ~ openhat ~ openhat ~ openhat').gain(.24),
  boom(.8)
), roll, stack(s('kick*4').gain(.8), backbeat, hats(rushHats, .36))])

const halfDrums = fill.pick([stack(
  s('kick ~ ~ ~ ~ ~ ~ ~ ~ ~ kick ~ ~ ~ ~ ~').gain(.8),
  s('~ ~ ~ ~ ~ ~ ~ ~ clap ~ ~ ~ ~ ~ ~ ~').gain(.62),
  s('~ ~ ~ ~ ~ ~ ~ ~ snare ~ ~ ~ ~ ~ ~ ~').gain(.5),
  ghosts(.1),
  hats(halfHats, .4)
), roll, stack(s('kick ~ ~ ~ ~ ~ ~ ~ ~ ~ kick ~').gain(.8), hats(halfHats, .4))])

// a break builds back up: quiet hats, then a snare roll in its last bar
const breakDrums = mini('<0!7 1>').pick([s('~ hat ~ hat ~ hat ~ hat').gain(.3).velocity(rand.range(.5, 1)), roll])

// ---- the five kinds of part ----
// (in the same order as PART_WEIGHTS)
const dropPart = stack(
  cowbell(riff, .5),
  ending(stack(eight(drop808, .6), layer('drums', dropDrums))),
  drone('x x x x', .13)
)
const switchPart = stack(
  switchBell,
  ending(stack(eight(drop808, .6), layer('drums', switchDrums))),
  drone('x x x x', .15)
)
const rushPart = stack(
  cowbell(riff, .5, CHAOS * 2),
  ending(stack(eight(rush808, .52), layer('drums', rushDrums))),
  drone('x x x x', .13)
)
const halfPart = stack(
  cowbell(riff, .5),
  ending(stack(eight(half808, .6), layer('drums', halfDrums))),
  drone('x ~ x ~', .18)
)
const breakPart = stack(
  cowbell(riff, .42, CHAOS / 2).lpf(2200),
  eight(break808, .5),
  drone('x x', .22),
  layer('drums', breakDrums)
)

part.pick([dropPart, switchPart, rushPart, halfPart, breakPart]).mul(gain(VOLUME)).early(SEED * SET_BARS)
