#!/usr/bin/env python3
"""Makes samples/chamber and samples/winter from recordings in VSCO 2: Community Edition
(CC0, Versilian Studios).

chamber: a cello section, a viola section, a flute, a plucked double bass, a snare's rim and a
shaker, used by "velvet hour".
winter: sleigh bells, a glockenspiel, a French horn, a violin section, temple blocks, a triangle
and an orchestral bass drum, used by "snow globe".

For each set the script picks the notes it needs,
fine-tunes each one, trims the silence before it so it sounds on time, cuts it to a few seconds
with a fade, evens out the loudness from note to note, and writes small mono MP3 files.

Get the library (about 400 MB for the folders used here) and run this with its path:
    git clone --depth 1 https://github.com/sgossner/VSCO-2-CE vsco
    python3 scripts/import-vsco.py vsco            (makes samples/chamber)
    python3 scripts/import-vsco.py vsco winter     (makes samples/winter)
It needs Python 3 with numpy, and ffmpeg on your PATH.

VSCO names its notes an octave lower than usual (its C3 is middle C, C4 here), so every name is
moved up an octave below, and the samples.json names are the usual ones. A few horn files are
named two octaves low; those are given with their real names.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 44100
SAMPLES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'samples')
OUT = os.path.join(SAMPLES, 'chamber')  # changed by main() for another set
NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B']
PC = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}

# (sound name, folder, file name with {n} for VSCO's note name, VSCO note names,
#  seconds to keep, fade-out seconds, where to measure loudness (from, to) in seconds)
PITCHED = [
    ('cello', 'Strings/Cello Section/susvib', 'susvib_{n}_v1_1.wav',
     ['C1', 'E1', 'G1', 'B1', 'D2', 'F2', 'A2', 'C3', 'E3', 'G3', 'B3', 'D4'], 6.0, 1.2, (0.3, 2.0)),
    ('viola', 'Strings/Viola Section/susvib', 'ViolaEns_susvib_{n}_v1_1.wav',
     ['C2', 'E2', 'G2', 'B2', 'D3', 'F3', 'A3', 'C4', 'E4', 'G4'], 6.0, 1.2, (0.3, 2.0)),
    ('flute', 'Woodwinds/Flute/susvib', 'LDFlute_susvib_{n}_v1_1.wav',
     ['C3', 'E3', 'A3', 'C4', 'E4', 'A4', 'C5', 'E5', 'A5'], 4.5, 1.0, (0.2, 1.5)),
    # the double bass, plucked (a few of VSCO's pizzicato files are left out: their pitch
    # didn't match their name)
    ('upright', 'Strings/Solo Contrabass/Pizz', 'BKCtbss_Pizz_{n}_v1_rr1.wav',
     ['E0', 'F#0', 'G0', 'A#0', 'C1', 'E1', 'F#1', 'G#1', 'A1', 'C#2', 'E2'], 2.6, 0.8, (0.0, 0.35)),
]
# the tune's instruments, whose slow swells are trimmed so the tune doesn't drag (see quicker)
QUICK = {'cello', 'flute'}
# loudness each pitched sound is evened out to (RMS, in dB below full scale)
TARGET_DB = {'cello': -19, 'viola': -19, 'flute': -19, 'upright': -16}

HITS = [
    ('rim', ['VSCO 1 Percussion/drums/snare/OldSnare/snare_rim.wav'], 0.25),
    ('shaker', [f"VSCO 1 Percussion/varWood/Camo's Shaker/shake{i}.wav" for i in range(1, 9)], 0.3),
]

# ---- winter (snow globe) ----
# A note can be ('VSCO name', 'real name') where the file's name is off by more than an octave.
WINTER_PITCHED = [
    # glockenspiel: sounds two octaves above where it's written, G5 to C8 here
    ('glock', 'Percussion/Glock', 'glock_medium_{n}.wav',
     ['G4', 'C5', 'G5', 'C6', 'G6', 'C7'], 2.4, 1.2, (0.0, 0.25)),
    ('horn', 'Brass/F Horn/sus', 'MOHorn_sus_{n}_v1_1.wav',
     [('A#1', 'A#2'), ('C1', 'C3'), ('D2', 'D3'), ('D#1', 'D#3'), ('F2', 'F3'), ('G1', 'G3'),
      ('A2', 'A3'), ('C3', 'C4'), ('D4', 'D5'), ('F4', 'F5')], 6.0, 1.2, (0.4, 2.0)),
    ('violins', 'Strings/Violin Section/susVib', 'VlnEns_susVib_{n}_v1.wav',
     ['G2', 'A2', 'B2', 'D3', 'F#3', 'A3', 'C4', 'E4', 'G4', 'B4', 'D5'], 6.0, 1.2, (0.4, 2.0)),
]
# the glockenspiel's pitch is checked by its strongest partial (its overtones aren't in tune
# with each other, which confuses the other method), and up to a higher frequency
PEAK_PITCH = {'glock'}
WINTER_TARGET_DB = {'glock': -20, 'horn': -19, 'violins': -19}
WINTER_QUICK = {'violins'}
MISC2 = 'Miscellania Raw/Misc 2'
# (sound name, files, seconds to keep, fade-out seconds)
WINTER_HITS = [
    ('sleigh', ['Percussion/Sleighbells_Hit_v1_rr1_Mid.wav', 'Percussion/Sleighbells_Hit_v1_rr2_Mid.wav',
                f'{MISC2}/sleighbell1_hit_1.wav', f'{MISC2}/sleighbell1_hit_2.wav',
                f'{MISC2}/sleighbell1_hit_3.wav', f'{MISC2}/sleighbell2_hit_1.wav',
                f'{MISC2}/sleighbell2_hit_2.wav'], 0.55, 0.3),
    ('shake', [f'{MISC2}/sleighbell1_shake1.wav'], 2.5, 0.8),
    ('blocks', ['Percussion/TB_hit_C5_v4_rr1.wav', 'Percussion/TB_hit_G4_v4_rr1.wav',
                'Percussion/TB_hit_C4_v4_rr1.wav'], 0.35, 0.15),
    ('triangle', ['Percussion/Triangle3-Hit_v2_rr1_Sum.wav', 'Percussion/Triangle3-Hit_v2_rr2_Sum.wav'], 2.4, 1.0),
    ('bdrum', ['Percussion/BDrumNewhit_v3_rr1_Sum.wav', 'Percussion/BDrumNewhit_v3_rr2_Sum.wav'], 1.0, 0.4),
]

SETS = {
    'chamber': (PITCHED, QUICK, TARGET_DB, [h + (0.06,) for h in HITS]),
    'winter': (WINTER_PITCHED, WINTER_QUICK, WINTER_TARGET_DB, WINTER_HITS),
}


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def midi_of(vsco_name):
    name, octave = vsco_name[:-1], int(vsco_name[-1])
    return 12 * (octave + 2) + PC[name]  # VSCO's octave + 1, then MIDI's own + 1


def label(midi):
    return f'{NAMES[midi % 12]}{midi // 12 - 1}'


def measured_pitch(x, start, peak=False):
    """The note's pitch in MIDI numbers (with cents), by the harmonic product spectrum
    (or, with peak, by the strongest partial up to 5 kHz)."""
    seg = x[start + int(0.15 * SR): start + int(0.15 * SR) + 65536]
    n = 1 << 18
    spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n))
    f = np.fft.rfftfreq(n, 1 / SR)
    keep = (f > 30) & (f < (5000 if peak else 2500))
    cand = f[keep]
    score = np.log(spec[keep] + 1e-9)
    for h in () if peak else (2, 3, 4):
        score += np.log(np.interp(cand * h, f, spec) + 1e-9)
    return 69 + 12 * np.log2(cand[np.argmax(score)] / 440)


def retune(x, cents):
    """Shift the pitch by resampling (it changes the length a hair too, which is fine here)."""
    ratio = 2 ** (cents / 1200)
    pos = np.arange(0, len(x) - 1, ratio)
    return np.interp(pos, np.arange(len(x)), x)


def onset(x):
    """Where the note starts: just before it first reaches 2% of its loudest point."""
    i = int(np.argmax(np.abs(x) > 0.02 * np.max(np.abs(x))))
    return max(0, i - int(0.004 * SR))


def quicker(x, most=0.06):
    """Some bowed notes swell in slowly, which makes a tune sound late. Skip into the swell so
    the note is at half its level within about `most` seconds, with a short fade in."""
    w = int(0.01 * SR)
    level = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same'))
    steady = np.median(level[int(0.6 * SR): int(1.6 * SR)])
    half = int(np.argmax(level > 0.5 * steady))
    cut = max(0, half - int(most * SR))
    return x[cut:], (0.025 if cut else 0.002)


def shape(x, seconds, fade_out, fade_in=0.002):
    x = x[: int(seconds * SR)].copy()
    if len(x) < int(seconds * SR):
        x = np.pad(x, (0, int(seconds * SR) - len(x)))
    a, r = int(fade_in * SR), int(fade_out * SR)
    x[:a] *= np.linspace(0, 1, a)
    x[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return x


def write_mp3(x, name, quality=5):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'x.wav')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-codec:a', 'libmp3lame',
                        '-q:a', str(quality), os.path.join(OUT, name)], check=True)


def main():
    global OUT
    if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] not in SETS):
        sys.exit(__doc__)
    root = sys.argv[1]
    which = sys.argv[2] if len(sys.argv) == 3 else 'chamber'
    pitched, quick, target_db, hits = SETS[which]
    OUT = os.path.join(SAMPLES, which)
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.mp3'):
            os.remove(os.path.join(OUT, f))
    sounds = {}
    for name, folder, pattern, notes, seconds, fade_out, (m0, m1) in pitched:
        sounds[name] = {}
        for vsco in notes:
            vsco, real = vsco if isinstance(vsco, tuple) else (vsco, None)
            midi = midi_of(vsco) if real is None else midi_of(real[:-1] + str(int(real[-1]) - 1))
            x = load(os.path.join(root, folder, pattern.format(n=vsco)))
            start = onset(x)
            off = measured_pitch(x, start, name in PEAK_PITCH) - midi
            off -= 12 * round(off / 12)  # the measurement can be an octave out on low notes
            if abs(off) > 0.5:
                sys.exit(f'{name} {vsco}: measured pitch is {off:+.2f} half steps from {label(midi)}')
            if abs(off) > 0.03:
                x = retune(x, -100 * off)
                start = onset(x)
            x, fade_in = quicker(x[start:]) if name in quick else (x[start:], 0.002)
            x = shape(x, seconds, fade_out, fade_in)
            rms = np.sqrt(np.mean(x[int(m0 * SR): int(m1 * SR)] ** 2))
            x *= 10 ** (target_db[name] / 20) / rms
            peak = np.max(np.abs(x))
            if peak > 0.9:
                x *= 0.9 / peak
            file = f'{name}-{label(midi)}.mp3'
            write_mp3(x, file)
            sounds[name][label(midi)] = file
            print(f'{name} {label(midi)}: tuned {-100 * off:+.0f} cents, peak {20 * np.log10(np.max(np.abs(x))):.1f} dB')
    for name, paths, seconds, fade in hits:
        sounds[name] = []
        for i, path in enumerate(paths):
            x = load(os.path.join(root, path))
            x = shape(x[onset(x):], min(seconds, len(x) / SR), fade)
            x *= 0.8 / np.max(np.abs(x))
            file = f'{name}-{i + 1}.mp3' if len(paths) > 1 else f'{name}.mp3'
            write_mp3(x, file)
            sounds[name].append(file)
        print(f'{name}: {len(paths)} takes')
    with open(os.path.join(OUT, 'sounds.json'), 'w') as f:
        json.dump(sounds, f, indent=2)
        f.write('\n')
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'wrote {os.path.normpath(OUT)} ({total / 1e6:.2f} MB)')


if __name__ == '__main__':
    main()
