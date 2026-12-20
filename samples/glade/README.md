# Glade sounds

The sounds for **will-o'-the-wisp (endless)**. Nothing here is a recording: every file is made
from scratch by [`scripts/render-sounds.py`](../../scripts/render-sounds.py) with additive
synthesis (each overtone its own sine wave with its own fade) and a little filtered noise.
They're part of motif-engine and share its license (GNU AGPL-3.0 or later), so you can use and
change them on the same terms as the rest of the project.

| Strudel sound name | What it is | Notes recorded |
| --- | --- | --- |
| `guitar` | Nylon-string guitar, plucked with a fingertip: warm, with a soft knock from the body | C2 to E5, every 4 half steps |
| `harp` | Concert harp: brighter at first and ringing much longer | C2 to C7, every 5 half steps |
| `choir` | A wordless "ah": six voices slightly apart, a late vibrato and a little breath | C3 to C6, every 4 half steps |
| `celesta` | Celesta or music box: an almost pure steel tone with a soft felt strike | C5 to C8, every 6 half steps |
| `bowed` | A dark, low bowed string for held notes, three players together | G1 to G3, every 6 half steps |

Strudel picks the nearest recorded note and retunes it for the notes in between. In file names
`s` means sharp, so `Cs4` is C♯4. [`sounds.json`](sounds.json) maps the sound names to the files.

To change a sound, edit its function in `scripts/render-sounds.py` and run
`python3 scripts/render-sounds.py glade` (needs Python 3 with numpy, and ffmpeg). It rewrites this folder.
