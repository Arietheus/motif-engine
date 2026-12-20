# Piano samples: Salamander Grand Piano V3

These samples are from the **Salamander Grand Piano V3** by **Alexander Holm**
(a Yamaha C5 recorded at 48 kHz / 24 bit with two AKG C414 microphones).

- Original: <https://archive.org/details/SalamanderGrandPianoV3>
- Copy they were taken from: <https://github.com/sfzinstruments/SalamanderGrandPiano>
  (FLAC version remapped by kinwie)
- License: [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/)
  (CC BY 3.0). The full text is in [LICENSE-CC-BY-3.0.txt](LICENSE-CC-BY-3.0.txt).

## What was changed

The original has 16 loudness layers for every note. To keep this project small, these files are
a cut-down version:

| File prefix | Original layer | Level change | Strudel sound name |
| --- | --- | --- | --- |
| `soft-` | v6 | +2.7 dB | `piano_soft` |
| `mid-` | v10 | +1.2 dB | `piano` |
| `loud-` | v14 | −2 dB | `piano_loud` |

- 30 notes per layer, every 3 half steps from A0 to C8, as in the original. In file names
  `s` means sharp, so `Ds4` is D♯4 (`#` can't be used in a web address).
- Each sample is cut to 7 seconds, with a 1.5-second fade-out at the end.
- Converted from 48 kHz FLAC to 44.1 kHz MP3 (LAME VBR quality 2).
- The release, pedal and string-resonance samples aren't included.
