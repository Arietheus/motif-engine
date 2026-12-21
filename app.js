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
  $('piece-number').textContent = pad(index + 1);
  const title = $('piece-title');
  title.textContent = piece.title;
  if (piece.subtitle) {
    const sub = document.createElement('span');
    sub.className = 'subtitle';
    sub.textContent = piece.subtitle;
    title.append(' ', sub);
  }
  $('piece-about').textContent = piece.about || '';
  const details = $('piece-details');
  details.replaceChildren(...(piece.details || []).map((d) => Object.assign(document.createElement('li'), { textContent: d })));
  document.title = `${piece.title}${piece.subtitle ? ` (${piece.subtitle})` : ''} · motif-engine`;
  $('piece-select').value = piece.id;
  for (const row of document.querySelectorAll('#tracklist button')) {
    if (row.dataset.id === piece.id) row.setAttribute('aria-current', 'true');
    else row.removeAttribute('aria-current');
  }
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
  // the list of pieces you click on; it works the dropdown, which does the rest
  const list = $('tracklist');
  list.replaceChildren(...pieces.map((piece, i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.dataset.id = piece.id;
    const num = Object.assign(document.createElement('span'), { className: 'num', textContent: pad(i + 1) });
    const name = Object.assign(document.createElement('span'), { className: 'name', textContent: piece.title });
    const what = Object.assign(document.createElement('span'), { className: 'what', textContent: (piece.details || [])[0] || '' });
    row.append(num, name, what);
    row.addEventListener('click', () => {
      if (select.value === piece.id) return;
      select.value = piece.id;
      select.dispatchEvent(new Event('change'));
    });
    const li = document.createElement('li');
    li.append(row);
    return li;
  }));
  const soon = document.createElement('li');
  soon.className = 'soon';
  soon.textContent = `${pad(pieces.length + 1)}  more on the way`;
  list.append(soon);
  select.addEventListener('change', () => {
    const piece = pieces.find((p) => p.id === select.value);
    if (piece) selectPiece(piece, true);
  });
}

async function selectPiece(piece, fromClick = false) {
  current = piece;
  showPiece(piece);
  offerFor(piece);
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
    offer = { ...readOffer(code, piece) };
    fillMenus();
    barControls.clear();
    lastBar = null;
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
  showNow();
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

// ---------- the controls ----------
// The pieces ask the page, bar by bar, how much to change and whether a theme, a key or a part
// is held (see "the page's controls" in each piece). A bar's answer is fixed the first time the
// music asks for that bar, so a change starts on the next bar line and never cuts a note in two.
// Tempo is the exception: it changes straight away, which doesn't cut notes either.

const VARIETY = [
  { name: 'Still', about: 'stays on what it’s playing' }, // no stretch: it freezes instead
  { name: 'Steady', about: 'changes rarely', stretch: 4 },
  { name: 'Gentle', about: 'changes now and then', stretch: 2 },
  { name: 'Normal', about: 'as it was written', stretch: 1 },
  { name: 'Wild', about: 'changes all the time', stretch: 0.5 },
];
const NORMAL = 3;

// what the controls are set to now (null = the piece decides)
const wanted = { variety: NORMAL, theme: null, key: null, part: null, tempo: 1 };
// what the piece can offer: theme names, part names, its own keys and its home key
let offer = { themes: [], sets: [], parts: [], keys: [], home: 7, mode: 'major' };
// what's playing now, for the small lines under the menus
const nowPlaying = { theme: null, key: null, part: null };

let barControls = new Map(); // bar number -> the controls as they were when that bar started
let lastBar = null;

function controlsAt(k) {
  const known = barControls.get(k);
  if (known) return known;
  if (lastBar != null) {
    // an echo looking back into the bar before gets what's in force now
    if (k < lastBar && k >= lastBar - 2) return barControls.get(lastBar);
    // a jump far away means a new stream started: begin again
    if (k < lastBar || k > lastBar + 64) { barControls.clear(); lastBar = null; }
  }
  const before = lastBar != null ? barControls.get(lastBar) : null;
  const now = { variety: wanted.variety, theme: wanted.theme, key: wanted.key, part: wanted.part };
  if (now.variety === 0) {
    // Still: keep using the choices of the last bar before it was turned on
    now.freeze = before?.freeze ?? { at: k, level: before ? before.variety : NORMAL };
  }
  barControls.set(k, now);
  lastBar = k;
  if (barControls.size > 96) barControls.delete(barControls.keys().next().value);
  return now;
}

// Which block of bars bar k is in, for a choice that normally changes every `bars` bars.
// phrase: the shortest block that makes sense (a theme shouldn't stop halfway).
function blockOf(k, every, phrase = 1) {
  const c = controlsAt(k);
  const level = c.freeze ? c.freeze.level : c.variety;
  const bar = c.freeze ? c.freeze.at - 1 : k;
  return Math.floor(bar / Math.max(1, phrase, every * VARIETY[level].stretch));
}

// Holds a choice the piece would make (auto) on what the control asks for, bar by bar.
// names: the piece's names for its choices (themes, parts), so the control can use names.
function lock(name, auto, names) {
  if (names) learnNames(name, names);
  return strudel.signal((t) => Math.floor(t)).segment(1).fmap((k) => (value) => {
    const want = controlsAt(k)[name];
    if (want != null) {
      const i = names ? names.indexOf(want) : want;
      if (i !== -1) value = i;
    }
    showNow(name, names ? names[value] : value);
    return value;
  }).appLeft(auto);
}

// the pieces find these as motifEngine (on strudel.cc there's none, and the pieces play by themselves)
window.motifEngine = { block: blockOf, lock };

// ---- the panel ----

const varietyInput = $('variety');
const tempoInput = $('tempo');
const menus = { theme: $('theme-select'), key: $('key-select'), part: $('part-select') };

const SHARPS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// "G minor" -> { home: 7, mode: 'minor' }
function readKey(text = 'C major') {
  const m = /^([A-G])([#♯b♭]?)\s+(\w+)/.exec(text.trim()) || [];
  const shift = m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0;
  return { home: ((PITCH[m[1]] ?? 0) + shift + 12) % 12, mode: m[3] || 'major' };
}
// the name of the key `by` half steps from the piece's home key, like "B♭ major"
function nameOfKey(by) {
  const pc = (((offer.home + by) % 12) + 12) % 12;
  return `${(offer.mode === 'major' ? FLATS : SHARPS)[pc]} ${offer.mode}`;
}

// Reads the theme names, part names and keys out of a piece's file, so the menus are ready
// before it plays. (When it plays, the piece tells the page its names itself.)
function readOffer(code, piece) {
  const themes = code.match(/const themes = \[([\s\S]*?)\n\]/);
  const parts = code.match(/const (?:ENERGY|PART)_WEIGHTS = \{([^}]*)\}/);
  const keys = code.match(/const KEYS = \[([^\]]*)\]/);
  return {
    ...readKey(piece.key),
    themes: themes ? [...themes[1].matchAll(/name:\s*'([^']*)'/g)].map((m) => m[1]) : [],
    // which set each theme is in (the pieces play one set of main themes at a time)
    sets: themes ? [...themes[1].matchAll(/name:\s*'[^']*'(?:,\s*set:\s*(\d+))?/g)].map((m) => m[1] ?? null) : [],
    parts: parts ? [...parts[1].matchAll(/([A-Za-z_]\w*)\s*:/g)].map((m) => m[1]) : [],
    keys: keys ? keys[1].split(',').map(Number).filter(Number.isFinite) : [],
  };
}

function option(value, text) {
  return Object.assign(document.createElement('option'), { value, textContent: text });
}

function fillMenus() {
  menus.theme.replaceChildren(option('', 'Auto'), ...themeOptions());
  menus.part.replaceChildren(option('', 'Auto'), ...offer.parts.map((p) => option(p, p)));
  // every key, the piece's own ones first
  const all = Array.from({ length: 12 }, (_, i) => i - 6); // half steps from home, -6 to +5
  const own = all.filter((by) => offer.keys.includes(by));
  const other = all.filter((by) => !offer.keys.includes(by));
  const byPitch = (a, b) => ((offer.home + a + 12) % 12) - ((offer.home + b + 12) % 12);
  const group = (label, list) => {
    const g = document.createElement('optgroup');
    g.label = label;
    g.append(...list.sort(byPitch).map((by) => option(String(by), nameOfKey(by))));
    return g;
  };
  menus.key.replaceChildren(option('', 'Auto'), group('Its own keys', own), group('Other keys', other));
  for (const name of Object.keys(menus)) {
    menus[name].value = wanted[name] == null ? '' : String(wanted[name]);
    menus[name].closest('.control').hidden = name !== 'key' && menus[name].options.length < 2;
  }
  showNow();
}

// the themes, grouped by set when the piece has sets
function themeOptions() {
  const sets = [...new Set(offer.sets)];
  if (sets.length < 2 || sets.includes(null)) return offer.themes.map((t) => option(t, t));
  return sets.map((set) => {
    const g = document.createElement('optgroup');
    g.label = `set ${set}`;
    g.append(...offer.themes.filter((t, i) => offer.sets[i] === set).map((t) => option(t, t)));
    return g;
  });
}

function setOfTheme(name) {
  const set = offer.sets[offer.themes.indexOf(name)];
  return set && new Set(offer.sets).size > 1 ? set : null;
}

function learnNames(name, names) {
  const list = name === 'theme' ? 'themes' : 'parts';
  if (String(offer[list]) === String(names)) return;
  // names that the file's text didn't show: no sets known for them
  offer = { ...offer, [list]: names.slice(), ...(list === 'themes' ? { sets: [] } : {}) };
  fillMenus();
}

let nowQueued = false;
function showNow(name, value) {
  if (name) {
    if (nowPlaying[name] === value) return;
    nowPlaying[name] = value;
  }
  if (nowQueued) return;
  nowQueued = true;
  requestAnimationFrame(() => {
    nowQueued = false;
    for (const [what, menu] of Object.entries(menus)) {
      const line = menu.closest('.control').querySelector('.control-now');
      const value = nowPlaying[what];
      const set = what === 'theme' && value != null ? setOfTheme(value) : null;
      line.textContent = !playing || value == null ? ''
        : `playing ${what === 'key' ? nameOfKey(value) : value}${set ? ` · set ${set}` : ''}`;
    }
  });
}

function showVariety() {
  const v = VARIETY[wanted.variety];
  $('variety-value').textContent = `${v.name} · ${v.about}`;
  varietyInput.setAttribute('aria-valuetext', `${v.name}, ${v.about}`);
}
function showTempo() {
  const pct = Math.round(wanted.tempo * 100);
  $('tempo-value').textContent = pct === 100 ? '100% · as written' : `${pct}%`;
}

varietyInput.addEventListener('input', () => {
  wanted.variety = Number(varietyInput.value);
  showVariety();
});
for (const [name, menu] of Object.entries(menus)) {
  menu.addEventListener('change', () => {
    wanted[name] = menu.value === '' ? null : name === 'key' ? Number(menu.value) : menu.value;
  });
}

// tempo: the pieces set their own speed when they start; the page scales it
let setSpeed = null; // Strudel's own way to set the speed (cycles a second)
let writtenSpeed = null; // the speed the piece asked for
tempoInput.addEventListener('input', () => {
  wanted.tempo = Number(tempoInput.value) / 100;
  showTempo();
  if (setSpeed && writtenSpeed) setSpeed(writtenSpeed * wanted.tempo);
});

function hookTempo(scheduler) {
  setSpeed = scheduler.setCps.bind(scheduler);
  scheduler.setCps = (cps = 0.5) => {
    writtenSpeed = cps;
    setSpeed(cps * wanted.tempo);
  };
}

$('reset').addEventListener('click', () => {
  Object.assign(wanted, { variety: NORMAL, theme: null, key: null, part: null, tempo: 1 });
  varietyInput.value = String(NORMAL);
  tempoInput.value = '100';
  for (const menu of Object.values(menus)) menu.value = '';
  showVariety();
  showTempo();
  if (setSpeed && writtenSpeed) setSpeed(writtenSpeed);
});

// a new piece starts with its theme, key and part on Auto; variety and tempo carry over
async function offerFor(piece) {
  wanted.theme = wanted.key = wanted.part = null;
  nowPlaying.theme = nowPlaying.key = nowPlaying.part = null;
  offer = { ...readKey(piece.key), themes: [], parts: [], keys: [] };
  fillMenus();
  try {
    const res = await fetch(piece.file, { cache: 'no-store' });
    if (res.ok && piece === current) {
      offer = readOffer(await res.text(), piece);
      fillMenus();
    }
  } catch (err) {
    console.warn(err);
  }
}
showVariety();
showTempo();

// ---------- the moving score ----------
// Notes appear at the red line on the right as they sound and drift left, like a piano roll
// laid over a staff. Bar lines move with them, and drum hits tick along the bottom.

const canvas = $('score');
const g = canvas.getContext('2d');
const SPAN = 12; // seconds shown across the width
let notes = []; // { time, midi, level, length }
let hits = []; // drum hits: { time, level, low }
let barLines = new Map(); // bar line times, keyed by ms so each bar is drawn once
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
  if (begin != null && Math.abs(begin - Math.round(begin)) < 1e-6) barLines.set(Math.round(time * 1000), time);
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
    for (const [key, t] of barLines) if (now - t > SPAN + 1) barLines.delete(key);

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
    for (const t of barLines.values()) {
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
    const repl = await initStrudel({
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
    hookTempo(repl.scheduler);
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
