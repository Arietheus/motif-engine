# motif-engine

A music engine that takes a motif and a mood and keeps playing forever, never the same way twice.
It has six pieces so far, picked from the **Piece** dropdown at the top of the page:

- **never home (endless)**, an all-piano piece. Every 4 bars it picks one of its themes, every
  8 bars a key (E♭, G or B) and a loudness (hush, warm or full), and it keeps changing the rolling
  piano underneath. The heart of it is the "never home" motif: a climb up to the home note that
  slips a half step off it.
- **skip rope (endless)**, bright and bouncy at 148 BPM: short, stuttering electric-piano chords,
  a bright lead or a whistle on the tune, bells, bass and drums. Every 4 bars it picks a theme,
  every 8 bars how busy the band is (bubble, bounce or shine) and who plays the tune, and every
  16 bars a key (A, B♭, C or D). Its sounds are synthesised from scratch for this project.
- **will-o’-the-wisp (endless)**, a slow fairytale waltz in G minor that keeps turning to major
  chords: fingerpicked guitar, harp rolls and sweeps, a wordless "ah" choir, a celesta and low
  strings. Every 8 bars it picks a theme and how full it is (dusk, glow, bloom or mist), and every
  16 bars a key (E, G, A or B minor). Its sounds are synthesised from scratch for this project too.
- **black ice (endless)**, drift phonk at 145 BPM: a crushed, pitched cowbell riff in a dark
  phrygian minor that stutters and jumps octaves, over a distorted 808 on every kick, a
  four-on-the-floor kick, claps on 2 and 4, rolling hats and a drone that pumps around the kick.
  Every 8 bars it picks a part (the drop, a switch with the riff up an octave or a second riff,
  a rush with the 808 bouncing in octaves, a half-time part or a break), every 16 bars a riff and
  every 32 bars a key (C, D or E♭). Its sounds are synthesised from scratch for this project as well.
- **sonatina (endless)**, a classical piano sonata in the style of Mozart at 120 BPM, on the same
  grand piano as never home: a right hand full of sixteenth-note runs, turns and trills over an
  Alberti bass and broken chords, with borrowed dominants, diminished sevenths and the augmented
  sixth. Its six themes include a stormy one in C minor, one where the two hands answer each other,
  and a development that sequences through five keys. Every theme is an 8-bar question and answer.
  Every 16 bars it picks a theme (so you usually hear it twice, like the repeats in a sonata) and a
  key (C, the dominant G, F or E♭), and every 8 bars how it's played (dolce, alberti or brillante).
- **velvet hour (endless)**, a slow bossa nova at 84 BPM with no singer: a soft nylon guitar plays
  the bossa rhythm under jazz chords (ii–V–I loops, chords sliding down by half steps), a cello
  section sings the tune, a felted piano answers it, and a double bass, brushes and a cross-stick
  keep it moving. Every 8 bars it picks a theme and how full the band is (guitar alone, the band,
  the band with strings and a choir, or a hush with only the strings), and every 16 bars a key
  (A♭, B, D♭ or E♭). Its cello, violas, flute and double bass are real recordings from the free
  VSCO 2 Community Edition library.

**Listen in your browser:** <https://arietheus.github.io/motif-engine/>
(press Play, and it keeps going until you stop it). Or hear [preview.mp3](preview.mp3),
2½ minutes of one stream of never home.

All the sounds are bundled in this repo (a real grand piano, real chamber-orchestra recordings, and
synthesised sounds for the rest),
so it also runs offline on your own computer.

## Steer it

The **Steer it** panel on the right (under the Play button on a narrow screen) changes the music
while it plays. Every change starts on the
next bar line, so no note gets cut in two (tempo changes straight away).

- **Variety**: how often it changes theme, key, part and accompaniment. *Still* stays on what it's
  playing now (one theme, one key, one part, over and over), *Steady* changes four times less often,
  *Gentle* half as often, *Normal* is the piece as written, and *Wild* changes keys, parts and
  accompaniment twice as often (a theme still always plays to the end of its phrase).
- **Theme**: hold one of the piece's themes (its chorus), or leave it on *Auto*.
- **Key**: hold any of the 12 keys. The piece's own keys are listed first.
- **Part**: hold one kind of part, like never home's *hush*, *warm* or *full*, or black ice's *drop*.
- **Tempo**: from 70% to 130% of the piece's own speed.
- **Back to auto** puts everything back the way the piece was written.

Under each menu a small line shows what's playing right now. A new piece starts with theme, key and
part on *Auto*; variety and tempo stay as you set them.

## Run it on your own computer (Windows)

You only need this to play it offline or to try your own changes before you publish them.

1. Install **Node.js** (the LTS version) from [nodejs.org](https://nodejs.org). Keep the default options.
2. Get this folder onto your computer: either download it as a ZIP from GitHub (green **Code**
   button, then **Download ZIP**) and unzip it, or clone it with Git.
3. Open the folder in File Explorer, click the address bar, type `cmd` and press Enter.
   A command window opens in that folder.
4. Start it:
   ```
   npm start
   ```
   Your browser opens at http://localhost:3000. If it doesn't, open that address yourself.
5. Wait for **Ready**, then press **Play**. Press **Play again** for a new endless stream, or **Stop**.

To quit, go back to the command window and press `Ctrl+C`.
If port 3000 is taken, run `set PORT=3001 && npm start` instead.

On a Mac or Linux it's the same, using the Terminal for steps 3 and 4.
There's nothing to install with npm: Strudel is already copied into `vendor/strudel`.

## The website

The site is served by GitHub Pages straight from the `main` branch, so anything you push to
`main` shows up at the address above a minute or two later.

## Change the music

Each piece is one file in the [`pieces`](pieces) folder: never home is
[`pieces/never-home.js`](pieces/never-home.js), skip rope is
[`pieces/skip-rope.js`](pieces/skip-rope.js), will-o’-the-wisp is
[`pieces/will-o-the-wisp.js`](pieces/will-o-the-wisp.js), black ice is
[`pieces/black-ice.js`](pieces/black-ice.js) and velvet hour is
[`pieces/velvet-hour.js`](pieces/velvet-hour.js). They're ordinary [Strudel](https://strudel.cc) code with
comments explaining each part. Edit it in any text editor, save, and press **Play** (or
**New stream**) in the browser: the page reads the file fresh each time.
If something in it breaks, the page shows the error under the buttons.

### Add a new piece

1. Copy `pieces/never-home.js` to a new file in `pieces`, for example `pieces/undertow.js`, and change the music.
2. Add an entry for it to [`pieces/pieces.json`](pieces/pieces.json):
   ```json
   {
     "id": "undertow",
     "title": "undertow",
     "subtitle": "endless",
     "file": "pieces/undertow.js",
     "sounds": ["salamander"],
     "key": "D minor",
     "about": "One sentence about how it feels.",
     "details": ["solo piano", "D minor"]
   }
   ```
   Put a comma between entries. `id` is also the page address for it, like `…/motif-engine/#undertow`.
   `sounds` lists the sound sets in [`samples`](samples) that the piece uses, so the page only
   loads what it needs: `salamander` (the piano), `toybox` (skip rope's sounds), `glade`
   (will-o’-the-wisp's sounds), `garage` (black ice's sounds), `chamber` (velvet hour's recorded
   cello, violas, flute, double bass, rim and shaker) and `bossa` (velvet hour's guitar and soft drums).
   `key` is the key the piece is written in, so the **Key** menu can name the keys.
   If you copied an existing piece, the **Steer it** controls work with it straight away: they use
   its `themes` list, its `KEYS`, its `ENERGY_WEIGHTS` or `PART_WEIGHTS`, and the `steer` lines in
   its machinery.
3. Reload the page. The new piece shows up in the **Piece** dropdown at the top of the page.

The piano sounds are `piano_soft`, `piano` and `piano_loud`. The toybox sounds are `keys`, `lead`,
`whistle`, `bells`, `bass`, `kick`, `clap`, `snare`, `hat`, `openhat` and `shaker`
(see [`samples/toybox/README.md`](samples/toybox/README.md)). The glade sounds are `guitar`, `harp`,
`choir`, `celesta` and `bowed` (see [`samples/glade/README.md`](samples/glade/README.md)).
The garage sounds are `cowbell`, `sub`, `dirt`, `subdrop`, `dirtdrop`, `reese`, `kick`, `snare`,
`clap`, `hat`, `openhat` and `boom` (see [`samples/garage/README.md`](samples/garage/README.md)).
The chamber sounds are `cello`, `viola`, `flute`, `upright` (a plucked double bass), `rim` and
`shaker` (see [`samples/chamber/README.md`](samples/chamber/README.md)), and the bossa sounds are
`nylon`, `kick`, `chick` and `brush` (see [`samples/bossa/README.md`](samples/bossa/README.md)).
Any piece can use any set.

### Add a theme to never home

Each theme is 4 bars, written in G major. Copy one of the lines in the `themes` list and change it:

```js
{ name: 'my theme', weight: 2, chords: 'C D B E',
  tune: '<M [a5@4 g5@2] [f#5@2 d5@4] [b4@6]>' },
```

- **tune**: the melody, one bar per group inside `< >`. `M` plays the never home motif in that bar,
  `~` is a rest, `@3` holds a note 3 times as long, and `[a | b]` picks `a` or `b` at random.
- **chords**: one chord per bar, named by its root (`G A B C D E F#`).
- **weight**: how often the theme gets picked compared with the others. Bigger means more often.

skip rope's themes work the same way, written in C major with 8 steps a bar; the comments at the
top of [`pieces/skip-rope.js`](pieces/skip-rope.js) explain them, and its chopped chords, bass lines
and bell runs are lists you can add to as well. will-o’-the-wisp's themes are 8 bars in G minor with
6 steps a bar, and name their chords (`Gm C D7 …`); see the top of
[`pieces/will-o-the-wisp.js`](pieces/will-o-the-wisp.js). black ice's riffs are 2 bars of cowbell
in D phrygian with 16 steps a bar (or 12 for triplets), each with an answer riff for the switch
parts and the roots its 808 sits on; see the top of [`pieces/black-ice.js`](pieces/black-ice.js).
velvet hour's themes are 8 bars in D♭ major with 8 steps a bar, and name their jazz chords
(`Ebm9 Ab13 Dbmaj9 …`), each spelled out as a bass note and four guitar notes in its `CHORDS`
list; see the top of [`pieces/velvet-hour.js`](pieces/velvet-hour.js).

### Other things to try

- Set `SEED` to a number (like `42`) to hear the same stream every time while you edit.
- Change `KEYS` to use other keys, or `setcpm(…)` to change the speed.
- In skip rope, `ENERGY_WEIGHTS` sets how often each section comes up, and `VOLUME` its overall loudness.
  In black ice, `PART_WEIGHTS` does the same for its parts, `CHAOS` sets how wild the cowbell gets,
  and `SLIDES` how often the 808 slides.
- `PIANO` picks which recorded loudness of the piano each section uses (soft, medium or hard).
  The code also plays on [strudel.cc](https://strudel.cc) if you set all three to `'piano'`.

## What's in here

| File | What it does |
| --- | --- |
| `pieces/pieces.json` | The list of pieces the page shows |
| `pieces/never-home.js` | never home (endless), in Strudel code |
| `pieces/skip-rope.js` | skip rope (endless), in Strudel code |
| `pieces/will-o-the-wisp.js` | will-o’-the-wisp (endless), in Strudel code |
| `pieces/black-ice.js` | black ice (endless), in Strudel code |
| `pieces/velvet-hour.js` | velvet hour (endless), in Strudel code |
| `index.html`, `style.css`, `app.js` | The page: offers the pieces in a dropdown, loads Strudel and each piece's sounds, plays, draws the notes and runs the Steer it controls |
| `fonts/` | The typefaces Fraunces and IBM Plex Mono, with their licenses |
| `vendor/strudel/` | Strudel's browser bundle (`@strudel/web` 1.4.0), unchanged, with its license |
| `server.js` | A tiny web server for this folder, started by `npm start` |
| `scripts/update-strudel.js` | Updates `vendor/strudel` from npm (`npm install`, then `npm run update-strudel`) |
| `samples/salamander/` | The piano: 30 notes × 3 loudness layers, MP3, about 8 MB |
| `samples/toybox/` | skip rope's synthesised sounds, MP3, about 0.5 MB |
| `samples/glade/` | will-o’-the-wisp's synthesised sounds, MP3, about 0.8 MB |
| `samples/garage/` | black ice's synthesised sounds, MP3, about 0.3 MB |
| `samples/chamber/` | velvet hour's recorded cello, violas, flute, double bass, rim and shaker (VSCO 2 CE), MP3, about 1.6 MB |
| `samples/bossa/` | velvet hour's synthesised guitar and soft drums, MP3, about 0.1 MB |
| `scripts/render-sounds.py` | Makes the toybox, glade, garage and bossa sounds from scratch (Python with numpy, and ffmpeg) |
| `scripts/import-vsco.py` | Makes the chamber sounds from a copy of VSCO 2 CE (Python with numpy, and ffmpeg) |
| `preview.mp3` | A 2½-minute recording of one stream of never home |

On your own computer the page needs the small server, because browsers won't load sounds from a file opened by double-click.

## Credits and licenses

**Strudel** makes the music run. Strudel is Copyright © 2022 Strudel contributors and is free
software under the GNU Affero General Public License v3 (AGPL-3.0). Its source code is at
<https://codeberg.org/uzu/strudel>. This repo includes its unchanged browser bundle,
[`@strudel/web`](https://www.npmjs.com/package/@strudel/web) version 1.4.0, in `vendor/strudel`
with its license.

**The piano** is the [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3)
by Alexander Holm, a Yamaha C5, licensed under
[Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) (CC BY 3.0).
The samples come from the [sfzinstruments copy](https://github.com/sfzinstruments/SalamanderGrandPiano).
For this project they were cut down: 3 of the 16 loudness layers (6, 10 and 14), each note
shortened to 7 seconds with a fade-out, made slightly louder or quieter per layer, and converted
from FLAC to MP3. See [`samples/salamander/README.md`](samples/salamander/README.md).

**velvet hour's cello, violas, flute, double bass, rim and shaker** in `samples/chamber` are
recordings from [VSCO 2: Community Edition](https://github.com/sgossner/VSCO-2-CE) by Versilian
Studios (Sam Gossner, with Simon Dalzell; sample cutting by Elan Hickler/Soundemote), released
under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). With thanks, as they ask:
more about the library at <http://vis.versilstudios.net/vsco-community.html>. For this project
each note was fine-tuned, trimmed, shortened with a fade-out, evened out in loudness and converted
to MP3; see [`samples/chamber/README.md`](samples/chamber/README.md).

**skip rope's, will-o’-the-wisp's and black ice's sounds, and velvet hour's guitar and soft drums**
in `samples/toybox`, `samples/glade`, `samples/garage` and `samples/bossa` are not recordings:
they're synthesised from scratch by `scripts/render-sounds.py` for this project and share its
license. See [`samples/toybox/README.md`](samples/toybox/README.md),
[`samples/glade/README.md`](samples/glade/README.md),
[`samples/garage/README.md`](samples/garage/README.md) and
[`samples/bossa/README.md`](samples/bossa/README.md).

**This project** is licensed under the GNU AGPL-3.0 (or any later version), the same as Strudel.
See [LICENSE](LICENSE). In short, you can share and change it, but if you share it (or run it
for others over a network), you have to share your source code under the same license too.
The piano samples keep their own CC BY 3.0 license, the chamber samples stay CC0, and the fonts in `fonts/` keep the
SIL Open Font License 1.1 (Fraunces © The Fraunces Project Authors; IBM Plex Mono © IBM Corp.).
