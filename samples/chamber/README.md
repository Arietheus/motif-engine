# Chamber sounds: VSCO 2 Community Edition

The recorded sounds for **velvet hour (endless)**. They come from
**VSCO 2: Community Edition** (VS Chamber Orchestra) by **Versilian Studios**: recorded by
Sam Gossner and Simon Dalzell, sample cutting by Elan Hickler/Soundemote.

- Library: <https://github.com/sgossner/VSCO-2-CE> (more at <http://vis.versilstudios.net/vsco-community.html>)
- License: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) (public domain
  dedication). Versilian Studios ask for credit and a link, given here with thanks.

| Strudel sound name | What it is | From the library | Notes |
| --- | --- | --- | --- |
| `cello` | A cello section, bowed with vibrato | Strings/Cello Section/susvib (softer layer) | C2 to D5, every 3 or 4 half steps |
| `viola` | A viola section, bowed with vibrato | Strings/Viola Section/susvib (softer layer) | C3 to G5 |
| `flute` | Flute with vibrato | Woodwinds/Flute/susvib | C4 to A6 |
| `upright` | Double bass, plucked | Strings/Solo Contrabass/Pizz (softer layer) | E1 to E3 |
| `rim` | A snare drum's rim | VSCO 1 Percussion/drums/snare/OldSnare/snare_rim | one hit |
| `shaker` | A shaker, 8 different shakes (`n` 0 to 7) | VSCO 1 Percussion/varWood/Camo's Shaker | 8 hits |

## What was changed

[`scripts/import-vsco.py`](../../scripts/import-vsco.py) made these files from the library:

- VSCO names its notes an octave lower than usual (its C3 is middle C), so the names here are
  an octave higher than the library's file names. A few double-bass files whose pitch didn't
  match their name were left out.
- Each note was measured and fine-tuned (by up to about a fifth of a half step), the silence
  before it was cut, and for the cello and flute the first part of a slow swell was skipped so
  the tune doesn't sound late.
- Sustained notes were cut to 6 seconds (flute 4.5, double bass 2.6) with a fade-out, evened out
  in loudness from note to note, mixed down to mono and converted to MP3 (LAME VBR quality 5).

Strudel picks the nearest recorded note and retunes it for the notes in between. In file names
`s` means sharp, so `Fs1` is F♯1. [`sounds.json`](sounds.json) maps the sound names to the files.
