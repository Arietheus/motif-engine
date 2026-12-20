# Toybox sounds

The sounds for **skip rope (endless)**. Nothing here is a recording: every file is made from
scratch by [`scripts/render-sounds.py`](../../scripts/render-sounds.py) with additive and FM
synthesis and filtered noise. They're part of motif-engine and share its license (GNU AGPL-3.0
or later), so you can use and change them on the same terms as the rest of the project.

| Strudel sound name | What it is | Notes recorded |
| --- | --- | --- |
| `keys` | Electric piano (two-operator FM with a short bright attack) | C3 to C6, every 4 half steps |
| `lead` | Square and saw together, slightly detuned and driven | C4 to C7, every 4 half steps |
| `whistle` | Nearly pure tone with a little breath and a late, gentle vibrato | C4 to C6, every 4 half steps |
| `bells` | Glockenspiel, built from a metal bar's own overtones | C5 to C8, every 6 half steps |
| `bass` | Plucked synth bass over a sine sub | C1 to C3, every 4 half steps |
| `kick`, `clap`, `snare`, `hat`, `openhat`, `shaker` | Drums | one each |

Strudel picks the nearest recorded note and retunes it for the notes in between. In file names
`s` means sharp, so `Gs4` is G♯4. [`sounds.json`](sounds.json) maps the sound names to the files.

To change a sound, edit its function in `scripts/render-sounds.py` and run
`python3 scripts/render-sounds.py toybox` (needs Python 3 with numpy, and ffmpeg). It rewrites this folder.
