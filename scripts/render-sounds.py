#!/usr/bin/env python3
"""Makes the synthesised sound sets in samples/ from scratch: no recordings, only maths.

  toybox  the sounds for skip rope (samples/toybox)
  glade   the sounds for will-o'-the-wisp (samples/glade)
  garage  the sounds for black ice (samples/garage)
  bossa   the nylon guitar and soft drums for velvet hour (samples/bossa); its cello, viola,
          flute, double bass, rim and shaker are recordings, made by import-vsco.py instead

Every sound here is synthesised by this script (additive and FM synthesis plus filtered
noise), so the samples belong to this project and carry its license like any other file.

Run it again after changing a sound, naming the set (or no name for all of them):
    python3 scripts/render-sounds.py glade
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
SAMPLES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'samples')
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


# ======================== toybox (skip rope) ========================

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


# ======================== glade (will-o'-the-wisp) ========================
# Plucked strings, a choir, a celesta and a bowed low string. Everything is additive: each
# overtone is its own sine wave with its own fade, so nothing can alias into a whine, and the
# highest overtones are kept low and short so no sound has a sharp, ringing top.

grng = np.random.default_rng(11)  # its own dice, so toybox comes out the same whatever runs


def smooth_noise(n, rate, cents):
    """A slow random wobble (rate in Hz), in cents, for pitch drift that sounds alive."""
    pts = int(n / SR * rate) + 3
    knots = grng.standard_normal(pts)
    return np.interp(np.arange(n) / SR * rate, np.arange(pts), knots) * cents


def pluck(f, seconds, *, position, tilt, ring, damping, bright, body=0.0, inharm=1e-5, thump=0.0):
    """A plucked string. Overtone k starts at |sin(pi k position)| / k**tilt, is darkened above
    `bright` Hz, and dies away faster the higher it is (ring = the fundamental's decay time,
    damping = how much faster each overtone above it fades)."""
    t = t_axis(seconds)
    x = np.zeros_like(t)
    for k in range(1, 60):
        fk = f * k * np.sqrt(1 + inharm * k * k)
        if fk > min(9000, SR * 0.42):
            break
        level = abs(np.sin(np.pi * k * position)) / k ** tilt * np.exp(-fk / bright)
        tau = ring / (1 + damping * (k - 1))
        # two strings' worth of motion a hair apart, for a slow, gentle shimmer
        beat = 1 + 0.25 * np.cos(2 * np.pi * 0.6 * t * k ** 0.5 + k)
        x += level * np.sin(2 * np.pi * fk * t + grng.uniform(0, 6.28)) * np.exp(-t / tau) * beat
    if body:
        # the wooden body: a soft low knock under the pluck
        knock = band(grng.standard_normal(len(t)), 80, 500) * np.exp(-t / 0.018)
        x += normalise(knock, body * np.max(np.abs(x)))
    if thump:
        tick = band(grng.standard_normal(len(t)), 300, 3000) * np.exp(-t / 0.004)
        x += normalise(tick, thump * np.max(np.abs(x)))
    return fade(x, 0.0015, 0.25)


def guitar(midi):
    """Nylon-string guitar, fingerpicked: warm and round, a medium ring."""
    f = hz(midi)
    ring = 2.4 * (110 / f) ** 0.35
    return pluck(f, 3.0, position=0.17, tilt=1.15, ring=ring, damping=0.55, bright=2600, body=0.18)


def harp(midi):
    """Concert harp: plucked nearer the middle, brighter at first, rings much longer."""
    f = hz(midi)
    ring = 3.6 * (130 / f) ** 0.3
    return pluck(f, 4.0, position=0.29, tilt=1.35, ring=ring, damping=0.9, bright=4200, thump=0.04)


def celesta(midi):
    """Celesta / music box: a nearly pure steel tone with a soft felt strike."""
    f = hz(midi)
    t = t_axis(2.6)
    x = np.zeros_like(t)
    for ratio, level, tau in [(1, 1.0, 1.5), (2, 0.08, 0.5), (3.93, 0.10, 0.12), (9.1, 0.025, 0.03)]:
        if f * ratio < min(12000, SR * 0.42):
            x += level * np.sin(2 * np.pi * f * ratio * t + ratio) * np.exp(-t / (tau * (523 / f) ** 0.3))
    felt = band(grng.standard_normal(len(t)), 300, 2500) * np.exp(-t / 0.003)
    x += normalise(felt, 0.05)
    return fade(x, 0.001, 0.3)


# vowel "ah": (centre Hz, width Hz, level) for the first four formants, kept soft on top
AH = [(760, 110, 1.0), (1150, 130, 0.55), (2500, 200, 0.12), (3400, 260, 0.05)]


def vowel(freqs):
    return 0.015 + sum(g / (1 + ((freqs - c) / (w / 2)) ** 2) for c, w, g in AH)


def choir(midi):
    """A wordless "ah" choir: six voices a few cents apart, each with its own slow drift and a
    vibrato that comes in late, shaped by the formants of an open "ah", plus a little breath."""
    f = hz(midi)
    seconds = 4.5
    t = t_axis(seconds)
    n = len(t)
    x = np.zeros(n)
    for v in range(6):
        cents = grng.uniform(-9, 9) + smooth_noise(n, 0.7, 3)
        vib = 0.0045 * np.clip((t - 0.35) / 0.8, 0, 1) * np.sin(2 * np.pi * grng.uniform(4.6, 5.6) * t + v)
        inst = f * 2 ** (cents / 1200) * (1 + vib)
        phase = 2 * np.pi * np.cumsum(inst) / SR
        swell = 0.8 + 0.2 * np.sin(2 * np.pi * grng.uniform(0.15, 0.3) * t + v)
        for k in range(1, 80):
            if f * k > 5200:
                break
            x += swell * vowel(np.array(f * k)) / k ** 0.75 * np.sin(k * phase + grng.uniform(0, 6.28))
    breath = grng.standard_normal(n)
    spec = np.fft.rfft(breath)
    spec *= vowel(np.fft.rfftfreq(n, 1 / SR)) * (np.fft.rfftfreq(n, 1 / SR) < 6000)
    breath = np.fft.irfft(spec, n)
    x = normalise(x, 1.0) + normalise(breath, 0.035)
    attack = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / 0.22, 0, 1))
    return fade(x * attack, 0.0, 0.6)


def bowed(midi):
    """A low bowed string for the held pedal notes: three players, dark, a slow bow."""
    f = hz(midi)
    t = t_axis(5.0)
    n = len(t)
    x = np.zeros(n)
    for v in range(3):
        cents = grng.uniform(-6, 6) + smooth_noise(n, 0.5, 2.5)
        vib = 0.0025 * np.clip((t - 0.5) / 1.0, 0, 1) * np.sin(2 * np.pi * grng.uniform(4.8, 5.4) * t + v)
        phase = 2 * np.pi * np.cumsum(f * 2 ** (cents / 1200) * (1 + vib)) / SR
        for k in range(1, 40):
            fk = f * k
            if fk > 3000:
                break
            # a bowed string is saw-like; the body and a gentle roll-off keep it dark
            level = (1 / k) * np.exp(-fk / 900) * (1 + 0.6 * np.exp(-((fk - 250) / 120) ** 2))
            x += level * np.sin(k * phase + grng.uniform(0, 6.28))
    attack = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / 0.45, 0, 1))
    return fade(x * attack, 0.0, 0.8)


# ======================== garage (black ice) ========================
# Drift phonk: a pitched, crushed 808-style cowbell, a distorted 808 bass, a dark detuned
# drone and hard, dry drums. Distortion makes new overtones, and any that land above half
# the sample rate fold back down as a thin whine. So every distorted sound is distorted at
# four times the sample rate, then filtered and brought back down, and the cowbell is kept
# under about 3.5 kHz so it bites without getting shrill. The hats are plain noise with no
# ringing partials.

prng = np.random.default_rng(23)  # its own dice, so the other sets come out the same


def flat_noise(n):
    """Noise with an even spectrum: every frequency at the same strength, only the phases are
    random. Ordinary noise has random peaks in its spectrum, and a drum made from one sample
    of it repeats those peaks on every hit, which can sound like a faint ringing note."""
    spec = np.exp(1j * prng.uniform(0, 2 * np.pi, n // 2 + 1))
    return np.fft.irfft(spec, n)


def spectrum_shape(x, response):
    """Filter x by multiplying its spectrum by response(freqs in Hz)."""
    spec = np.fft.rfft(x)
    spec *= response(np.fft.rfftfreq(len(x), 1 / SR))
    return np.fft.irfft(spec, len(x))


def lowpass(cutoff, order=4):
    return lambda f: 1 / np.sqrt(1 + (f / cutoff) ** (2 * order))


def bandpass(centre, q):
    return lambda f: 1 / np.sqrt(1 + (q * (np.maximum(f, 1) / centre - centre / np.maximum(f, 1))) ** 2)


def dirty(x, drive, cutoff, bias=0.0, order=4):
    """Saturate x without aliasing: go up to 4x the sample rate, tanh, low-pass, come back."""
    n = len(x)
    up = np.fft.irfft(np.fft.rfft(x), 4 * n) * 4
    y = np.tanh(drive * up + bias) - np.tanh(bias)
    spec = np.fft.rfft(y)[: n // 2 + 1]
    f = np.fft.rfftfreq(n, 1 / SR)
    spec *= lowpass(min(cutoff, SR * 0.4), order)(f)
    return np.fft.irfft(spec, n) / 4


def square(f, t, phase=0.0):
    """A band-limited square wave (odd harmonics only, none near the top of the spectrum)."""
    out = np.zeros_like(t)
    for k in range(1, 400, 2):
        if f * k > SR * 0.45:
            break
        out += np.sin(2 * np.pi * f * k * t + k * phase) / k
    return out


def cowbell(midi):
    """The 808 cowbell, tuned to a note: two square tones about 1:1.48 apart through a
    band-pass just above the upper one, a sharp hit with a short tail, then crushed and
    darkened. A second pair a few cents sharp thickens it, like two cowbells at once."""
    f = hz(midi)
    t = t_axis(0.75)
    x = np.zeros_like(t)
    for cents, level in [(0, 1.0), (9, 0.55)]:
        r = 2 ** (cents / 1200)
        x += level * (square(f * r, t, 0.3) + 0.8 * square(f * 1.48 * r, t, 1.1))
    x = spectrum_shape(x, bandpass(f * 1.6, 2.2))
    amp = 0.6 * np.exp(-t / 0.018) + 0.4 * np.exp(-t / 0.17)
    x = normalise(x * amp, 1.0)
    x = dirty(x, 3.2, 3400, bias=0.15)
    # distortion flattens the decay, so shape it again afterwards: a clear hit, a short ring
    x *= 0.3 + 0.7 * np.exp(-t / 0.05)
    x *= np.exp(-t / 0.22)
    return fade(x, 0.0008, 0.1)


def eight08(midi, drop=0, grit=False):
    """The 808 bass: a long sine with a little punch of pitch at the start. With drop, it
    starts that many half steps higher and slides down to the note in under a tenth of a
    second (slides only ever go down, and only this low, so they can't squeak). grit is the
    distorted copy that is played on top of the clean one, so the bass is heard on small
    speakers too."""
    f = hz(midi)
    t = t_axis(1.7)
    bend = 1 + 0.25 * np.exp(-t / 0.012)
    if drop:
        bend *= 2 ** (drop / 12 * np.exp(-t / 0.03))
    phase = 2 * np.pi * np.cumsum(f * bend) / SR
    # a slow fade, so a held 808 stays solid under the beat instead of dying away
    amp = np.exp(-t / 2.5) * np.clip(t / 0.003, 0, 1)
    x = np.sin(phase) * amp
    if grit:
        # drive the decaying sine (so it cleans up as it fades), with a bias for warm even
        # overtones, then keep only what's under about 2.4 kHz
        x = dirty(x, 14.0, 2400, bias=0.35)
    return fade(x, 0.0, 0.25)


def reese(midi):
    """A dark drone: two saws a few cents apart that slowly phase against each other, with
    everything above the first few overtones rolled away."""
    f = hz(midi)
    t = t_axis(2.6)
    x = np.zeros_like(t)
    for cents in (-13, 11):
        fr = f * 2 ** (cents / 1200)
        for k in range(1, 60):
            if fr * k > 3000:
                break
            x += np.sin(2 * np.pi * fr * k * t + prng.uniform(0, 6.28)) / k / (1 + (fr * k / 650) ** 2)
    x = dirty(normalise(x, 1.0), 1.4, 2200)
    attack = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / 0.03, 0, 1))
    return fade(x * attack, 0.0, 0.5)


def phonk_kick():
    """A house kick, driven hard: a fast drop in pitch, a short body and a little click."""
    t = t_axis(0.45)
    freq = 48 + 170 * np.exp(-t / 0.028)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t / 0.22)
    click = spectrum_shape(flat_noise(len(t)), bandpass(3000, 1.2)) * np.exp(-t / 0.0025)
    x = dirty(body + normalise(click, 0.2), 2.6, 7000)
    return fade(x, 0.0, 0.04)


def phonk_snare():
    """A crunchy snare: a low tone and noise, pushed into distortion, kept under 9 kHz."""
    t = t_axis(0.3)
    tone = np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.04) + 0.4 * np.sin(2 * np.pi * 290 * t) * np.exp(-t / 0.025)
    noise = spectrum_shape(flat_noise(len(t)), bandpass(3200, 0.6)) * np.exp(-t / 0.075)
    x = dirty(0.8 * tone + normalise(noise, 1.0), 2.2, 9000)
    return fade(x, 0.0, 0.04)


def phonk_clap():
    t = t_axis(0.35)
    noise = spectrum_shape(flat_noise(len(t)), bandpass(1600, 1.1))
    env = np.zeros_like(t)
    for start in (0.0, 0.009, 0.019):
        env += (t >= start) * np.exp(-np.clip(t - start, 0, None) / 0.005) * (t < start + 0.025)
    env += (t >= 0.026) * np.exp(-np.clip(t - 0.026, 0, None) / 0.08) * 0.8
    x = dirty(normalise(noise * env, 1.0), 1.8, 8000)
    return fade(x, 0.0, 0.04)


def noise_hat(length, tau):
    """Hats are noise only, between about 6 and 11 kHz: no tuned partials that could ring."""
    t = t_axis(length)
    noise = spectrum_shape(flat_noise(len(t)), lambda f: bandpass(8500, 1.3)(f) * lowpass(11000)(f))
    env = np.clip(t / 0.0008, 0, 1) * np.exp(-t / tau)
    return fade(normalise(noise, 1.0) * env, 0.0, min(0.02, length / 3))


def boom():
    """The impact at the start of a part: a deep falling thud and a burst of dark noise."""
    t = t_axis(1.6)
    freq = 34 + 60 * np.exp(-t / 0.08)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t / 0.5)
    rumble = spectrum_shape(flat_noise(len(t)), lowpass(500, 2)) * np.exp(-t / 0.25)
    x = dirty(body + normalise(rumble, 0.5), 1.8, 3000)
    return fade(x, 0.0, 0.3)


def render_garage():
    out = os.path.join(SAMPLES, 'garage')
    clear(out)
    sounds = {}
    # mostly low or short sounds, so MP3 quality 6 keeps the files small without losing much
    render_pitched(out, sounds, [
        ('cowbell', cowbell, 60, 90, 6, 0.7),                              # C4 to F#6
        ('sub', eight08, 24, 48, 6, 0.8),                                  # C1 to C3
        ('dirt', lambda m: eight08(m, grit=True), 24, 48, 6, 0.7),
        ('subdrop', lambda m: eight08(m, drop=7), 24, 48, 6, 0.8),
        ('dirtdrop', lambda m: eight08(m, drop=7, grit=True), 24, 48, 6, 0.7),
        ('reese', reese, 36, 54, 6, 0.6),                                  # C2 to F#3
    ], quality=6)
    drums = {'kick': phonk_kick(), 'snare': phonk_snare(), 'clap': phonk_clap(),
             'hat': noise_hat(0.07, 0.011), 'openhat': noise_hat(0.3, 0.07), 'boom': boom()}
    for name, x in drums.items():
        write_mp3(normalise(x, 0.8), out, f'{name}.mp3', 6)
        sounds[name] = [f'{name}.mp3']
    print('drums:', ', '.join(drums))
    finish(out, sounds)


# ======================== bossa (velvet hour) ========================
# A nylon-string guitar for bossa nova chords, darker and shorter than the glade guitar (a thumb
# and fingers close to the sound hole, with the palm resting near the bridge), and the soft parts
# of a bossa drum kit played with brushes: a felt kick, the hi-hat closed with the foot, and a
# brush swish. The rest of velvet hour's band are recordings (see import-vsco.py).

brng = np.random.default_rng(31)  # its own dice, so the other sets come out the same


def nylon(midi):
    """Nylon-string guitar for bossa chords: round, dark and soon damped."""
    global grng
    saved, grng = grng, brng  # pluck() rolls grng's dice; use this set's own
    try:
        f = hz(midi)
        ring = 1.7 * (110 / f) ** 0.35
        return pluck(f, 2.4, position=0.21, tilt=1.3, ring=ring, damping=0.75, bright=1700, body=0.22)
    finally:
        grng = saved


def felt_kick():
    """A soft kick played with a felt beater: a low round thud, no click."""
    t = t_axis(0.5)
    freq = 52 + 38 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t / 0.16)
    thump = spectrum_shape(brng.standard_normal(len(t)), lowpass(700, 2)) * np.exp(-t / 0.012)
    x = body + normalise(thump, 0.35)
    return fade(x * np.clip(t / 0.004, 0, 1), 0.0, 0.08)


def chick():
    """The hi-hat closed with the foot: a short, soft chick."""
    t = t_axis(0.09)
    noise = spectrum_shape(brng.standard_normal(len(t)), lambda f: bandpass(7000, 1.2)(f) * lowpass(10000)(f))
    env = np.clip(t / 0.002, 0, 1) * np.exp(-t / 0.018)
    return fade(normalise(noise, 1.0) * env, 0.0, 0.02)


def brush():
    """A brush swept across the snare: soft noise that swells and fades."""
    t = t_axis(0.32)
    noise = spectrum_shape(brng.standard_normal(len(t)), lambda f: bandpass(3500, 0.7)(f) * lowpass(8000)(f))
    env = np.clip(t / 0.035, 0, 1) ** 1.5 * np.exp(-np.clip(t - 0.035, 0, None) / 0.09)
    return fade(normalise(noise, 1.0) * env, 0.0, 0.04)


def render_bossa():
    out = os.path.join(SAMPLES, 'bossa')
    clear(out)
    sounds = {}
    render_pitched(out, sounds, [('nylon', nylon, 36, 76, 4, 0.7)], quality=6)  # C2 to E5
    drums = {'kick': felt_kick(), 'chick': chick(), 'brush': brush()}
    for name, x in drums.items():
        write_mp3(normalise(x, 0.8), out, f'{name}.mp3', 6)
        sounds[name] = [f'{name}.mp3']
    print('drums:', ', '.join(drums))
    finish(out, sounds)


# ---------------- writing files ----------------

def write_mp3(x, out, name, quality=4):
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
                        '-q:a', str(quality), os.path.join(out, name)], check=True)


def clear(out):
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.mp3'):
            os.remove(os.path.join(out, f))


def render_pitched(out, sounds, pitched, quality=4):
    # (sound name, function, lowest MIDI note, highest MIDI note, step in half steps, peak level)
    for name, fn, low, high, step, peak in pitched:
        sounds[name] = {}
        for m in range(low, high + 1, step):
            file = f'{name}-{label(m)}.mp3'
            write_mp3(normalise(fn(m), peak), out, file, quality)
            sounds[name][label(m)] = file
        print(f'{name}: {len(sounds[name])} notes')


def finish(out, sounds):
    with open(os.path.join(out, 'sounds.json'), 'w') as f:
        json.dump(sounds, f, indent=2)
        f.write('\n')
    total = sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out))
    print(f'wrote {os.path.normpath(out)} ({total / 1e6:.2f} MB)')


def render_toybox():
    out = os.path.join(SAMPLES, 'toybox')
    clear(out)
    sounds = {}
    render_pitched(out, sounds, [
        ('keys', keys, 48, 84, 4, 0.7),       # C3 to C6
        ('lead', lead, 60, 96, 4, 0.6),       # C4 to C7
        ('whistle', whistle, 60, 84, 4, 0.6), # C4 to C6
        ('bells', bells, 72, 108, 6, 0.6),    # C5 to C8
        ('bass', bass, 24, 48, 4, 0.75),      # C1 to C3
    ])
    drums = {'kick': kick(), 'clap': clap(), 'snare': snare(), 'hat': hat(),
             'openhat': hat(0.5, 0.16), 'shaker': shaker()}
    for name, x in drums.items():
        write_mp3(normalise(x, 0.8), out, f'{name}.mp3')
        sounds[name] = [f'{name}.mp3']
    print('drums:', ', '.join(drums))
    finish(out, sounds)


def render_glade():
    out = os.path.join(SAMPLES, 'glade')
    clear(out)
    sounds = {}
    # these are soft, smooth sounds, so a slightly lower MP3 quality (6) keeps the files small
    render_pitched(out, sounds, [
        ('guitar', guitar, 36, 76, 4, 0.7),    # C2 to E5
        ('harp', harp, 36, 96, 5, 0.7),        # C2 to C7
        ('choir', choir, 48, 84, 4, 0.6),      # C3 to C6
        ('celesta', celesta, 72, 108, 6, 0.6), # C5 to C8
        ('bowed', bowed, 31, 55, 6, 0.6),      # G1 to G3
    ], quality=6)
    finish(out, sounds)


SETS = {'toybox': render_toybox, 'glade': render_glade, 'garage': render_garage, 'bossa': render_bossa}


def main():
    names = sys.argv[1:] or list(SETS)
    for name in names:
        if name not in SETS:
            sys.exit(f'unknown sound set {name!r}; choose from {", ".join(SETS)}')
        SETS[name]()


if __name__ == '__main__':
    sys.exit(main())
