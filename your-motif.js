// your-motif.js: turns a short tune a listener taps on the page into themes for a piece.
// The page (app.js) calls motifThemes.build(spec, motif) when a piece asks for them through
// motifEngine.yours(...) (see "YOUR OWN MOTIF" near the end of each piece's settings).
//
// How it works, in short: each piece names two of its own themes as hosts. A new theme borrows a
// host's chords (and anything else it has, like a bass line), and its tune is written from the
// listener's motif: the motif as played, then moved onto the next chord, turned upside down or
// played backwards, sped up, and a closing bar that comes home. Every note is placed in the
// piece's key, kept in the range its own tunes use, and nudged onto the notes of the chord under
// it where it matters (on the beat, and on long notes), so it sounds like it belongs.
//
// No page, no Strudel: this file is plain JavaScript, so it can be tried out on its own.

(function (root) {
  'use strict';

  // the names the new themes get, one per host
  const NAMES = ['your motif 1', 'your motif 2'];
  const MAX_NOTES = 8;

  const LETTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], ionian: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  };
  // where the major key with the same notes starts, for spelling (D phrygian is B flat major's notes)
  const RELATIVE = { major: 0, ionian: 0, minor: 3, aeolian: 3, dorian: 10, phrygian: 8, lydian: 7, mixolydian: 5 };
  const FLAT_MAJORS = [5, 10, 3, 8, 1, 6];
  const SHARP_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
  const FLAT_NAMES = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
  // half steps up -> steps up the scale (a minor or major third is 2 steps, a fifth 4, ...)
  const STEPS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];

  const mod = (n, m) => ((n % m) + m) % m;

  // "Db", "f#", "bb3", "G65" -> pitch class (0 to 11), or null
  function pcOf(text) {
    const m = /^([a-gA-G])([#b♯♭]?)/.exec(String(text).trim());
    if (!m) return null;
    const shift = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
    return mod(LETTER[m[1].toLowerCase()] + shift, 12);
  }
  // "bb3" -> 58 (c4 is 60, as in Strudel)
  function midiOf(text) {
    const m = /^([a-g])([#b]?)(-?\d)$/.exec(text);
    if (!m) return null;
    return LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
  }
  function nameOf(midi, flats) {
    return `${(flats ? FLAT_NAMES : SHARP_NAMES)[mod(midi, 12)]}${Math.floor(midi / 12) - 1}`;
  }

  // "G minor" -> the key's home, scale and spelling
  function readKey(text = 'C major') {
    const [tonic, kind = 'major'] = String(text).trim().split(/\s+/);
    const home = pcOf(tonic) ?? 0;
    const mode = SCALES[kind.toLowerCase()] ? kind.toLowerCase() : 'major';
    const scale = SCALES[mode].map((i) => mod(home + i, 12));
    // which of the key's notes goes with each letter name (in G minor: b -> B flat, e -> E flat)
    const first = 'cdefgab'.indexOf(String(tonic).charAt(0).toLowerCase());
    const byLetter = {};
    scale.forEach((pc, i) => { byLetter['cdefgab'[mod(Math.max(0, first) + i, 7)]] = pc; });
    return { home, mode, scale, byLetter, flats: FLAT_MAJORS.includes(mod(home + RELATIVE[mode], 12)) };
  }

  // the key's notes counted as steps: step 0 is the home note in the lowest octave
  const stepMidi = (key, d) => key.home + SCALES[key.mode][mod(d, 7)] + 12 * Math.floor(d / 7);
  function stepOf(key, midi) {
    let d = Math.floor(((midi - key.home) / 12) * 7) - 2;
    while (stepMidi(key, d + 1) <= midi) d++;
    return d;
  }

  // ---- reading a piece's own writing ----

  // splits "a [b c] d@2" at the top level
  function topLevel(text) {
    const out = [];
    let depth = 0;
    let word = '';
    for (const ch of text) {
      if (ch === '[' || ch === '<' || ch === '{') depth++;
      if (ch === ']' || ch === '>' || ch === '}') depth--;
      if (/\s/.test(ch) && depth === 0) {
        if (word) out.push(word);
        word = '';
      } else word += ch;
    }
    if (word) out.push(word);
    return out;
  }
  const unwrap = (text, open, close) => {
    const t = text.trim();
    return t.startsWith(open) && t.endsWith(close) ? t.slice(1, -1).trim() : t;
  };
  // "<C [G65 C] [Dm6 D7 G@2]>" -> one list per bar of { name, from, to } (from and to in bars, 0 to 1)
  function readHarmony(text) {
    return topLevel(unwrap(text, '<', '>')).map((bar) => {
      const parts = topLevel(unwrap(bar, '[', ']')).map((item) => {
        const [name, w] = item.split('@');
        return { name: name.replace(/[[\]]/g, ''), w: Number(w) || 1 };
      });
      const total = parts.reduce((s, p) => s + p.w, 0);
      let at = 0;
      return parts.map((p) => {
        const seg = { name: p.name, from: at / total, to: (at + p.w) / total };
        at += p.w;
        return seg;
      });
    });
  }

  // the notes of a chord, as pitch classes, and its root
  function chordTones(spec, key, name) {
    const table = spec.chords;
    if (table && typeof table === 'object') {
      const text = table[name];
      if (!text) return { tones: [], root: null, alter: {} };
      const words = String(text).match(/[a-g][#b]?(?=-?\d|\s|$|\|)/g) || [];
      const tones = [...new Set(words.map(pcOf))];
      // a chord note from outside the key takes the place of the key's note with the same letter
      // (the F sharp of D7 in G minor replaces F, the E of C replaces E flat)
      const alter = {};
      for (const w of words) {
        const pc = pcOf(w);
        const own = key.byLetter[w[0]];
        if (!key.scale.includes(pc) && own != null && own !== pc) alter[own] = pc;
      }
      const named = pcOf(name);
      return { tones, root: tones.includes(named) ? named : tones[0], alter };
    }
    // 'sevenths' or 'triads': the chord is built from the key's own notes on that root
    const root = pcOf(name);
    if (root == null) return { tones: [], root: null, alter: {} };
    const i = key.scale.indexOf(root);
    if (i === -1) return { tones: [root, mod(root + 4, 12), mod(root + 7, 12)], root, alter: {} };
    const up = table === 'sevenths' ? [0, 2, 4, 6] : [0, 2, 4];
    return { tones: up.map((k) => key.scale[(i + k) % 7]), root, alter: {} };
  }

  // the range the piece's own tunes use (the middle 90% of their notes)
  function rangeOf(themes, field) {
    const notes = themes.flatMap((t) => (String(t[field] ?? '').match(/\b[a-g][#b]?-?\d\b/g) || []).map(midiOf))
      .filter((n) => n != null).sort((a, b) => a - b);
    if (!notes.length) return { lo: 60, hi: 79, mid: 69 };
    const at = (q) => notes[Math.min(notes.length - 1, Math.max(0, Math.round(q * (notes.length - 1))))];
    return { lo: at(0.04), hi: at(0.96), mid: at(0.5) };
  }

  // ---- the motif ----

  // "e4.1-g4.1-a4.2" <-> [{ midi: 64, d: 1 }, ...] (d: how long, in taps of the shortest gap)
  function parseMotif(text) {
    if (!text) return null;
    const notes = String(text).split('-').map((item) => {
      const [name, d] = item.split('.');
      const midi = midiOf(name.toLowerCase());
      return midi == null ? null : { midi, d: Math.max(1, Math.min(4, Math.round(Number(d) || 1))) };
    });
    if (notes.some((n) => n == null) || notes.length < 2) return null;
    return notes.slice(0, MAX_NOTES);
  }
  const motifText = (notes) => notes.map((n) => `${nameOf(n.midi, false)}${n.d > 1 ? `.${n.d}` : ''}`).join('-');

  // tap times (ms) -> how long each note is, in whole numbers of the shortest gap (1 to 4)
  function rhythmOf(times) {
    if (times.length < 2) return times.map(() => 2);
    const gaps = times.slice(1).map((t, i) => Math.max(1, t - times[i]));
    const sorted = [...gaps].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    // the unit: the shortest gap, unless it's a grace-note flick much shorter than the rest
    const unit = Math.max(90, sorted.find((g) => g >= median * 0.45) ?? sorted[0]);
    const ds = gaps.map((g) => Math.max(1, Math.min(4, Math.round(g / unit))));
    ds.push(Math.max(2, Math.min(4, Math.max(...ds)))); // the last note rings: as long as the longest
    return ds;
  }

  // the motif as steps up and down the scale from its first note
  function contourOf(notes) {
    return notes.map((n) => {
      const semis = n.midi - notes[0].midi;
      const a = Math.abs(semis);
      return { s: Math.sign(semis) * (7 * Math.floor(a / 12) + STEPS[a % 12]), d: n.d };
    });
  }

  // ---- shaping the motif ----

  const TRANSFORMS = {
    orig: (c) => c.map((n) => ({ ...n })),
    inv: (c) => c.map((n) => ({ s: -n.s, d: n.d })),
    // the pitches backwards, the rhythm as it was
    retro: (c) => c.map((n, i) => ({ s: c[c.length - 1 - i].s, d: n.d })),
  };
  const headOf = (c) => c.slice(0, Math.max(2, Math.ceil(c.length / 2)));
  const length = (c) => c.reduce((s, n) => s + n.d, 0);

  // how many steps of the bar one tap is worth: as much as fits, on the beat's grid
  function gridFor(units, steps, beat) {
    const options = [beat * 4, beat * 3, beat * 2, beat, beat / 2, beat / 4, beat / 8]
      .filter((g) => g > 0 && g * 4 === Math.round(g * 4));
    return options.find((g) => units * g <= steps) ?? options[options.length - 1];
  }

  // ---- writing a bar ----

  function chordAt(segs, pos, steps) {
    return segs.find((s) => pos >= s.from * steps - 1e-9 && pos < s.to * steps - 1e-9) ?? segs[segs.length - 1];
  }

  // lays a list of { s, d } out from step `start`, d multiplied by g; returns notes { pos, dur, s }
  function lay(c, g, start = 0, shift = 0) {
    let pos = start;
    return c.map((n) => {
      const note = { pos, dur: n.d * g, s: n.s + shift };
      pos += n.d * g;
      return note;
    });
  }

  // picks where the motif starts (an anchor step) so its first note is on the chord, near `target`,
  // and the whole bar stays in range
  function anchorFor(ctx, notes, chord, target) {
    const { key, range } = ctx;
    let best = null;
    const lo = stepOf(key, range.lo) - 9;
    const hi = stepOf(key, range.hi) + 9;
    for (let d = lo; d <= hi; d++) {
      const first = stepMidi(key, d + notes[0].s);
      if (chord.tones.length && !chord.tones.includes(mod(first, 12))) continue;
      let cost = Math.abs(first - target);
      for (const n of notes) {
        const m = stepMidi(key, d + n.s);
        cost += 3 * (Math.max(0, m - range.hi) + Math.max(0, range.lo - m));
      }
      if (!best || cost < best.cost) best = { d, cost };
    }
    return best ? best.d : stepOf(key, target) - notes[0].s;
  }

  // the midi note for a step, fitted to the chord under it. moving: whether the motif moves here
  // (so a nudge shouldn't turn it into a repeated note)
  function fit(ctx, step, chord, prev, strong, moving) {
    const { key } = ctx;
    const { tones, alter } = chord;
    const sound = (d) => {
      const m = stepMidi(key, d);
      const to = alter[mod(m, 12)];
      return to == null ? m : m + (mod(to - m + 6, 12) - 6);
    };
    let m = sound(step);
    if (tones.length && strong && !tones.includes(mod(m, 12))) {
      // the nearest chord note a step or two away, preferring the way the tune was moving
      const dir = prev == null ? 0 : Math.sign(m - prev);
      let best = null;
      for (const k of [1, -1, 2, -2]) {
        const cand = sound(step + k);
        if (!tones.includes(mod(cand, 12))) continue;
        const cost = Math.abs(k) * 2 - (dir && Math.sign(k) === dir ? 1 : 0) + (moving && cand === prev ? 3 : 0);
        if (!best || cost < best.cost) best = { m: cand, cost };
      }
      if (best) m = best.m;
    }
    return m;
  }

  // keeps the bar inside the range, by octaves
  function inRange(ctx, notes) {
    const { lo, hi } = ctx.range;
    const pitched = notes.filter((n) => n.midi != null);
    if (!pitched.length) return notes;
    const top = Math.max(...pitched.map((n) => n.midi));
    const bottom = Math.min(...pitched.map((n) => n.midi));
    let shift = 0;
    if (top > hi + 2 && bottom - 12 >= lo - 5) shift = -12;
    else if (bottom < lo - 2 && top + 12 <= hi + 5) shift = 12;
    return notes.map((n) => {
      if (n.midi == null) return n;
      let m = n.midi + shift;
      while (m > ctx.range.hi + 4) m -= 12;
      while (m < ctx.range.lo - 4) m += 12;
      return { ...n, midi: m };
    });
  }

  // fills what's left of the bar after the last note: holds it on, or plays the motif again
  function fill(ctx, notes, steps, mode) {
    if (!notes.length) return [{ pos: 0, dur: steps, midi: null }];
    const end = notes[notes.length - 1].pos + notes[notes.length - 1].dur;
    const left = steps - end;
    if (left <= 1e-9) return notes;
    if (mode === 'repeat') {
      const out = [...notes];
      let at = end;
      while (steps - at > 1e-9) {
        for (const n of notes) {
          if (at + n.pos >= steps - 1e-9) break;
          out.push({ ...n, pos: at + n.pos, dur: Math.min(n.dur, steps - (at + n.pos)) });
        }
        at += end;
      }
      return out;
    }
    const last = notes[notes.length - 1];
    const hold = left <= steps / 2 ? left : Math.min(left, Math.max(last.dur, ctx.beat));
    const out = [...notes.slice(0, -1), { ...last, dur: last.dur + hold }];
    if (left - hold > 1e-9) out.push({ pos: end + hold, dur: left - hold, midi: null });
    return out;
  }

  // notes { pos, dur, midi } -> "[e5@2 g5 ~@3 ...]". short: each note sounds for one step and
  // the rest of its length is a rest (for pieces whose tunes bounce, like riffs), except held endings
  function write(notes, flats, short) {
    if (short) {
      notes = notes.flatMap((n) => (n.midi == null || n.held || n.dur <= 1
        ? [n] : [{ ...n, dur: 1 }, { pos: n.pos + 1, dur: n.dur - 1, midi: null }]));
    }
    const durs = notes.map((n) => n.dur);
    const unit = [1, 0.5, 0.25, 0.125].find((u) => durs.every((d) => Math.abs(d / u - Math.round(d / u)) < 1e-6)) ?? 0.125;
    const words = notes.map((n) => {
      const w = Math.round(n.dur / unit);
      const name = n.midi == null ? '~' : nameOf(n.midi, flats);
      return w === 1 ? name : `${name}@${w}`;
    });
    return `[${words.join(' ')}]`;
  }

  // one bar of a given kind; `state.last` is the last note so far, so bars join smoothly
  function bar(ctx, kind, segs, state) {
    const { steps, beat, key, contour } = ctx;
    const units = length(contour);
    const g = gridFor(units, steps, beat);
    let laid;
    let ending = null; // 'root' or 'open' for the bars that close a phrase
    if (kind === 'dim') {
      // twice as fast, twice: the second time a step higher (or lower, if the motif climbs a lot)
      const half = gridFor(units * 2, steps, beat);
      const up = contour[contour.length - 1].s > 2 ? -1 : 1;
      laid = [...lay(contour, half), ...lay(contour, half, units * half, up)];
    } else if (kind === 'seq') {
      // the motif's first half three times, stepping down (or up, if it falls)
      const head = headOf(contour);
      const hg = gridFor(length(head) * 3, steps, beat);
      const way = head[head.length - 1].s < 0 ? 1 : -1;
      laid = [0, 1, 2].flatMap((i) => lay(head, hg, i * length(head) * hg, i * way));
    } else if (kind === 'cad' || kind === 'half') {
      const head = headOf(contour);
      const hg = gridFor(length(head) + 2, steps, beat);
      laid = lay(head, hg);
      ending = kind === 'cad' ? 'root' : 'open';
    } else {
      laid = lay(TRANSFORMS[kind](contour), g);
    }
    laid = laid.filter((n) => n.pos < steps - 1e-9).map((n) => ({ ...n, dur: Math.min(n.dur, steps - n.pos) }));

    const first = chordAt(segs, 0, steps);
    const anchor = anchorFor(ctx, laid, chordTones(ctx.spec, key, first.name), state.last ?? state.target);
    let prev = state.last;
    let prevStep = null;
    let notes = laid.map((n) => {
      const seg = chordAt(segs, n.pos, steps);
      const chord = chordTones(ctx.spec, key, seg.name);
      const strong = Math.abs(n.pos - seg.from * steps) < 1e-9 || (n.pos % beat < 1e-9 && n.dur >= beat);
      const midi = fit(ctx, anchor + n.s, chord, prev, strong, prevStep != null && n.s !== prevStep);
      prev = midi;
      prevStep = n.s;
      return { pos: n.pos, dur: n.dur, midi };
    });

    if (ending) {
      // the closing note: on the next beat after the motif's head, held to the end of the bar
      const end = notes.length ? notes[notes.length - 1].pos + notes[notes.length - 1].dur : 0;
      const at = Math.min(steps - beat, Math.ceil(end / beat - 1e-9) * beat);
      const lastSeg = chordAt(segs, at, steps);
      const chord = chordTones(ctx.spec, key, lastSeg.name);
      const wanted = ending === 'root' && chord.root != null ? [chord.root]
        : chord.tones.filter((t) => t !== chord.root).length ? chord.tones.filter((t) => t !== chord.root) : chord.tones;
      const near = prev ?? state.target;
      let best = near;
      if (wanted.length) {
        let bestCost = Infinity;
        for (let m = near - 9; m <= near + 9; m++) {
          if (!wanted.includes(mod(m, 12))) continue;
          const cost = Math.abs(m - near) + 3 * (Math.max(0, m - ctx.range.hi) + Math.max(0, ctx.range.lo - m))
            + (m === near ? 4 : 0); // a new note to end on, not the one before again
          if (cost < bestCost) { bestCost = cost; best = m; }
        }
      }
      notes = notes.filter((n) => n.pos < at - 1e-9).map((n) => ({ ...n, dur: Math.min(n.dur, at - n.pos) }));
      const gapEnd = notes.length ? notes[notes.length - 1].pos + notes[notes.length - 1].dur : 0;
      if (at - gapEnd > 1e-9) {
        if (notes.length) notes[notes.length - 1].dur += at - gapEnd;
        else notes.push({ pos: 0, dur: at, midi: null });
      }
      const lastNote = notes[notes.length - 1];
      if (lastNote && lastNote.midi === best) Object.assign(lastNote, { dur: steps - lastNote.pos, held: true }); // already there: hold it
      else notes.push({ pos: at, dur: steps - at, midi: best, held: true });
    } else {
      notes = fill(ctx, notes, steps, ctx.fill);
    }
    notes = inRange(ctx, notes);
    const sounding = notes.filter((n) => n.midi != null);
    if (sounding.length) state.last = sounding[sounding.length - 1].midi;
    return write(notes, key.flats, ctx.short);
  }

  // which kind of bar goes where, by how many bars a theme has (two kinds = either, at random)
  function plan(bars) {
    if (bars <= 2) return [['orig'], ['orig', 'inv']].slice(0, Math.max(1, bars));
    if (bars < 8) {
      const p = [['orig'], ['orig', 'inv'], ['retro', 'dim']];
      while (p.length < bars - 1) p.push(['orig', 'dim']);
      return [...p.slice(0, bars - 1), ['cad']];
    }
    const p = [['orig'], ['orig'], ['inv', 'retro'], ['half'], ['orig'], ['orig', 'dim'], ['seq']];
    while (p.length < bars - 1) p.push(['orig', 'retro']);
    return [...p.slice(0, bars - 1), ['cad']];
  }

  // a whole tune for one host's harmony
  function tuneFor(ctx, harmony, kinds, target) {
    const state = { last: null, target };
    const words = harmony.map((segs, i) => {
      const options = kinds[i % kinds.length];
      const begin = { ...state };
      const written = options.map((kind) => {
        Object.assign(state, begin);
        return { text: bar(ctx, kind, segs, state), last: state.last };
      });
      // carry on from the first option, so the next bar joins it well (the others are close enough)
      state.last = written[0].last;
      const texts = [...new Set(written.map((w) => w.text))];
      return texts.length === 1 ? texts[0] : `[${texts.join(' | ')}]`;
    });
    return `<${words.join(' ')}>`;
  }

  // spec: what the piece tells about itself (see the pieces); motif: the listener's notes
  function build(spec, motif) {
    const notes = Array.isArray(motif) ? motif : parseMotif(motif);
    if (!notes || notes.length < 2 || !spec || !Array.isArray(spec.themes)) return [];
    const key = readKey(spec.key);
    const field = spec.tune || 'tune';
    const harmonyField = spec.harmony || 'chords';
    const range = rangeOf(spec.themes, field);
    const ctx = {
      spec, key, range,
      steps: spec.steps || 8,
      beat: spec.beat || 2,
      fill: spec.fill || 'hold',
      short: spec.notes === 'short',
      contour: contourOf(notes),
    };
    const hosts = (spec.hosts || []).map((name) => spec.themes.find((t) => t.name === name)).filter(Boolean);
    if (!hosts.length && spec.themes[0]) hosts.push(spec.themes[0]);
    return hosts.slice(0, NAMES.length).map((host, i) => {
      const harmony = readHarmony(String(host[harmonyField] ?? 'C'));
      const kinds = plan(harmony.length);
      const theme = { ...host, name: NAMES[i], weight: 0 };
      for (const drop of spec.drop || []) delete theme[drop];
      // the second take starts a little higher, so the two don't sound alike
      theme[field] = tuneFor(ctx, harmony, kinds, range.mid + (i ? 3 : 0));
      if (spec.answer) {
        // a second line for the same bars (black ice's answer riff): upside down, a fifth higher
        const answerCtx = { ...ctx, range: { lo: range.lo + 5, hi: range.hi + 7, mid: range.mid + 7 } };
        theme[spec.answer] = tuneFor(answerCtx, harmony, kinds.map((k) => (k[0] === 'orig' ? ['inv'] : k)), range.mid + 7);
      }
      return theme;
    });
  }

  root.motifThemes = { build, parseMotif, motifText, rhythmOf, readHarmony, readKey, NAMES, MAX_NOTES, midiOf, nameOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
