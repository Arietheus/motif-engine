#!/usr/bin/env python3
"""Makes the "toybox" sounds in samples/toybox from scratch: no recordings, only maths.

Every sound here is synthesised by this script (additive and FM synthesis plus filtered
noise), so the samples belong to this project and carry its license like any other file.

Run it again after changing a sound:
    python3 scripts/render-sounds.py
It needs Python 3 with numpy, and ffmpeg on your PATH (to write the MP3 files).
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'samples', 'toybox')
rng = np.random.default_rng(7)  # fixed, so the files come out the same every time

NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B']


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def label(midi):
    return f'{NAMES[midi % 12]}{midi // 12 - 1}'


def t_axis(seconds):
    return np.arange(int(seconds * SR)) / SR


def fade(x, attack=0.002, release=0.08):
    """Short fade in and out so no file starts or ends with a click."""
    a, r = int(attack * SR), int(release * SR)
    x = x.copy()
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if r:
        x[-r:] *= np.linspace(1, 0, r) ** 2
    return x


def band(noise, lo, hi):
    """Keep only the frequencies between lo and hi (a brick-wall filter, fine for noise)."""
    spec = np.fft.rfft(noise)
    f = np.fft.rfftfreq(len(noise), 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(spec, len(noise))


def normalise(x, peak):
    return x / (np.max(np.abs(x)) + 1e-12) * peak


# ---------------- pitched instruments ----------------

def keys(midi):
    """Electric piano: two-operator FM with a bright attack that mellows, plus a little tine."""
    f = hz(midi)
    t = t_axis(2.0)
    index = 1.6 * np.exp(-t / 0.22) + 0.35
    body = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = 0.0
    if f * 7 < SR / 2.5:
        tine = 0.22 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t / 0.035)
    decay = 0.9 * (261.6 / f) ** 0.35
    amp = np.exp(-t / decay)
    return fade((body + tine) * amp, 0.002, 0.3)


def additive(f, t, weights, detune_cents=0.0):
    """Band-limited oscillator from a list of harmonic weights (k -> weight)."""
    out = np.zeros_like(t)
    ratio = 2 ** (detune_cents / 1200)
    for k, w in weights:
        if f * k * ratio >= SR / 2 * 0.9:
            break
        out += w * np.sin(2 * np.pi * f * k * ratio * t + k * 0.7)
    return out


def lead(midi):
    """The bright lead: square and saw together, slightly detuned, gently driven."""
    f = hz(midi)
    t = t_axis(1.6)
    def weights(fund):
        w = []
        for k in range(1, 80):
            saw = 1 / k
            square = 1 / k if k % 2 else 0
            roll = min(1.0, (3800 / (fund * k)) ** 1.4)  # soften the very top
            w.append((k, (0.55 * saw + 0.45 * square) * roll))
        return w
    x = additive(f, t, weights(f), -7) + additive(f, t, weights(f), 7)
    x = np.tanh(1.8 * normalise(x, 1.0)) / np.tanh(1.8)
    amp = 0.75 + 0.25 * np.exp(-t / 0.08)
    return fade(x * amp, 0.004, 0.25)


def whistle(midi):
    """A whistle: almost a pure tone, a little breath, a gentle vibrato that arrives late."""
    f = hz(midi)
    t = t_axis(1.8)
    depth = 0.0035 * np.clip((t - 0.25) / 0.4, 0, 1)
    phase = 2 * np.pi * np.cumsum(f * (1 + depth * np.sin(2 * np.pi * 5.6 * t))) / SR
    tone = np.sin(phase) + 0.05 * np.sin(2 * phase) + 0.015 * np.sin(3 * phase)
    breath = band(rng.standard_normal(len(t)), f * 0.85, f * 1.2)
    breath = normalise(breath, 0.06)
    x = tone + breath
    attack = np.clip(t / 0.035, 0, 1)
    return fade(x * attack, 0.0, 0.3)


def bells(midi):
    """Glockenspiel: the bar's own out-of-tune overtones, each ringing for its own time."""
    f = hz(midi)
    t = t_axis(2.4)
    x = np.zeros_like(t)
    for ratio, level, tau in [(1, 1.0, 1.1), (2.76, 0.32, 0.35), (5.40, 0.16, 0.12), (8.93, 0.07, 0.05)]:
        if f * ratio < SR / 2 * 0.9:
            x += level * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / tau)
    strike = band(rng.standard_normal(len(t)), 2000, 12000) * np.exp(-t / 0.003)
    x += normalise(strike, 0.15)
    return fade(x, 0.0005, 0.3)


def bass(midi):
    """A plucked synth bass: saw whose top harmonics die away first, over a sine sub."""
    f = hz(midi)
    t = t_axis(1.3)
    x = np.zeros_like(t)
    for k in range(1, 60):
        if f * k >= SR / 2 * 0.9:
            break
        x += (1 / k) * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.5 + 9 * (k - 1)))
    x += 0.6 * np.sin(2 * np.pi * f * t)
    x = np.tanh(1.3 * x)
    return fade(x * np.exp(-t / 0.9), 0.002, 0.2)


# ---------------- drums ----------------

def kick():
    t = t_axis(0.5)
    freq = 46 + 110 * np.exp(-t / 0.045)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t / 0.28)
    click = band(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.002)
    return fade(np.tanh(1.6 * (body + normalise(click, 0.25))), 0.0, 0.05)


def clap():
    t = t_axis(0.45)
    noise = band(rng.standard_normal(len(t)), 900, 3200)
    env = np.zeros_like(t)
    for start in (0.0, 0.011, 0.023):  # three quick hands, then the room
        env += (t >= start) * np.exp(-np.clip(t - start, 0, None) / 0.006) * (t < start + 0.03)
    env += (t >= 0.031) * np.exp(-np.clip(t - 0.031, 0, None) / 0.11) * 0.8
    return fade(noise * env, 0.0, 0.05)


def snare():
    t = t_axis(0.35)
    tone = np.sin(2 * np.pi * 196 * t) * np.exp(-t / 0.05) + 0.5 * np.sin(2 * np.pi * 330 * t) * np.exp(-t / 0.03)
    rattle = band(rng.standard_normal(len(t)), 1800, 11000) * np.exp(-t / 0.09)
    return fade(0.7 * tone + normalise(rattle, 1.0), 0.0, 0.04)


def hat(length=0.12, tau=0.025):
    t = t_axis(length)
    noise = band(rng.standard_normal(len(t)), 7000, 16000)
    # a little metallic ring from a few out-of-tune partials (pure sines, so nothing aliases)
    ring = sum(np.sin(2 * np.pi * fr * t + i) for i, fr in enumerate((3460, 5240, 6600, 8190))) * 0.05
    return fade((normalise(noise, 1.0) + ring) * np.exp(-t / tau), 0.0005, 0.02)


def shaker():
    t = t_axis(0.16)
    noise = band(rng.standard_normal(len(t)), 4500, 12000)
    env = np.clip(t / 0.018, 0, 1) * np.exp(-np.clip(t - 0.018, 0, None) / 0.035)
    return fade(noise * env, 0.0, 0.02)


# ---------------- writing files ----------------

def write_mp3(x, name):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype('<i2')
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'x.wav')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-codec:a', 'libmp3lame',
                        '-q:a', '4', os.path.join(OUT, name)], check=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.mp3'):
            os.remove(os.path.join(OUT, f))
    sounds = {}
    # (sound name, function, lowest MIDI note, highest MIDI note, step in half steps, peak level)
    pitched = [
        ('keys', keys, 48, 84, 4, 0.7),       # C3 to C6
        ('lead', lead, 60, 96, 4, 0.6),       # C4 to C7
        ('whistle', whistle, 60, 84, 4, 0.6), # C4 to C6
        ('bells', bells, 72, 108, 6, 0.6),    # C5 to C8
        ('bass', bass, 24, 48, 4, 0.75),      # C1 to C3
    ]
    for name, fn, low, high, step, peak in pitched:
        sounds[name] = {}
        for m in range(low, high + 1, step):
            file = f'{name}-{label(m)}.mp3'
            write_mp3(normalise(fn(m), peak), file)
            sounds[name][label(m)] = file
        print(f'{name}: {len(sounds[name])} notes')
    drums = {'kick': kick(), 'clap': clap(), 'snare': snare(), 'hat': hat(),
             'openhat': hat(0.5, 0.16), 'shaker': shaker()}
    for name, x in drums.items():
        write_mp3(normalise(x, 0.8), f'{name}.mp3')
        sounds[name] = [f'{name}.mp3']
    print('drums:', ', '.join(drums))
    with open(os.path.join(OUT, 'sounds.json'), 'w') as f:
        json.dump(sounds, f, indent=2)
        f.write('\n')
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'wrote {OUT} ({total / 1e6:.2f} MB)')


if __name__ == '__main__':
    sys.exit(main())
