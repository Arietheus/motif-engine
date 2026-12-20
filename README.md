# motif-engine

A music engine that takes a motif and a mood and keeps playing forever, never the same way twice.
Its first piece is **never home (endless)**, an all-piano piece.

Every 4 bars it picks one of its themes, every 8 bars a key (E♭, G or B) and a loudness
(hush, warm or full), and it keeps changing the rolling piano underneath. The heart of it is the
"never home" motif: a climb up to the home note that slips a half step off it.

**Listen in your browser:** <https://arietheus.github.io/motif-engine/>
(press Play, and it keeps going until you stop it). Or hear [preview.mp3](preview.mp3),
2½ minutes of one stream.

It uses a real grand piano, bundled in this repo, so it also runs offline on your own computer.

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

Each piece is one file in the [`pieces`](pieces) folder. never home is
[`pieces/never-home.js`](pieces/never-home.js): ordinary [Strudel](https://strudel.cc) code with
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
     "about": "One sentence about how it feels.",
     "details": ["solo piano", "D minor"]
   }
   ```
   Put a comma between entries. `id` is also the page address for it, like `…/motif-engine/#undertow`.
3. Reload the page. The new piece shows up in the **Piece** dropdown at the top of the page.

The piano sounds are `piano_soft`, `piano` and `piano_loud`, so any piece can use them.

### Add a theme

Each theme is 4 bars, written in G major. Copy one of the lines in the `themes` list and change it:

```js
{ name: 'my theme', weight: 2, chords: 'C D B E',
  tune: '<M [a5@4 g5@2] [f#5@2 d5@4] [b4@6]>' },
```

- **tune**: the melody, one bar per group inside `< >`. `M` plays the never home motif in that bar,
  `~` is a rest, `@3` holds a note 3 times as long, and `[a | b]` picks `a` or `b` at random.
- **chords**: one chord per bar, named by its root (`G A B C D E F#`).
- **weight**: how often the theme gets picked compared with the others. Bigger means more often.

### Other things to try

- Set `SEED` to a number (like `42`) to hear the same stream every time while you edit.
- Change `KEYS` to use other keys, or `setcpm(23)` to change the speed.
- `PIANO` picks which recorded loudness of the piano each section uses (soft, medium or hard).
  The code also plays on [strudel.cc](https://strudel.cc) if you set all three to `'piano'`.

## What's in here

| File | What it does |
| --- | --- |
| `pieces/pieces.json` | The list of pieces the page shows |
| `pieces/never-home.js` | never home (endless), in Strudel code |
| `index.html`, `style.css`, `app.js` | The page: offers the pieces in a dropdown, loads Strudel and the piano, plays and draws the notes |
| `fonts/` | The typefaces Fraunces and IBM Plex Mono, with their licenses |
| `vendor/strudel/` | Strudel's browser bundle (`@strudel/web` 1.4.0), unchanged, with its license |
| `server.js` | A tiny web server for this folder, started by `npm start` |
| `scripts/update-strudel.js` | Updates `vendor/strudel` from npm (`npm install`, then `npm run update-strudel`) |
| `samples/salamander/` | The piano: 30 notes × 3 loudness layers, MP3, about 8 MB |
| `preview.mp3` | A 2½-minute recording of one stream |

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

**This project** is licensed under the GNU AGPL-3.0 (or any later version), the same as Strudel.
See [LICENSE](LICENSE). In short, you can share and change it, but if you share it (or run it
for others over a network), you have to share your source code under the same license too.
The piano samples keep their own CC BY 3.0 license, and the fonts in `fonts/` keep the
SIL Open Font License 1.1 (Fraunces © The Fraunces Project Authors; IBM Plex Mono © IBM Corp.).
