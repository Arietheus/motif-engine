// motif-engine: loads Strudel, offers the pieces in pieces/pieces.json in a dropdown,
// loads the sounds each piece asks for, plays the one you pick and draws the notes as they sound.
// You don't need to touch this file to change the music: edit the files in pieces/ instead.

// Everything is inside this function so Strudel's own global names (like color) can't replace ours.
(() => {
const PIECES_FILE = 'pieces/pieces.json';

// Each folder in samples/ is a set of sounds with a sounds.json that maps Strudel sound names
// to files, e.g. samples/salamander (the piano) or samples/toybox. A piece names the sets it
// needs in pieces.json ("sounds": ["toybox"]); pieces that don't say get the piano.
const DEFAULT_SOUNDS = ['salamander'];

const $ = (id) => document.getElementById(id);
const toggleButton = $('toggle');
const toggleLabel = toggleButton.querySelector('.toggle-label');
const reshuffleButton = $('reshuffle');
const statusLine = $('status');

let pieces = [];
let current = null;
let playing = false;
let ready = false; // Strudel has started
let busy = false; // loading sounds
let lastError = null;
let startedAt = 0;
let timer = null;

function setStatus(text, isError = false) {
  statusLine.textContent = text;
  statusLine.classList.toggle('error', isError);
}

// ---------- pieces ----------

const pad = (n) => String(n).padStart(2, '0');

function showPiece(piece) {
  const index = pieces.indexOf(piece);
  $('piece-number').textContent = `No. ${pad(index + 1)}`;
  const title = $('piece-title');
  title.textContent = piece.title + ' ';
  if (piece.subtitle) {
    const em = document.createElement('em');
    em.textContent = `(${piece.subtitle})`;
    title.append(em);
  }
  $('piece-about').textContent = piece.about || '';
  const details = $('piece-details');
  details.replaceChildren(...(piece.details || []).map((d) => Object.assign(document.createElement('li'), { textContent: d })));
  document.title = `${piece.title}${piece.subtitle ? ` (${piece.subtitle})` : ''} · motif-engine`;
  $('piece-select').value = piece.id;
}

function renderPicker() {
  const select = $('piece-select');
  select.replaceChildren();
  pieces.forEach((piece, i) => {
    const option = document.createElement('option');
    option.value = piece.id;
    option.textContent = `${piece.title}${piece.subtitle ? ` (${piece.subtitle})` : ''}`;
    select.append(option);
  });
  // a greyed-out entry that says more are on the way
  const more = document.createElement('option');
  more.disabled = true;
  more.textContent = 'more pieces on the way…';
  select.append(more);
  select.addEventListener('change', () => {
    const piece = pieces.find((p) => p.id === select.value);
    if (piece) selectPiece(piece, true);
  });
}

async function selectPiece(piece, fromClick = false) {
  current = piece;
  showPiece(piece);
  if (fromClick) {
    history.replaceState(null, '', `#${piece.id}`);
    if (playing) await play(); // switch straight over
    else if (ready && !busy && (await loadSoundsFor(piece))) setStatus('Ready');
  }
}

// ---------- audio ----------

const soundSets = {}; // set name -> promise that resolves once every file is loaded

function loadSoundSet(name) {
  if (!soundSets[name]) {
    soundSets[name] = (async () => {
      const base = new URL(`samples/${name}/`, location.href).href;
      const res = await fetch(base + 'sounds.json');
      if (!res.ok) throw new Error(`couldn't read samples/${name}/sounds.json (${res.status})`);
      const map = await res.json();
      await strudel.samples(map, base);
      // Load every file up front so the first notes aren't late or missing.
      const urls = Object.values(map).flatMap((files) => Object.values(files).map((file) => base + file));
      const ctx = strudel.getAudioContext();
      let done = 0;
      await Promise.all(
        urls.map((url) =>
          strudel.loadBuffer(url, ctx).then(() => {
            done++;
            setStatus(`Loading the sounds  ${Math.round((done / urls.length) * 100)}%`);
          }),
        ),
      );
    })();
    soundSets[name].catch(() => delete soundSets[name]); // let a later try load it again
  }
  return soundSets[name];
}

// Loads the sounds the piece needs; returns false (and shows why) if it can't.
async function loadSoundsFor(piece) {
  busy = true;
  toggleButton.disabled = true;
  try {
    await Promise.all((piece.sounds || DEFAULT_SOUNDS).map(loadSoundSet));
    return true;
  } catch (err) {
    console.error(err);
    setStatus(`Couldn't load the sounds: ${err.message || err}`, true);
    return false;
  } finally {
    busy = false;
    toggleButton.disabled = false;
  }
}

async function play() {
  if (!ready || !current || busy) return;
  const piece = current;
  if (!(await loadSoundsFor(piece))) return stop(false);
  if (piece !== current) return; // another piece was picked while loading
  try {
    await strudel.getAudioContext().resume();
    // Read the piece fresh each time, so edits show up on the next play.
    const res = await fetch(current.file, { cache: 'no-store' });
    if (!res.ok) throw new Error(`couldn't read ${current.file} (${res.status})`);
    const code = await res.text();
    lastError = null;
    await strudel.evaluate(code);
    if (lastError) throw lastError;
    playing = true;
    startedAt = performance.now();
    updateTransport();
  } catch (err) {
    console.error(err);
    stop(false);
    setStatus(`Something in ${current.file} went wrong:\n${err.message || err}`, true);
  }
}

function stop(say = true) {
  if (ready) strudel.hush();
  playing = false;
  updateTransport();
  if (say) setStatus('Stopped');
}

function updateTransport() {
  toggleButton.setAttribute('aria-pressed', String(playing));
  toggleLabel.textContent = playing ? 'Stop' : 'Play';
  reshuffleButton.disabled = !playing;
  reshuffleButton.hidden = !playing;
  clearInterval(timer);
  if (playing) {
    const tick = () => {
      const s = Math.floor((performance.now() - startedAt) / 1000);
      setStatus(`Playing  ${pad(Math.floor(s / 60))}:${pad(s % 60)}`);
    };
    tick();
    timer = setInterval(tick, 1000);
  }
}

toggleButton.addEventListener('click', () => (playing ? stop() : play()));
reshuffleButton.addEventListener('click', () => play()); // a new random stream of the same piece

// ---------- the moving score ----------
// Notes appear at the red line on the right as they sound and drift left, like a piano roll
// laid over a staff. Bar lines move with them, and drum hits tick along the bottom.

const canvas = $('score');
const g = canvas.getContext('2d');
const SPAN = 12; // seconds shown across the width
let notes = []; // { time, midi, level, length }
let hits = []; // drum hits: { time, level, low }
let bars = new Map(); // bar line times, keyed by ms so each bar is drawn once
let low = 48; // the pitch range shown, which follows the music smoothly
let high = 96;

function noteNumber(value) {
  let m = value.note ?? value.n;
  if (typeof m === 'string') {
    try { m = strudel.noteToMidi(m); } catch { return null; }
  }
  return typeof m === 'number' && isFinite(m) ? m : null;
}

function remember(hap, time, cps) {
  if (!hap.hasOnset?.()) return;
  const v = hap.value || {};
  const level = Math.min(1, (v.gain ?? 1) * (v.velocity ?? 1) * 1.6);
  const begin = hap.whole?.begin?.valueOf?.() ?? null;
  if (begin != null && Math.abs(begin - Math.round(begin)) < 1e-6) bars.set(Math.round(time * 1000), time);
  const midi = noteNumber(v);
  if (midi == null) {
    if (v.s) hits.push({ time, level, low: /kick|bd/.test(v.s) });
    return;
  }
  notes.push({ time, midi, level, length: Math.min(3, (hap.duration * Math.min(v.clip ?? 1, 1)) / cps) });
}

function color(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function pill(x, y, width, height) {
  const r = height / 2;
  width = Math.max(width, height);
  g.beginPath();
  g.moveTo(x + r, y - r);
  g.lineTo(x + width - r, y - r);
  g.arc(x + width - r, y, r, -Math.PI / 2, Math.PI / 2);
  g.lineTo(x + r, y + r);
  g.arc(x + r, y, r, Math.PI / 2, -Math.PI / 2);
  g.fill();
}

function draw() {
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, w, h);

  const ink = color('--ink');
  const rule = color('--rule');
  const accent = color('--accent');
  const top = 22;
  const bottom = h - 34; // below this is the drum row
  const nowX = w - Math.min(64, w * 0.08);
  const pxPerSec = (nowX - 8) / SPAN;
  const fadeIn = (x) => Math.max(0, Math.min(1, x / (w * 0.22))); // softer towards the left edge

  // five staff lines across the middle
  g.strokeStyle = rule;
  g.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const y = Math.round(top + ((bottom - top) * (i + 1)) / 6) + 0.5;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }

  if (ready) {
    const now = strudel.getAudioContext().currentTime;
    const xOf = (t) => nowX - (now - t) * pxPerSec;
    notes = notes.filter((n) => now - n.time < SPAN + 4);
    hits = hits.filter((d) => now - d.time < SPAN + 1);
    for (const [key, t] of bars) if (now - t > SPAN + 1) bars.delete(key);

    // let the pitch range follow the notes on screen, slowly
    const heard = notes.filter((n) => n.time <= now);
    if (heard.length) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const n of heard) { lo = Math.min(lo, n.midi); hi = Math.max(hi, n.midi); }
      lo -= 4; hi += 4;
      if (hi - lo < 30) { const mid = (hi + lo) / 2; lo = mid - 15; hi = mid + 15; }
      low += (lo - low) * 0.02;
      high += (hi - high) * 0.02;
    }
    const yOf = (m) => Math.max(top + 4, Math.min(bottom - 4, bottom - 8 - ((m - low) / (high - low)) * (bottom - top - 16)));
    const melodyFrom = low + (high - low) * 0.62; // the top of the range is drawn in red

    // bar lines
    g.lineWidth = 1;
    for (const t of bars.values()) {
      if (t > now) continue;
      const x = Math.round(xOf(t)) + 0.5;
      g.globalAlpha = fadeIn(x);
      g.strokeStyle = rule;
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x, h - 8);
      g.stroke();
    }

    // notes: a rounded bar for as long as each one sounds
    for (const n of notes) {
      if (n.time > now) continue; // not heard yet
      const x = xOf(n.time);
      const end = Math.min(nowX, x + n.length * pxPerSec);
      const y = yOf(n.midi);
      const age = now - n.time;
      const melody = n.midi >= melodyFrom;
      const strength = 0.35 + n.level * 0.65;
      g.globalAlpha = fadeIn(x) * (melody ? strength : strength * 0.55);
      g.fillStyle = melody ? accent : ink;
      const size = melody ? 7 : 5;
      pill(x - size / 2, y, end - x + size, size);
      if (age < 0.35) { // a ring that opens out as the note starts
        const k = age / 0.35;
        g.globalAlpha = (1 - k) * 0.6;
        g.strokeStyle = melody ? accent : ink;
        g.lineWidth = 1.25;
        g.beginPath();
        g.arc(x, y, size / 2 + 2 + k * 9, 0, Math.PI * 2);
        g.stroke();
      }
    }

    // drum hits along the bottom: a tall tick for the kick, a dot for the rest
    for (const d of hits) {
      if (d.time > now) continue;
      const x = xOf(d.time);
      g.globalAlpha = fadeIn(x) * (0.3 + d.level * 0.5);
      g.fillStyle = ink;
      if (d.low) g.fillRect(Math.round(x) - 1, h - 22, 2, 12);
      else g.fillRect(Math.round(x) - 1, h - 13, 2, 2);
    }

    // the red line where notes are heard
    g.globalAlpha = 0.5;
    g.fillStyle = accent;
    g.fillRect(Math.round(nowX), top - 10, 1.5, h - top + 2);
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(nowX + 0.75, top - 10, 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  requestAnimationFrame(draw);
}

// ---------- start ----------

async function main() {
  try {
    pieces = await (await fetch(PIECES_FILE, { cache: 'no-store' })).json();
    renderPicker();
    const fromHash = pieces.find((p) => `#${p.id}` === location.hash);
    await selectPiece(fromHash || pieces[0]);
  } catch (err) {
    console.error(err);
    setStatus(`Couldn't read ${PIECES_FILE}: ${err.message || err}`, true);
    return;
  }
  requestAnimationFrame(draw);
  try {
    await initStrudel({
      // Give Strudel its own audio context. Without this, @strudel/web 1.4.0 closes the
      // context it just made and nothing plays.
      audioContext: new AudioContext(),
      // play each note, and remember it for the drawing
      onSchedule: (hap, time, cps) => {
        remember(hap, time, cps);
        return strudel.webaudioOutput(hap, time, cps);
      },
      onEvalError: (err) => {
        lastError = err;
        console.error(err);
      },
    });
    ready = true;
    toggleLabel.textContent = 'Play';
    if (await loadSoundsFor(current)) setStatus('Ready');
  } catch (err) {
    console.error(err);
    setStatus(`Couldn't start Strudel: ${err.message || err}`, true);
  }
}

window.addEventListener('hashchange', () => {
  const piece = pieces.find((p) => `#${p.id}` === location.hash);
  if (piece && piece !== current) selectPiece(piece, true);
});

main();
})();
