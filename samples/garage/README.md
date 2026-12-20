# Garage sounds

The sounds for **black ice (endless)**, a drift phonk piece. Nothing here is a recording: every
file is made from scratch by [`scripts/render-sounds.py`](../../scripts/render-sounds.py) from
sine waves, band-limited square and saw waves and filtered noise. The distortion that phonk
lives on is done at four times the sample rate and filtered before it comes back down, so it
can't fold over into a thin whine. They're part of motif-engine and share its license
(GNU AGPL-3.0 or later), so you can use and change them on the same terms as the rest of the project.

| Strudel sound name | What it is | Notes recorded |
| --- | --- | --- |
| `cowbell` | The 808-style cowbell tuned to notes: two square tones about 1 : 1.48 apart through a band-pass, crushed and kept under about 3.5 kHz | C4 to F♯6, every 6 half steps |
| `sub` | The clean 808: a long sine with a little punch of pitch at the start | C1 to C3, every 6 half steps |
| `dirt` | The same 808, distorted, played on top of `sub` so the bass is heard on small speakers | C1 to C3, every 6 half steps |
| `subdrop`, `dirtdrop` | The same two, starting a fifth higher and sliding down onto the note (slides only ever go down) | C1 to C3, every 6 half steps |
| `reese` | A dark drone: two saws a few cents apart that slowly phase | C2 to F♯3, every 6 half steps |
| `kick`, `snare`, `clap`, `hat`, `openhat`, `boom` | Drums: a driven house kick, a crunchy snare and clap, short noise-only hats, and a deep impact | one each |

Strudel picks the nearest recorded note and retunes it for the notes in between. In file names
`s` means sharp, so `Fs4` is F♯4. [`sounds.json`](sounds.json) maps the sound names to the files.

To change a sound, edit its function in `scripts/render-sounds.py` and run
`python3 scripts/render-sounds.py garage` (needs Python 3 with numpy, and ffmpeg). It rewrites this folder.
