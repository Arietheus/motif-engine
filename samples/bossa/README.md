# Bossa sounds

The guitar and soft drums for **velvet hour (endless)**. Nothing here is a recording: every file
is made from scratch by [`scripts/render-sounds.py`](../../scripts/render-sounds.py) with additive
synthesis and a little filtered noise. They're part of motif-engine and share its license
(GNU AGPL-3.0 or later). velvet hour's cello, violas, flute and double bass are recordings; they're
in [`samples/chamber`](../chamber).

| Strudel sound name | What it is | Notes recorded |
| --- | --- | --- |
| `nylon` | Nylon-string guitar for bossa chords: darker and soon damped, with a soft knock from the body | C2 to E5, every 4 half steps |
| `kick` | A soft kick played with a felt beater: a low, round thud and no click | one hit |
| `chick` | The hi-hat closed with the foot: a short, soft "chick" | one hit |
| `brush` | A brush swept across the snare | one hit |

Strudel picks the nearest recorded note and retunes it for the notes in between. In file names
`s` means sharp, so `Gs3` is G♯3. [`sounds.json`](sounds.json) maps the sound names to the files.

To change a sound, edit its function in `scripts/render-sounds.py` and run
`python3 scripts/render-sounds.py bossa` (needs Python 3 with numpy, and ffmpeg). It rewrites this folder.
