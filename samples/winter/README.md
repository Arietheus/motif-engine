# Winter sounds: VSCO 2 Community Edition

The recorded sounds for **snow globe (endless)**. Like [`chamber`](../chamber), they come from
**VSCO 2: Community Edition** (VS Chamber Orchestra) by **Versilian Studios**: recorded by
Sam Gossner and Simon Dalzell, sample cutting by Elan Hickler/Soundemote.

- Library: <https://github.com/sgossner/VSCO-2-CE> (more at <http://vis.versilstudios.net/vsco-community.html>)
- License: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) (public domain
  dedication). Versilian Studios ask for credit and a link, given here with thanks.

| Strudel sound name | What it is | From the library | Notes |
| --- | --- | --- | --- |
| `glock` | Glockenspiel, medium mallets | Percussion/Glock | G5 to C8, every 5 or 7 half steps |
| `horn` | French horn, held notes | Brass/F Horn/sus (softest layer) | B♭2 to F5 |
| `violins` | A violin section, bowed with vibrato | Strings/Violin Section/susVib (softer layer) | G3 to D6 |
| `sleigh` | Sleigh bells, 7 different hits (`n` 0 to 6) | Percussion/Sleighbells_Hit, Miscellania Raw/Misc 2/sleighbell1, sleighbell2 | 7 hits |
| `shake` | A long shake of sleigh bells | Miscellania Raw/Misc 2/sleighbell1_shake1 | one shake |
| `blocks` | Temple blocks, high, middle and low (`n` 0 to 2) | Percussion/TB_hit | 3 hits |
| `triangle` | Triangle (`n` 0 or 1) | Percussion/Triangle3-Hit | 2 hits |
| `bdrum` | Orchestral bass drum, medium soft (`n` 0 or 1) | Percussion/BDrumNewhit (v3) | 2 hits |

## What was changed

[`scripts/import-vsco.py`](../../scripts/import-vsco.py) made these files from the library
(`python3 scripts/import-vsco.py vsco winter`):

- VSCO names its notes an octave lower than usual (its C3 is middle C), so the names here are
  an octave higher than the library's file names. A few horn files are named two octaves low;
  those were renamed by their measured pitch.
- Each note was measured and fine-tuned (by up to about a quarter of a half step), the silence
  before it was cut, and for the violins the first part of a slow swell was skipped so the tune
  doesn't sound late.
- Held notes were cut to 6 seconds (glockenspiel 2.4) with a fade-out and evened out in loudness
  from note to note. The hits were cut short (sleigh bells to about half a second) with a fade.
  Everything was mixed down to mono and converted to MP3 (LAME VBR quality 5).

Strudel picks the nearest recorded note and retunes it for the notes in between. In file names
`s` means sharp, so `Fs4` is F♯4. [`sounds.json`](sounds.json) maps the sound names to the files.
