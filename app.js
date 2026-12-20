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

const canvas = $('score');
const g = canvas.getContext('2d');
const SPAN = 14; // seconds shown across the width
const LOW = 26; // lowest and highest MIDI notes drawn
const HIGH = 98;
let notes = [];

function noteNumber(value) {
  let m = value.note ?? value.n;
  if (typeof m === 'string') {
    try { m = strudel.noteToMidi(m); } catch { return null; }
  }
  return typeof m === 'number' && isFinite(m) ? m : null;
}

function remember(hap, time, cps) {
  const v = hap.value || {};
  const midi = noteNumber(v);
  if (midi == null || !hap.hasOnset?.()) return;
  notes.push({
    time,
    midi,
    level: Math.min(1, (v.gain ?? 1) * (v.velocity ?? 1) * 1.6),
    length: Math.min(3, (hap.duration * (v.clip ?? 1)) / cps),
  });
}

function color(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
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

  // five staff lines
  g.strokeStyle = rule;
  g.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const y = Math.round(h * (0.3 + i * 0.1)) + 0.5;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }

  if (ready) {
    const now = strudel.getAudioContext().currentTime;
    const pxPerSec = w / SPAN;
    const yOf = (m) => h - 14 - ((m - LOW) / (HIGH - LOW)) * (h - 28);
    notes = notes.filter((n) => now - n.time < SPAN + 3);
    for (const n of notes) {
      if (n.time > now) continue; // not heard yet
      const x = w - 24 - (now - n.time) * pxPerSec;
      const y = yOf(n.midi);
      const fresh = now - n.time < 0.6;
      const melody = n.midi >= 70;
      g.globalAlpha = 0.25 + n.level * 0.75;
      g.strokeStyle = g.fillStyle = melody || fresh ? accent : ink;
      g.lineWidth = 1.25;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + n.length * pxPerSec, y);
      g.globalAlpha *= 0.45; // tails lighter than note heads
      g.stroke();
      g.globalAlpha = 0.25 + n.level * 0.75;
      g.beginPath();
      g.ellipse(x, y, 4.5, 3.4, -0.35, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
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
