# Making a piece

A piece is one [Strudel](https://strudel.cc) file. If it follows a few conventions, the page lists it in the Piece menu and the Steer it panel works with it: the Theme, Key and Part menus fill themselves in, and Variety and Tempo just work.

The quickest way in is to copy [`pieces/starter.js`](pieces/starter.js). It's about 60 lines: two themes, three keys, two parts, all piano. Get it playing first, then change it until it's yours.

## 1. Run the page locally

See [Running it on your own computer](README.md#running-it-on-your-own-computer) in the README. You need Node.js and `npm start`, nothing else. The page loads each piece's file fresh when you press Play, so the loop is: edit, save, press Play (or New stream).

## 2. Copy the starter and list it

Copy `pieces/starter.js` to something like `pieces/undertow.js`, then add an entry to the end of [`pieces/pieces.json`](pieces/pieces.json) (mind the comma after the entry before it):

```json
{
  "id": "undertow",
  "title": "undertow",
  "subtitle": "endless",
  "file": "pieces/undertow.js",
  "key": "C major",
  "sounds": ["salamander"],
  "layers": ["melody", "chords"],
  "about": "A line or two about it.",
  "details": ["solo piano", "96 BPM", "B♭ · C · E♭", "2 themes"]
}
```

- `id` is also the link to it: `…/motif-engine/#undertow`.
- `key` is the key the themes are written in. The Key menu uses it to name keys.
- `sounds` is which sound sets to load (see the list at the end).
- `layers` is what the mixer shows a volume and mute for, in that order (see section 5).
- `details` is the small print under the title. Write whatever helps.

Reload the page and it's in the menu.

## 3. Write themes

```js
const themes = [
  { name: 'climb', weight: 2, chords: 'C F G C',
    tune: '<[c5 e5 g5 e5] [f5 a5 c6 a5] [g5 b5 d6 [b5 | g5]] [c6@3 ~]>' },
  { name: 'fall', weight: 1, chords: 'A F G G',
    tune: '<[e5 d5 c5 a4] [c5@2 a4 f4] [b4 d5 g5 f5] [e5@2 d5@2 | d5@4]>' },
]
```

`tune` is Strudel's mini-notation. Each `[ ]` inside the `< >` is one bar, and the notes in a bar share its length evenly.

| You write | You get |
| --- | --- |
| `c5 e5 g5` | three notes, each a third of the bar |
| `~` | a rest |
| `c6@3` | a note three times as long as the others |
| `[c5,e5]` | two notes at once |
| `[b5 \| g5]` | one or the other, picked fresh each time |

The `|` choices are worth using. A theme that sometimes ends differently goes a long way toward not sounding like a loop.

`weight` is how often a theme gets picked compared with the others. `name` is what shows in the Theme menu.

`chords` is one chord letter per bar. The starter only uses it for the left hand (the root, plus the fifth in the soft part). The other pieces do much more: [`sonatina.js`](pieces/sonatina.js) names chords like `G65` and `F#o7` and spells them out in a table, and [`velvet-hour.js`](pieces/velvet-hour.js) does the same with jazz chords.

Keep the `const themes = [` line and the closing `]` on its own line. The page finds your theme names by reading that block, so it can fill the menu before anything plays.

### Sets of main themes (optional)

Once a piece has a lot of themes, it can play them in sets instead of all mixed together. The seven pieces in the menu each have twelve themes in three sets of four: one set plays for about three minutes, then the next one takes over.

Give each theme a `set` number and add `SET_BARS`, how many bars each set lasts:

```js
const themes = [
  { name: 'climb', set: 1, weight: 2, chords: 'C F G C', tune: '...' },
  { name: 'fall',  set: 2, weight: 1, chords: 'A F G G', tune: '...' },
]
const SET_BARS = 72
```

Then swap the starter's `which` line for the `mainThemes` version from any of the pieces (look for "the main themes" in [`never-home.js`](pieces/never-home.js)), and end the file with `.early(SEED * SET_BARS)` so each stream starts at the top of a set. Keep `SET_BARS` a multiple of twice the bars between theme changes, so a set never ends halfway through a theme. The Theme menu groups the themes by set, and holding one still holds it whichever set is playing.

## 4. Keys and parts

```js
const KEYS = [-2, 0, 3]
const PART_WEIGHTS = { soft: 2, full: 1 }
```

`KEYS` are half steps from the key you wrote the themes in. Every 8 bars one gets picked. They show up first in the Key menu, and the menu also offers all the others.

`PART_WEIGHTS` names the parts and how often each comes up. (`ENERGY_WEIGHTS` works too; never home and skip rope use that name.) At the bottom of the file, the parts are built in the same order:

```js
section.pick([soft, full]).early(SEED * 8)
```

A part can be anything: a different instrument, the tune an octave down, the drums dropping out. black ice has five (drop, switch, rush, half, break), each with its own drums and 808.

## 5. What makes the Steer it panel and the mixer work

The block marked "machinery" in the starter is what connects the piece to the panels. Copy it as it is. The parts that matter:

```js
const steer = globalThis.motifEngine ?? { ... }
const which = steer.lock('theme', weighted(...), themes.map(t => t.name))
const key = steer.lock('key', every(8, KEYS.length, 3.71).fmap(i => KEYS[i]))
const section = steer.lock('part', weighted(...), Object.keys(PART_WEIGHTS))
const layer = globalThis.motifEngine?.layer ?? ((name, x) => x)
```

- `steer.lock(...)` lets the panel hold a theme, key or part. Without it the menu is still there but does nothing.
- `every` and `weighted` ask `steer.block` how long a choice should last, which is how the Variety slider works.
- The numbers like `3.71` and `9.13` keep the choices from all changing on the same bar. Any number works, just make them different.
- `layer('melody', x)` puts a sound in one of the mixer's layers. The names are yours, but call the tune `melody` and the accompaniment `chords`, because those two can be moved to another instrument. List the names in `layers` in `pieces.json`.
- The `?? { ... }` part means the file also plays on [strudel.cc](https://strudel.cc) on its own, without the page. If you paste it there, change `piano_soft` and `piano_loud` to `piano`, since those two only exist in this repo.

Tempo comes from `setcpm(...)` at the top. The panel scales whatever you set there.

### Your own motif (optional)

The page has a little keyboard where a listener can tap in a tune of their own. A piece that wants to play it adds this after its themes (and after `CHORDS`, if it has one), before the machinery:

```js
themes.push(...(globalThis.motifEngine?.yours?.({
  themes, key: 'C major', steps: 4, beat: 1, chords: 'triads', hosts: ['climb', 'fall'],
}) ?? []))
```

When there's a motif, that adds two themes, `your motif 1` and `your motif 2`. Each is a copy of one of the `hosts` with a new tune written from the listener's notes (see [`your-motif.js`](your-motif.js)), and the page plays those while the motif is on. What it needs to know:

- `key`: the key the themes are written in, like `'G minor'` or `'D phrygian'`.
- `steps` and `beat`: how many steps a bar of a tune has, and how many make a beat (8 and 2 for eighth notes in 4/4).
- `chords`: how to read a chord. `'triads'` or `'sevenths'` when chords are named by their root and built from the key's own notes, or your `CHORDS` table when it lists the notes (`'g bb d'`, `'c3 e3 g3'` and `'db2 | f3 ab3 c4'` all work).
- Optional: `harmony` and `tune` if your themes call their chords and tune something else (black ice uses `roots` and `riff`), `answer` for a second line, `fill: 'repeat'` to repeat the motif through the bar instead of holding its last note, `notes: 'short'` for bouncy tunes, and `drop: ['left']` to leave out a field the new themes shouldn't copy.

Pick hosts whose chords move a bit. The tune keeps to the range your own tunes use, and lands on chord notes on the beat. On strudel.cc there's no page, so nothing is added.

## 6. Sounds

Any piece can use any of these. List the set in `sounds` in `pieces.json`.

- `salamander`: `piano_soft`, `piano`, `piano_loud` (the same grand piano played gently, medium, hard)
- `toybox`: `keys`, `lead`, `whistle`, `bells`, `bass`, `kick`, `clap`, `snare`, `hat`, `openhat`, `shaker`
- `glade`: `guitar`, `harp`, `choir`, `celesta`, `bowed`
- `garage`: `cowbell`, `sub`, `dirt`, `subdrop`, `dirtdrop`, `reese`, `kick`, `snare`, `clap`, `hat`, `openhat`, `boom`
- `chamber`: `cello`, `viola`, `flute`, `upright`, `rim`, `shaker` (real recordings)
- `bossa`: `nylon`, `kick`, `chick`, `brush`
- `winter`: `glock`, `horn`, `violins`, `sleigh`, `shake`, `blocks`, `triangle`, `bdrum` (real recordings)

Each folder in [`samples`](samples) has a README with the note ranges. `toybox`, `glade`, `garage` and `bossa` are made by [`scripts/render-sounds.py`](scripts/render-sounds.py) if you want to make your own set the same way.

## Things that help

- Set `SEED` to a number while you work, so you hear the same stream every time.
- Hold a theme from the panel to hear just that one over and over.
- Set Variety to *Wild* to hear the transitions you'd otherwise wait minutes for.
- If one of your names clashes with one of Strudel's own (`hush`, `early`, `band` and `close` are taken, for example), the piece breaks in odd ways. Pick another name.
- Watch the levels. The other pieces peak somewhere between -1.5 and -5 dB. If yours is much louder or quieter, switching pieces is jarring.

## Sending it in

Open a pull request with your piece file and its `pieces.json` entry. Pieces are under the repo's license (AGPL-3.0). If you bring in samples of your own, they need a license that allows that, and a README in their folder saying where they came from.
