# motif-engine

Seven pieces, from drift phonk to a Mozart-ish sonatina to Christmas music, that never play the same way twice, and you can steer them live.

**[Play it in your browser](https://arietheus.github.io/motif-engine/)**. Nothing to install, press Play and it goes until you stop it.

[![black ice playing, switched to its half-time part and sped up to 125%, then the sonatina held on its C minor theme](media/steer-demo.gif)](https://arietheus.github.io/motif-engine/)

That's 30 seconds of steering: black ice gets dropped into its half-time part and sped up, then it's over to the sonatina, held on the theme in C minor. The GIF is silent, so here's [the same clip with sound](https://arietheus.github.io/motif-engine/media/steer-demo.mp4).

## The pieces

None of them are recordings. Each one is a set of themes plus a few rules about when to change theme, key or part, and every time you press Play it starts somewhere new. Every piece has twelve themes in three sets, and it moves on to the next set every three minutes or so, so a long listen doesn't keep circling the same few tunes.

- **never home** was the first. It's all piano, built around a four-note climb that almost gets home and slips a half step off it. It drifts between E♭, G and B and between hush, warm and full.
- **skip rope** is the happy one, 148 BPM, chopped electric-piano chords with a lead or a whistle on top.
- **will-o'-the-wisp** is a slow waltz in G minor that keeps turning to major chords. Guitar, harp, celesta and a choir that only sings "ah".
- **black ice** is drift phonk at 145 BPM. Crushed cowbell riff, distorted 808 on every kick. It has a rush part where the 808 bounces in octaves.
- **sonatina** is a piano sonata in the style of Mozart, 120 BPM. Alberti bass, trills, a stormy theme in C minor and a development section that goes through five keys before it finds its way back.
- **velvet hour** is a slow bossa nova with no singer: nylon guitar, a cello on the tune and a soft piano answering it. The cello, violas, flute and double bass are real recordings (VSCO 2 Community Edition).
- **snow globe** is Christmas, swung at 116 BPM: sleigh bells in eighth notes, a glockenspiel doubling the tune, and the major chord that turns minor before it goes home. It moves between a quiet fireside part, a full band, violins and horns, and a sleigh ride with temple blocks for hooves.

## Steering

The **Steer it** panel on the page changes the music while it plays. Changes wait for the next bar line, so nothing gets cut off mid-note. Tempo is the exception and moves straight away.

- **Variety** goes from *Still* (stay on this theme, key and part forever) through *Steady* and *Gentle* to *Normal*, which is the piece as written, and *Wild*, which changes key and part twice as often.
- **Theme**, **Key** and **Part** hold one thing. Leave them on *Auto* to let the piece choose.
- **Tempo** goes from 70% to 130%.
- **Back to auto** resets all of it.

Under it, **mix it** changes the sound right away: a volume and mute for each layer (melody, chords, bass, drums, or whatever the piece has), the melody or chords moved to another instrument, reverb, warmth and record crackle, and a sleep timer that fades out over the last minute. The page's address keeps every setting, so **copy a link to this mix** gives a friend exactly what you're hearing.

**Make it yours** has two more things. **Your motif** is a little keyboard: tap a short tune (up to 8 notes, and the rhythm you tap counts), press *use it*, and the piece builds two new themes from it, fitted to its own key, chords and style, and plays those until you stop using it. It keeps going while you do it, and the motif goes with you to the other pieces. **Presets** saves the whole setup (piece, steering, mix and motif) under a name in your browser, so you can switch between favourites with one tap. The motif is in the link too.

**Export it** saves the piece as a file, as long as you want it: pick a length (up to 3 hours) and mp3 or wav, and it renders that much with your current steering and mix, usually several times faster than real time. A 30-minute mp3 is about 43 MB. The music pauses while it renders, and the file fades out over its last few seconds. Every export is a new stream, like pressing Play. Wav is lossless but big (about 10 MB a minute), so it goes up to an hour. Phones get shorter limits (2 hours of mp3, 20 minutes of wav) because they have less room for a big file.

## Using the music

Anything you export or record from the pieces is yours to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Put it in a video, a stream, a game or your own track, cut it up, even sell it, as long as you give credit. This line does it:

```
Music: motif-engine by Arietheus, https://github.com/Arietheus/motif-engine (CC BY 4.0)
```

If the piano is in what you use, credit it too, because it has its own license. It plays in never home, sonatina, velvet hour and snow globe, and in any piece where you picked grand piano for the melody or chords in **mix it**:

```
Piano: Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0)
```

The other instruments need no credit. This covers the audio only. The code and the pieces' files stay under the AGPL, see below.

## Make your own piece

Every piece is one [Strudel](https://strudel.cc) file in [`pieces`](pieces), and the Steer it panel picks up any piece that follows the same few conventions. [MAKING-A-PIECE.md](MAKING-A-PIECE.md) walks through it, starting from [`pieces/starter.js`](pieces/starter.js), a 60-line piece you can copy. If you make one, open a pull request, I'd like to hear it.

## Running it on your own computer

You only need this to play it offline or to try your own changes.

1. Install [Node.js](https://nodejs.org) (the LTS version).
2. Download this repo (green **Code** button, **Download ZIP**, then unzip) or clone it.
3. Open a terminal in the folder. On Windows: click the address bar in File Explorer, type `cmd`, press Enter.
4. Run `npm start`. Your browser opens at http://localhost:3000.
5. Wait for **Ready** and press **Play**.

`Ctrl+C` in the terminal stops the server. If port 3000 is taken, use `set PORT=3001 && npm start` on Windows or `PORT=3001 npm start` elsewhere. There's nothing to `npm install`, Strudel is already in `vendor/strudel`.

The page reads each piece's file fresh every time you press Play, so you can edit a piece, save, and press Play again. If the code breaks, the error shows up under the buttons.

The live site is GitHub Pages straight off `main`, so a push shows up there a minute or two later.

## Where things are

`pieces/` has the pieces and `pieces/pieces.json`, the list the page shows. `samples/` has the sounds: `salamander` (the piano), `toybox`, `glade`, `garage` and `bossa` (synthesised by `scripts/render-sounds.py`), and `chamber` and `winter` (velvet hour's and snow globe's recordings, made by `scripts/import-vsco.py`). Each folder has a README listing its sounds. The page itself is `index.html`, `style.css` and `app.js`, plus `export-worker.js`, which writes the exported files, and `your-motif.js`, which writes themes from a tapped motif. `server.js` is the little server behind `npm start`.

## Credits and licenses

**[Strudel](https://strudel.cc)** runs the music. It's © 2022 Strudel contributors, free software under the GNU AGPL-3.0, with source at <https://codeberg.org/uzu/strudel>. Its unchanged browser bundle (`@strudel/web` 1.4.0) is in `vendor/strudel` with its license.

**mp3 export** uses [lamejs](https://github.com/zhuker/lamejs) 1.2.1, a JavaScript port of [LAME](https://lame.sourceforge.io), under the GNU LGPL-3.0. Its unchanged `lame.min.js` from npm is in `vendor/lamejs` with its license, and the page only loads it when you export an mp3.

**The piano** is the [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, a Yamaha C5, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), taken from the [sfzinstruments copy](https://github.com/sfzinstruments/SalamanderGrandPiano). It's cut down to 3 of its 16 loudness layers, each note shortened to 7 seconds with a fade and converted to MP3. Details in [`samples/salamander/README.md`](samples/salamander/README.md).

**velvet hour's cello, violas, flute, double bass, rim and shaker, and snow globe's sleigh bells, glockenspiel, horn, violins, temple blocks, triangle and bass drum** are from [VSCO 2: Community Edition](https://github.com/sgossner/VSCO-2-CE) by Versilian Studios (Sam Gossner, with Simon Dalzell; sample cutting by Elan Hickler/Soundemote), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Thanks to them; more about the library at <http://vis.versilstudios.net/vsco-community.html>. The notes were retuned, trimmed, evened out and converted to MP3, see [`samples/chamber/README.md`](samples/chamber/README.md) and [`samples/winter/README.md`](samples/winter/README.md).

**The other sounds** (`toybox`, `glade`, `garage`, `bossa`) aren't recordings. `scripts/render-sounds.py` synthesises them from scratch and they're under the same license as the rest of the project.

**This project** is under the GNU AGPL-3.0 or any later version, same as Strudel, see [LICENSE](LICENSE). Share it and change it as you like, but if you share it or run it for other people over a network, share your source under the same license. Music you export from it is under CC BY 4.0 instead, see [Using the music](#using-the-music). The piano samples keep CC BY 3.0, the chamber and winter samples stay CC0, and the font in `fonts/` keeps the SIL Open Font License 1.1 (IBM Plex Mono © IBM Corp.).
