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
let liveCtx = null; // the audio context you hear (an export renders in others of its own)
let exporting = null; // the export being made, if one is
let seed = 0; // where the piece's endless stream starts (its SEED); kept when the piece is rebuilt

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
    saveLink();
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
      const ctx = liveCtx ?? strudel.getAudioContext();
      let done = 0;
      await Promise.all(
        urls.map((url) =>
          strudel.loadBuffer(url, ctx).then(() => {
            done++;
            setStatus(`Loading the sounds  ${Math.round((done / urls.length) * 100)}%`);
          }),
        ),
      );
      loadedSets.add(name);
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
    toggleButton.disabled = !!exporting;
  }
}

// keep: the same piece again with the same stream, picking up where it is (after your motif
// changes, so the new themes join in without starting over)
async function play({ keep = false } = {}) {
  if (!ready || !current || busy || exporting) return;
  const piece = current;
  if (!(await loadSoundsFor(piece))) return stop(false);
  if (piece !== current) return; // another piece was picked while loading
  try {
    await strudel.getAudioContext().resume();
    attachChain();
    if (!fading && chain) glide(chain.master.gain, 1);
    // Read the piece fresh each time, so edits show up on the next play.
    const res = await fetch(current.file, { cache: 'no-store' });
    if (!res.ok) throw new Error(`couldn't read ${current.file} (${res.status})`);
    const code = await res.text();
    if (piece !== current) return;
    lastError = null;
    if (!keep || !playing) {
      offer = { ...readOffer(code, piece) };
      fillMenus();
      barControls.clear();
      lastBar = null;
      seed = Math.floor(Math.random() * 1000);
    }
    // the page picks the stream's start itself, so a rebuild can keep it
    await strudel.evaluate(code.replace(/const SEED = Math\.floor\(Math\.random\(\) \* 1000\)/, `const SEED = ${seed}`));
    if (lastError) throw lastError;
    if (!keep || !playing) startedAt = performance.now();
    playing = true;
    updateTransport();
    applyEffects(); // the crackle starts with the music
  } catch (err) {
    console.error(err);
    stop(false);
    setStatus(`Something in ${current.file} went wrong:\n${err.message || err}`, true);
  }
}

function stop(say = true) {
  if (ready) strudel.hush();
  playing = false;
  applyEffects(); // the crackle stops with the music
  if (fading) unfade();
  updateTransport();
  showNow();
  if (say) setStatus('Stopped');
}

function updateTransport() {
  showMotif();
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
// motif: your own motif, as notes [{ midi, d }] (see your-motif.js), or null
const wanted = { variety: NORMAL, theme: null, key: null, part: null, tempo: 1, motif: null };
// what the piece can offer: theme names, part names, its own keys and its home key
// (mine: how many themes the piece can make from your motif)
let offer = { themes: [], sets: [], parts: [], keys: [], home: 7, mode: 'major', mine: 0 };
// what's playing now, for the small lines under the menus
const nowPlaying = { theme: null, key: null, part: null };

let barControls = new Map(); // bar number -> the controls as they were when that bar started
let lastBar = null;

function controlsAt(k) {
  if (exportControls) return exportControls(k);
  const known = barControls.get(k);
  if (known) return known;
  if (lastBar != null) {
    // an echo looking back into the bar before gets what's in force now
    if (k < lastBar && k >= lastBar - 2) return barControls.get(lastBar);
    // a jump far away means a new stream started: begin again
    if (k < lastBar || k > lastBar + 64) { barControls.clear(); lastBar = null; }
  }
  const before = lastBar != null ? barControls.get(lastBar) : null;
  const now = { variety: wanted.variety, theme: wanted.theme, key: wanted.key, part: wanted.part, mine: wanted.motif != null };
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
    const c = controlsAt(k);
    const want = c[name];
    if (want != null) {
      const i = names ? names.indexOf(want) : want;
      if (i !== -1) value = i;
    } else if (name === 'theme' && c.mine && names) {
      // with your motif set, the themes made from it take the place of the piece's own
      const mine = YOURS.map((n) => names.indexOf(n)).filter((i) => i !== -1);
      if (mine.length) value = mine[Math.abs(value) % mine.length];
    }
    showNow(name, names ? names[value] : value);
    return value;
  }).appLeft(auto);
}

// Your motif: a piece asks for themes made from it (see "YOUR OWN MOTIF" in the pieces), and gets
// none while there isn't one. your-motif.js does the writing.
const YOURS = motifThemes.NAMES;
let motifForBuild; // while an export reads the piece: the motif it took when it started
function yours(spec) {
  const notes = motifForBuild !== undefined ? motifForBuild : wanted.motif;
  if (!notes) return [];
  try {
    return motifThemes.build(spec, notes);
  } catch (err) {
    console.error(err);
    return [];
  }
}

// the pieces find these as motifEngine (on strudel.cc there's none, and the pieces play by themselves)
window.motifEngine = { block: blockOf, lock, yours };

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
  const hosts = /motifEngine\?\.yours/.test(code) ? code.match(/hosts:\s*\[([^\]]*)\]/) : null;
  return {
    ...readKey(piece.key),
    themes: themes ? [...themes[1].matchAll(/name:\s*'([^']*)'/g)].map((m) => m[1]) : [],
    // which set each theme is in (the pieces play one set of main themes at a time)
    sets: themes ? [...themes[1].matchAll(/name:\s*'[^']*'(?:,\s*set:\s*(\d+))?/g)].map((m) => m[1] ?? null) : [],
    parts: parts ? [...parts[1].matchAll(/([A-Za-z_]\w*)\s*:/g)].map((m) => m[1]) : [],
    keys: keys ? keys[1].split(',').map(Number).filter(Number.isFinite) : [],
    mine: hosts ? Math.min(YOURS.length, (hosts[1].match(/'[^']*'/g) || []).length) : 0,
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
  // a held theme or part this piece doesn't have (from a link, say) goes back to auto
  if (offer.themes.length && wanted.theme != null && !allThemes().includes(wanted.theme)) wanted.theme = null;
  if (offer.parts.length && wanted.part != null && !offer.parts.includes(wanted.part)) wanted.part = null;
  for (const name of Object.keys(menus)) {
    menus[name].value = wanted[name] == null ? '' : String(wanted[name]);
    menus[name].closest('.control').hidden = name !== 'key' && menus[name].options.length < 2;
  }
  showNow();
  showMotif();
}

// the themes the Theme menu offers: the piece's own, and the ones made from your motif
const yourThemes = () => (wanted.motif ? YOURS.slice(0, offer.mine) : []);
const allThemes = () => [...offer.themes, ...yourThemes()];

// the themes, grouped by set when the piece has sets, and yours in a group of their own
function themeOptions() {
  const group = (label, list) => {
    const g = document.createElement('optgroup');
    g.label = label;
    g.append(...list.map((t) => option(t, t)));
    return g;
  };
  const sets = [...new Set(offer.sets)];
  const own = sets.length < 2 || sets.includes(null)
    ? offer.themes.map((t) => option(t, t))
    : sets.map((set) => group(`set ${set}`, offer.themes.filter((t, i) => offer.sets[i] === set)));
  const mine = yourThemes();
  return mine.length ? [...own, group('your motif', mine)] : own;
}

function setOfTheme(name) {
  if (YOURS.includes(name)) return null;
  const set = offer.sets[offer.themes.indexOf(name)];
  return set && new Set(offer.sets).size > 1 ? set : null;
}

function learnNames(name, names) {
  if (name === 'theme') {
    // the piece's own themes, and how many it made from your motif
    const own = names.filter((n) => !YOURS.includes(n));
    const mine = Math.max(offer.mine, names.length - own.length);
    if (String(own) === String(offer.themes) && mine === offer.mine) return;
    // names that the file's text didn't show: no sets known for them
    offer = { ...offer, themes: own, mine, sets: String(own) === String(offer.themes) ? offer.sets : [] };
  } else {
    if (String(offer.parts) === String(names)) return;
    offer = { ...offer, parts: names.slice() };
  }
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
  saveLink();
});
for (const [name, menu] of Object.entries(menus)) {
  menu.addEventListener('change', () => {
    wanted[name] = menu.value === '' ? null : name === 'key' ? Number(menu.value) : menu.value;
    saveLink();
  });
}

// tempo: the pieces set their own speed when they start; the page scales it
let setSpeed = null; // Strudel's own way to set the speed (cycles a second)
let writtenSpeed = null; // the speed the piece asked for
tempoInput.addEventListener('input', () => {
  wanted.tempo = Number(tempoInput.value) / 100;
  showTempo();
  if (setSpeed && writtenSpeed) setSpeed(writtenSpeed * wanted.tempo);
  saveLink();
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
  saveLink();
});

// a new piece starts with its theme, key and part on Auto; variety and tempo carry over
async function offerFor(piece) {
  wanted.theme = wanted.key = wanted.part = null;
  resetMix(piece);
  nowPlaying.theme = nowPlaying.key = nowPlaying.part = null;
  offer = { ...readKey(piece.key), themes: [], sets: [], parts: [], keys: [], mine: 0 };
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

// ---------- mix it: the mixer, other sounds, effects, the sleep timer and the link ----------
// The pieces tag each of their sounds with a layer (melody, chords, bass, drums...). Every note
// passes through shapeNote on its way out, which turns it up or down, mutes it, or plays it on
// another instrument. These changes are heard straight away, not on the next bar.
// The effects and the sleep timer are on the page's own output, after everything else.

// the layers each piece has, from pieces.json ("layers"); the pieces also say them as they play
let layers = [];
const mix = {}; // layer -> { level: 0 to 1.5, muted }
const swap = { melody: null, chords: null }; // layer -> an instrument from INSTRUMENTS, or null
const fx = { reverb: 0, warmth: 0, crackle: 0 }; // 0 to 1 each
const SWAPPABLE = ['melody', 'chords'];

// The instruments a melody or chords can move to: every pitched sound the site already has.
// db: how loud its recordings are (measured), lo/hi: the range its recordings cover (midi),
// held: it sustains (strings, voices, winds). trim: a correction in dB, from listening tests,
// so a swapped instrument comes out about as loud as the one it replaces.
const INSTRUMENTS = [
  { id: 'piano', name: 'grand piano', set: 'salamander', s: 'piano', db: -22.5, lo: 21, hi: 108, for: 'both' },
  { id: 'keys', name: 'electric piano', set: 'toybox', s: 'keys', db: -12.3, lo: 48, hi: 84, for: 'both', trim: -1.5 },
  { id: 'harp', name: 'harp', set: 'glade', s: 'harp', db: -11.8, lo: 36, hi: 96, for: 'both', trim: -2 },
  { id: 'guitar', name: 'steel guitar', set: 'glade', s: 'guitar', db: -13.6, lo: 36, hi: 76, for: 'both', trim: -1.5 },
  { id: 'nylon', name: 'nylon guitar', set: 'bossa', s: 'nylon', db: -14, lo: 36, hi: 76, for: 'both', trim: -2 },
  { id: 'celesta', name: 'celesta', set: 'glade', s: 'celesta', db: -12.2, lo: 72, hi: 108, for: 'melody', trim: -2.5 },
  { id: 'glock', name: 'glockenspiel', set: 'winter', s: 'glock', db: -25.9, lo: 79, hi: 108, for: 'melody' },
  { id: 'bells', name: 'toy bells', set: 'toybox', s: 'bells', db: -14.9, lo: 72, hi: 108, for: 'melody', trim: -2.5 },
  { id: 'flute', name: 'flute', set: 'chamber', s: 'flute', db: -19.3, lo: 60, hi: 93, for: 'melody', held: true },
  { id: 'whistle', name: 'whistle', set: 'toybox', s: 'whistle', db: -7.9, lo: 60, hi: 84, for: 'melody', held: true },
  { id: 'lead', name: 'synth lead', set: 'toybox', s: 'lead', db: -10.6, lo: 60, hi: 96, for: 'melody', held: true, trim: -1 },
  { id: 'violins', name: 'violins', set: 'winter', s: 'violins', db: -22.3, lo: 55, hi: 86, for: 'both', held: true, trim: 2 },
  { id: 'viola', name: 'violas', set: 'chamber', s: 'viola', db: -22.9, lo: 48, hi: 79, for: 'chords', held: true, trim: 6 },
  { id: 'cello', name: 'cello', set: 'chamber', s: 'cello', db: -20.1, lo: 36, hi: 74, for: 'melody', held: true, trim: 2 },
  { id: 'horn', name: 'horns', set: 'winter', s: 'horn', db: -18.1, lo: 46, hi: 77, for: 'both', held: true },
  { id: 'choir', name: 'choir', set: 'glade', s: 'choir', db: -15.8, lo: 48, hi: 84, for: 'both', held: true, trim: 1.5 },
  { id: 'cowbell', name: 'cowbell', set: 'garage', s: 'cowbell', db: -22.4, lo: 60, hi: 90, for: 'melody', trim: -3 },
];
// how loud the sounds the pieces use are, so a swapped instrument comes out about as loud
const SOUND_DB = {
  piano_soft: -23.9, piano: -22.5, piano_loud: -22, keys: -12.3, lead: -10.6, whistle: -7.9,
  bells: -14.9, guitar: -13.6, harp: -11.8, choir: -15.8, celesta: -12.2, bowed: -14.5,
  nylon: -14, cello: -20.1, viola: -22.9, flute: -19.3, glock: -25.9, horn: -18.1,
  violins: -22.3, cowbell: -22.4,
};
const loadedSets = new Set(); // sound sets that are ready, so a swap only starts once it can sound

function tagLayer(name, pattern) {
  if (!layers.includes(name)) { layers = [...layers, name]; renderMix(); }
  return pattern.withValue((v) => (v && typeof v === 'object' ? { ...v, layer: name } : v));
}
window.motifEngine.layer = tagLayer;

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// When two parts move to the same instrument they can land on the very same note at the same
// moment (say the tune and its doubling an octave up, folded into a glockenspiel's range).
// Playing it twice only makes it louder and phasey, so the second one is dropped.
const swappedNotes = new Map(); // "time|sound|note" -> time

// the settings shapeNote goes by: the panel's own, or the ones an export took when it started
const liveShaping = { mix, swap, seen: swappedNotes };

// returns the note as it should sound, or null when its layer is muted
function shapeNote(hap, time, st = liveShaping) {
  const v = hap.value;
  if (!v || typeof v !== 'object' || v.layer == null) return hap;
  const name = v.layer;
  const m = st.mix[name];
  if (m && (m.muted || m.level === 0)) return null;
  const out = { ...v };
  delete out.layer;
  if (m && m.level !== 1) out.velocity = (out.velocity ?? 1) * m.level;
  const inst = st.swap[name];
  if (inst && loadedSets.has(inst.set)) {
    swapSound(out, inst);
    const key = `${time.toFixed(3)}|${out.s}|${out.note}`;
    if (st.seen.has(key)) return null;
    st.seen.set(key, time);
    if (st.seen.size > 400) for (const [k, t] of st.seen) if (t < time - 2) st.seen.delete(k);
  }
  return hap.withValue(() => out);
}

// moves a note onto another instrument: same pitch (folded into its range), about as loud
function swapSound(v, inst) {
  let midi = noteNumber(v);
  if (midi == null) return; // not a pitched note: leave it
  while (midi < inst.lo - 2) midi += 12;
  while (midi > inst.hi + 4) midi -= 12;
  const from = SOUND_DB[v.s] ?? inst.db;
  v.note = midi;
  delete v.n;
  delete v.freq;
  v.velocity = (v.velocity ?? 1) * clamp(10 ** ((from - inst.db + (inst.trim ?? 0)) / 20), 0.1, 4);
  v.s = inst.s;
  if (inst.held) {
    v.clip = 1; // strings, voices and winds play every note full length (short stabs would barely speak)
    v.release = Math.min(v.release ?? 0.2, 0.6);
  } else {
    delete v.attack; // a pluck starts at once, even when the strings it replaces faded in
  }
}

// ---- the page's output: reverb, warmth, crackle, a safety limiter and the sleep fade ----

let chain = null; // the nodes, made once the audio starts
let attachedTo = null; // Strudel's output node that's wired into the chain

// The reverb's echo and the crackle are made once and shared, so the pieces of an export
// (each rendered on its own) all sound the same where they join.
const madeBuffers = new Map();
function shared(name, rate, make) {
  const key = `${name}@${rate}`;
  if (!madeBuffers.has(key)) madeBuffers.set(key, make(rate));
  return madeBuffers.get(key);
}

function impulse(rate, seconds = 3.2) {
  const length = Math.floor(rate * seconds);
  const buffer = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate });
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const darker = 0.2 + 0.75 * (i / length); // the tail loses its top end as it dies away
      smooth += (1 - darker) * (Math.random() * 2 - 1 - smooth);
      data[i] = t < 0.014 ? 0 : smooth * Math.exp(-2.6 * t);
    }
  }
  return buffer;
}

const CRACKLE_SECONDS = 7;
function crackleBuffer(rate, seconds = CRACKLE_SECONDS) {
  const length = Math.floor(rate * seconds);
  const buffer = new AudioBuffer({ numberOfChannels: 1, length, sampleRate: rate });
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.006; // surface hiss
  const pop = (at, size, width) => {
    const sign = Math.random() < 0.5 ? -1 : 1;
    for (let j = 0; j < width && at + j < length; j++) data[at + j] += sign * size * Math.exp(-j / (width / 4)) * (j % 2 ? -0.6 : 1);
  };
  for (let n = 0; n < seconds * 26; n++) pop(Math.floor(Math.random() * length), 0.03 + Math.random() ** 3 * 0.25, 8 + Math.floor(Math.random() * 40));
  for (let n = 0; n < seconds * 0.7; n++) pop(Math.floor(Math.random() * length), 0.35 + Math.random() * 0.3, 30 + Math.floor(Math.random() * 90));
  return buffer;
}

// crackleAt: where in its loop the crackle starts (an export's later pieces pick up where it was)
function buildChain(ctx, crackleAt = 0) {
  const node = (make, settings = {}) => Object.assign(make, settings);
  const c = {
    ctx,
    input: ctx.createGain(),
    send: ctx.createGain(),
    reverb: node(ctx.createConvolver()),
    warmIn: ctx.createGain(),
    bypass: ctx.createGain(),
    shelf: node(ctx.createBiquadFilter(), { type: 'lowshelf' }),
    lowpass: node(ctx.createBiquadFilter(), { type: 'lowpass' }),
    shaper: node(ctx.createWaveShaper(), { oversample: '2x' }),
    warmOut: ctx.createGain(),
    crackle: ctx.createGain(),
    crackleTone: node(ctx.createBiquadFilter(), { type: 'highpass' }),
    limiter: ctx.createDynamicsCompressor(),
    master: ctx.createGain(),
  };
  c.reverb.buffer = shared('impulse', ctx.sampleRate, impulse);
  c.shelf.frequency.value = 250;
  c.lowpass.Q.value = 0;
  c.crackleTone.frequency.value = 600;
  // a limiter that only steps in near full volume (turned-up layers, a big reverb)
  c.limiter.threshold.value = -1.5;
  c.limiter.knee.value = 0;
  c.limiter.ratio.value = 20;
  c.limiter.attack.value = 0.002;
  c.limiter.release.value = 0.2;
  c.send.gain.value = 0;
  c.crackle.gain.value = 0;
  c.warmOut.gain.value = 0;

  c.input.connect(c.warmIn);
  c.input.connect(c.send);
  c.send.connect(c.reverb);
  c.reverb.connect(c.warmIn);
  c.warmIn.connect(c.bypass);
  c.warmIn.connect(c.shelf);
  c.shelf.connect(c.lowpass);
  c.lowpass.connect(c.shaper);
  c.shaper.connect(c.warmOut);
  c.bypass.connect(c.limiter);
  c.warmOut.connect(c.limiter);
  c.limiter.connect(c.master);
  c.master.connect(ctx.destination);

  const noise = ctx.createBufferSource();
  noise.buffer = shared('crackle', ctx.sampleRate, crackleBuffer);
  noise.loop = true;
  noise.connect(c.crackleTone);
  c.crackleTone.connect(c.crackle);
  c.crackle.connect(c.warmIn);
  noise.start(0, crackleAt % CRACKLE_SECONDS);
  c.noise = noise;
  return c;
}

// Strudel sends everything to one output node; plug that into the chain instead of the speakers.
// (Checked before every play, in case Strudel made a new one.)
function attachChain() {
  if (!ready) return;
  const ctx = strudel.getAudioContext();
  if (!chain || chain.ctx !== ctx) chain = buildChain(ctx);
  const out = strudel.getSuperdoughAudioController().output.destinationGain;
  if (out && out !== attachedTo) {
    out.disconnect();
    out.connect(chain.input);
    attachedTo = out;
    applyEffects();
  }
}

const glide = (param, value, time = 0.05) => {
  const now = chain.ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, time / 3);
};

function applyEffects() {
  if (chain) setEffects(chain, fx, playing, glide);
}

// sets a chain's effects to f; set(param, value[, time]) moves a knob (gliding, or at once)
function setEffects(c, f, crackleOn, set) {
  set(c.send.gain, f.reverb * 0.5);
  const w = f.warmth;
  set(c.bypass.gain, w > 0 ? 0 : 1);
  set(c.warmOut.gain, w > 0 ? 1 : 0);
  set(c.lowpass.frequency, 14000 * (1300 / 14000) ** w);
  set(c.shelf.gain, 3.5 * w);
  const k = Math.round((1 + 0.9 * w) * 20) / 20; // a gentle tape-like rounding of the loudest peaks
  if (c.curveFor !== k) {
    c.curveFor = k;
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 1024) - 1;
      curve[i] = Math.tanh(k * x) / k;
    }
    c.shaper.curve = curve;
  }
  set(c.crackle.gain, crackleOn ? f.crackle * 0.45 : 0, 0.3);
}

// ---- the sleep timer ----
const FADE = 60; // seconds of fading at the end
let sleepAt = null; // performance.now() when the music stops
let sleepMinutes = 0;
let fading = false;

function setSleep(minutes) {
  sleepMinutes = minutes;
  sleepAt = minutes ? performance.now() + minutes * 60000 : null;
  if (fading) unfade();
  showSleep();
}
function unfade() {
  fading = false;
  if (chain) glide(chain.master.gain, 1, 0.3);
}
function checkSleep() {
  if (sleepAt == null) return;
  const left = (sleepAt - performance.now()) / 1000;
  if (left <= FADE && !fading && playing && chain) {
    fading = true;
    const now = chain.ctx.currentTime;
    const g = chain.master.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + Math.max(0.5, left));
  }
  if (left <= 0) {
    sleepAt = null;
    if (playing) {
      stop(false);
      setStatus('Stopped · the sleep timer ran out');
    }
    fading = false;
    if (chain) chain.master.gain.setTargetAtTime(1, chain.ctx.currentTime + 0.5, 0.1);
  }
  showSleep();
}
function showSleep() {
  const minutes = sleepAt == null ? 0 : sleepMinutes;
  for (const b of document.querySelectorAll('#sleep button')) b.setAttribute('aria-pressed', String(Number(b.dataset.minutes) === minutes));
  const line = $('sleep-now');
  if (sleepAt == null) { line.textContent = 'off'; return; }
  const s = Math.max(0, Math.ceil((sleepAt - performance.now()) / 1000));
  line.textContent = `${fading ? 'fading out' : 'fades out'} · ${Math.floor(s / 60)}:${pad(s % 60)} left`;
}
setInterval(checkSleep, 1000);
for (const b of document.querySelectorAll('#sleep button')) {
  b.addEventListener('click', () => setSleep(Number(b.dataset.minutes)));
}
showSleep();

// ---- the mixer and sound swap panels ----

const fxInputs = { reverb: $('reverb'), warmth: $('warmth'), crackle: $('crackle') };

function renderMix() {
  const box = $('mixer');
  box.replaceChildren(...layers.map((name) => {
    mix[name] ??= { level: 1, muted: false };
    const row = document.createElement('div');
    row.className = 'mix-row';
    const id = `mix-${name}`;
    const label = Object.assign(document.createElement('label'), { htmlFor: id, className: 'mix-name', textContent: name });
    const slider = Object.assign(document.createElement('input'), { type: 'range', id, min: 0, max: 150, step: 5, value: Math.round(mix[name].level * 100) });
    const value = Object.assign(document.createElement('span'), { className: 'mix-value' });
    const mute = Object.assign(document.createElement('button'), { type: 'button', className: 'mute', textContent: 'mute' });
    mute.setAttribute('aria-label', `mute ${name}`);
    const show = () => {
      const pct = Math.round(mix[name].level * 100);
      value.textContent = `${pct}%`;
      mute.setAttribute('aria-pressed', String(mix[name].muted));
      mute.textContent = mix[name].muted ? 'muted' : 'mute';
      row.classList.toggle('muted', mix[name].muted || pct === 0);
      slider.setAttribute('aria-valuetext', `${pct} percent${mix[name].muted ? ', muted' : ''}`);
    };
    slider.addEventListener('input', () => { mix[name].level = Number(slider.value) / 100; show(); saveLink(); });
    mute.addEventListener('click', () => { mix[name].muted = !mix[name].muted; show(); saveLink(); });
    show();
    row.append(label, slider, mute, value);
    return row;
  }));
  $('mix-empty').hidden = layers.length > 0;
  renderSwaps();
}

function renderSwaps() {
  for (const name of SWAPPABLE) {
    const menu = $(`${name}-sound`);
    const control = menu.closest('.control');
    control.hidden = !layers.includes(name);
    menu.replaceChildren(
      option('', 'as written'),
      ...INSTRUMENTS.filter((i) => i.for === 'both' || i.for === name).map((i) => option(i.id, i.name)),
    );
    menu.value = swap[name]?.id ?? '';
  }
}

async function chooseSound(name, id) {
  const inst = INSTRUMENTS.find((i) => i.id === id) || null;
  swap[name] = inst;
  saveLink();
  const line = $(`${name}-sound`).closest('.control').querySelector('.control-now');
  if (!inst) { line.textContent = ''; return; }
  if (loadedSets.has(inst.set)) { line.textContent = ''; return; }
  if (!ready) return; // loaded once Strudel starts
  line.textContent = 'loading…';
  try {
    await loadSoundSet(inst.set);
    loadedSets.add(inst.set);
    if (swap[name] === inst) line.textContent = '';
    if (playing) updateTransport();
    else setStatus('Ready');
  } catch (err) {
    console.error(err);
    line.textContent = 'couldn’t load that sound';
  }
}
for (const name of SWAPPABLE) $(`${name}-sound`).addEventListener('change', (e) => chooseSound(name, e.target.value));

function showFx() {
  for (const [name, input] of Object.entries(fxInputs)) {
    input.value = String(Math.round(fx[name] * 100));
    const pct = Math.round(fx[name] * 100);
    $(`${name}-value`).textContent = pct === 0 ? 'off' : `${pct}%`;
  }
}
for (const [name, input] of Object.entries(fxInputs)) {
  input.addEventListener('input', () => {
    fx[name] = Number(input.value) / 100;
    showFx();
    applyEffects();
    saveLink();
  });
}
showFx();

// a new piece starts with its own layers, each at full volume and as written
function resetMix(piece) {
  for (const k of Object.keys(mix)) delete mix[k];
  swap.melody = swap.chords = null;
  layers = (piece.layers || []).slice();
  renderMix();
  for (const name of SWAPPABLE) $(`${name}-sound`).closest('.control').querySelector('.control-now').textContent = '';
}

$('mix-reset').addEventListener('click', () => {
  for (const m of Object.values(mix)) Object.assign(m, { level: 1, muted: false });
  swap.melody = swap.chords = null;
  Object.assign(fx, { reverb: 0, warmth: 0, crackle: 0 });
  renderMix();
  showFx();
  applyEffects();
  saveLink();
});

// ---- the link: the address keeps the piece and every setting, so it can be saved or sent ----
// e.g. #black-ice?tempo=110&theme=ice+rink&mix=drums.60&mute=bass&melody=harp&reverb=40&motif=e4-g4-a4.2

function linkFor() {
  const p = new URLSearchParams();
  if (wanted.variety !== NORMAL) p.set('variety', VARIETY[wanted.variety].name.toLowerCase());
  if (wanted.tempo !== 1) p.set('tempo', String(Math.round(wanted.tempo * 100)));
  for (const name of ['theme', 'key', 'part']) if (wanted[name] != null) p.set(name, String(wanted[name]));
  const levels = Object.entries(mix).filter(([, m]) => m.level !== 1).map(([n, m]) => `${n}.${Math.round(m.level * 100)}`);
  if (levels.length) p.set('mix', levels.join(','));
  const muted = Object.entries(mix).filter(([, m]) => m.muted).map(([n]) => n);
  if (muted.length) p.set('mute', muted.join(','));
  for (const name of SWAPPABLE) if (swap[name]) p.set(name, swap[name].id);
  for (const name of Object.keys(fx)) if (fx[name]) p.set(name, String(Math.round(fx[name] * 100)));
  if (wanted.motif) p.set('motif', motifThemes.motifText(wanted.motif));
  const query = p.toString().replace(/%2C/g, ',');
  return `#${current.id}${query ? `?${query}` : ''}`;
}

let saveTimer = null;
function saveLink() {
  if (!current) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    history.replaceState(null, '', linkFor());
    renderPresets(); // which preset (if any) this is now
  }, 250);
}

function readLink(hash = location.hash) {
  const [id, query = ''] = hash.replace(/^#/, '').split('?');
  return { piece: pieces.find((p) => p.id === id), params: new URLSearchParams(query) };
}

// sets every control from a link's settings (anything it doesn't mention goes back to normal)
function applyLink(params) {
  setMotif(motifThemes.parseMotif(params.get('motif')), { save: false });
  const variety = VARIETY.findIndex((v) => v.name.toLowerCase() === (params.get('variety') || '').toLowerCase());
  wanted.variety = variety === -1 ? NORMAL : variety;
  const tempo = Number(params.get('tempo'));
  wanted.tempo = Number.isFinite(tempo) && tempo ? clamp(Math.round(tempo / 5) * 5, 70, 130) / 100 : 1;
  wanted.theme = params.get('theme') || null;
  wanted.part = params.get('part') || null;
  const key = params.has('key') ? Number(params.get('key')) : NaN;
  wanted.key = Number.isInteger(key) && key >= -6 && key <= 5 ? key : null;
  varietyInput.value = String(wanted.variety);
  tempoInput.value = String(Math.round(wanted.tempo * 100));
  showVariety();
  showTempo();
  if (setSpeed && writtenSpeed) setSpeed(writtenSpeed * wanted.tempo);
  fillMenus();

  for (const m of Object.values(mix)) Object.assign(m, { level: 1, muted: false });
  for (const item of (params.get('mix') || '').split(',')) {
    const [name, pct] = item.split('.');
    if (mix[name] && Number.isFinite(Number(pct))) mix[name].level = clamp(Math.round(Number(pct) / 5) * 5, 0, 150) / 100;
  }
  for (const name of (params.get('mute') || '').split(',')) if (mix[name]) mix[name].muted = true;
  renderMix();
  for (const name of SWAPPABLE) {
    const id = params.get(name);
    if (id && layers.includes(name) && INSTRUMENTS.some((i) => i.id === id)) chooseSound(name, id);
    else swap[name] = null;
  }
  renderSwaps();
  for (const name of Object.keys(fx)) {
    const pct = Number(params.get(name));
    fx[name] = Number.isFinite(pct) ? clamp(Math.round(pct / 5) * 5, 0, 100) / 100 : 0;
  }
  showFx();
  applyEffects();
}

$('share').addEventListener('click', async () => {
  clearTimeout(saveTimer);
  history.replaceState(null, '', linkFor());
  const note = $('share-now');
  try {
    await navigator.clipboard.writeText(location.href);
    note.textContent = 'link copied. Paste it anywhere to open this exact mix.';
  } catch {
    note.textContent = 'copy the address from the address bar: it has all your settings.';
  }
});

// ---------- make it yours: your own motif, and saved presets ----------

// ---- your motif ----
// You tap a short tune on the little keyboard (or the computer keys under it). When you press
// use it, the piece is rebuilt with two more themes made from your tune (your-motif.js writes
// them) and plays those until you stop using it. The stream carries on where it was.

const KEYBOARD = { low: 60, high: 76 }; // C4 to E5
// computer keys for the keyboard: the white keys along the middle row, the black ones above
const KEY_LETTERS = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ';': 76 };
const isBlack = (midi) => [1, 3, 6, 8, 10].includes(midi % 12);
const draft = { notes: [], times: [] }; // what you're tapping now
let draftDone = false; // the draft was used: the next tap starts a new one
let motifPlayback = []; // timers of "hear it"

const motifNotes = $('motif-notes');
const motifUse = $('motif-use');
const motifHear = $('motif-hear');
const motifClear = $('motif-clear');
const motifOff = $('motif-off');
const motifNow = $('motif-now');

function buildKeyboard() {
  const board = $('keyboard');
  const whites = [];
  for (let m = KEYBOARD.low; m <= KEYBOARD.high; m++) if (!isBlack(m)) whites.push(m);
  const width = 100 / whites.length;
  for (let m = KEYBOARD.low; m <= KEYBOARD.high; m++) {
    const key = document.createElement('button');
    key.type = 'button';
    key.className = `key${isBlack(m) ? ' black' : ''}`;
    key.dataset.midi = String(m);
    const name = motifThemes.nameOf(m, false);
    key.setAttribute('aria-label', name.replace('#', ' sharp '));
    if (isBlack(m)) {
      const left = whites.indexOf(m + 1) * width;
      key.style.left = `calc(${left}% - ${width * 0.3}%)`;
      key.style.width = `${width * 0.6}%`;
    } else if (m % 12 === 0) {
      key.textContent = name; // the Cs, to find your way
    }
    // pointerdown, not click, so a note sounds the moment you touch it
    key.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      tap(m);
    });
    key.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(m); }
    });
    board.append(key);
  }
}

// one note of the keyboard, heard straight away (on the piano once it has loaded)
function sound(midi, when = 0, length = 0.5) {
  if (!ready) return;
  const ctx = strudel.getAudioContext();
  if (ctx.state !== 'running') ctx.resume();
  const piano = loadedSets.has('salamander');
  const value = piano
    ? { s: 'piano', note: midi, velocity: 0.8, gain: 0.85, release: 0.4 }
    : { s: 'triangle', note: midi, velocity: 0.7, gain: 0.5, attack: 0.005, decay: 0.2, sustain: 0.5, release: 0.25, lpf: 2400 };
  Promise.resolve()
    .then(() => strudel.superdough(value, ctx.currentTime + 0.03 + when, length))
    .catch((err) => console.warn(err));
}

function flash(midi) {
  const key = document.querySelector(`.key[data-midi="${midi}"]`);
  if (!key) return;
  key.classList.add('down');
  setTimeout(() => key.classList.remove('down'), 160);
}

function tap(midi) {
  sound(midi);
  flash(midi);
  if (draftDone) {
    draft.notes = [];
    draft.times = [];
    draftDone = false;
  }
  if (draft.notes.length >= motifThemes.MAX_NOTES) {
    motifNow.textContent = `${motifThemes.MAX_NOTES} notes is the most. press use it, or start over.`;
    return;
  }
  draft.notes.push(midi);
  draft.times.push(performance.now());
  showMotif();
}

// the notes as you'd read them: e4 g4 a4–– (a dash for each extra beat a note lasts)
const motifWords = (notes) => notes.map((n) => `${motifThemes.nameOf(n.midi, false).replace('#', '♯')}${'–'.repeat(n.d - 1)}`).join(' ');
const draftMotif = () => {
  const ds = motifThemes.rhythmOf(draft.times);
  return draft.notes.map((midi, i) => ({ midi, d: ds[i] }));
};
const sameMotif = (a, b) => motifThemes.motifText(a || []) === motifThemes.motifText(b || []);

function showMotif() {
  const tapping = draft.notes.length > 0 && !draftDone;
  const shown = tapping ? draftMotif() : wanted.motif;
  motifNotes.replaceChildren();
  if (shown) {
    const span = Object.assign(document.createElement('span'), { textContent: motifWords(shown) });
    if (tapping) span.className = 'draft';
    motifNotes.append(span);
  }
  motifUse.disabled = !tapping || draft.notes.length < 2 || (wanted.motif && sameMotif(draftMotif(), wanted.motif));
  motifHear.disabled = !shown;
  motifClear.disabled = !tapping;
  motifOff.hidden = !wanted.motif;
  if (tapping) {
    motifNow.textContent = draft.notes.length < 2 ? 'keep going: at least 2 notes'
      : `${draft.notes.length} of ${motifThemes.MAX_NOTES} notes. press use it when it sounds right.`;
  } else if (wanted.motif) {
    const name = current ? current.title : 'the piece';
    motifNow.textContent = offer.mine
      ? `${name} is building its themes from your motif${playing ? '' : ' (press play to hear it)'}`
      : `${name} can't use a motif`;
  } else {
    motifNow.textContent = 'no motif yet';
  }
}

// sets your motif (or none), and rebuilds the piece if it's playing so the change is heard
let rebuildTimer = null;
function setMotif(notes, { save = true } = {}) {
  const next = notes && notes.length >= 2 ? notes : null;
  if (sameMotif(next, wanted.motif) && !!next === !!wanted.motif) { showMotif(); return; }
  wanted.motif = next;
  fillMenus();
  showMotif();
  if (save) saveLink();
  if (playing) {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => play({ keep: true }), 60);
  }
}

motifUse.addEventListener('click', () => {
  if (draft.notes.length < 2) return;
  const notes = draftMotif();
  draftDone = true;
  setMotif(notes);
});
motifClear.addEventListener('click', () => {
  draft.notes = [];
  draft.times = [];
  draftDone = false;
  showMotif();
});
motifOff.addEventListener('click', () => {
  if (wanted.theme && YOURS.includes(wanted.theme)) wanted.theme = null;
  setMotif(null);
});
motifHear.addEventListener('click', () => {
  const tapping = draft.notes.length > 0 && !draftDone;
  const notes = tapping ? draftMotif() : wanted.motif;
  if (!notes) return;
  motifPlayback.forEach(clearTimeout);
  const beat = 0.28; // seconds per tap of the shortest gap
  let at = 0;
  motifPlayback = notes.map((n) => {
    const when = at;
    at += n.d * beat;
    sound(n.midi, when, n.d * beat * 0.95);
    return setTimeout(() => flash(n.midi), when * 1000 + 30);
  });
});

// the computer keyboard plays the keys too (not while you're typing in a box)
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.closest?.('input, select, textarea, [contenteditable="true"]'))) return;
  const midi = KEY_LETTERS[e.key.toLowerCase()];
  if (midi == null) return;
  e.preventDefault();
  tap(midi);
});

buildKeyboard();

// ---- presets ----
// A preset is a name and a link (the same link "copy a link" makes), kept in this browser's
// storage. Picking one opens its link: the piece, the steering, the mix and the motif.

const PRESETS_KEY = 'motif-engine:presets';
const MAX_PRESETS = 30;
const presetList = $('presets');
const presetName = $('preset-name');
const presetNow = $('preset-now');

function readPresets() {
  try {
    const list = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    return Array.isArray(list) ? list.filter((p) => p && typeof p.name === 'string' && typeof p.link === 'string') : [];
  } catch {
    return [];
  }
}
function writePresets(list) {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
    return true;
  } catch (err) {
    console.warn(err);
    presetNow.textContent = 'this browser won’t let the page save anything (private mode?)';
    return false;
  }
}

function renderPresets() {
  const list = readPresets();
  const here = current ? linkFor() : '';
  presetList.replaceChildren();
  if (!list.length) {
    presetList.append(Object.assign(document.createElement('li'), { className: 'presets-empty', textContent: 'nothing saved yet' }));
    return;
  }
  for (const p of list) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preset';
    const piece = readLink(p.link).piece;
    button.append(
      Object.assign(document.createElement('span'), { className: 'name', textContent: p.name }),
      Object.assign(document.createElement('span'), { className: 'what', textContent: piece ? piece.title : '' }),
    );
    if (p.link === here) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => usePreset(p));
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'preset-delete';
    del.textContent = '×';
    del.setAttribute('aria-label', `delete ${p.name}`);
    del.addEventListener('click', () => {
      writePresets(readPresets().filter((q) => q.name !== p.name));
      presetNow.textContent = `deleted ${p.name}`;
      renderPresets();
    });
    li.append(button, del);
    presetList.append(li);
  }
}

$('preset-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!current) return;
  const name = presetName.value.trim().replace(/\s+/g, ' ').slice(0, 40)
    || `${current.title} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  const list = readPresets();
  const same = list.findIndex((p) => p.name.toLowerCase() === name.toLowerCase());
  const entry = { name, link: linkFor() };
  if (same !== -1) list[same] = entry;
  else {
    if (list.length >= MAX_PRESETS) { presetNow.textContent = `that's ${MAX_PRESETS} presets, the most. delete one first.`; return; }
    list.push(entry);
  }
  if (!writePresets(list)) return;
  presetName.value = '';
  presetNow.textContent = same !== -1 ? `updated ${name}` : `saved ${name}`;
  renderPresets();
});

async function usePreset(p) {
  const { piece, params } = readLink(p.link);
  if (!piece) { presetNow.textContent = 'that preset’s piece isn’t here any more'; return; }
  clearTimeout(saveTimer);
  history.replaceState(null, '', p.link);
  if (piece !== current) {
    // the motif first, so the new piece starts with it
    wanted.motif = motifThemes.parseMotif(params.get('motif'));
    await selectPiece(piece, true);
  }
  applyLink(params);
  history.replaceState(null, '', linkFor());
  presetNow.textContent = `${p.name}${playing ? '' : ' · press play to hear it'}`;
  renderPresets();
}

// ---------- export it: the piece as a file, as long as you like ----------
// The page plays the piece again into "offline" audio contexts, which render as fast as the
// computer can instead of in real time, a minute of the file at a time. Each minute goes to a
// worker (export-worker.js) that turns it into mp3 or wav while the next minute renders, and
// the finished parts are kept as a Blob, which the browser can hold on disk. So a long export
// never holds more than a minute or two of raw sound at once.
// Every minute is rendered with a run-up: the notes from the seconds before it, so notes and
// echoes that started earlier are still ringing as it begins. The minutes overlap by a tenth
// of a second and cross-fade there, so the joins can't be heard.

const EXPORT_CROSSFADE = 0.1; // seconds two rendered minutes overlap
const EXPORT_SLICE = 2; // seconds of notes handed to the renderer at a time, so it never holds too many
const EXPORT_LOOKBACK = 40; // how far back to look for notes still ringing (the longest is about 30 s)
const EXPORT_FADE = 6; // seconds the file fades out over at its end
const MP3_KBPS = 192;
// A phone has less room for a big file than a computer, so it gets shorter limits.
const PHONE = matchMedia('(pointer: coarse)').matches;
const EXPORT_CHUNK = PHONE ? 30 : 60; // seconds of the file rendered at a time
// Each offline context renders on a thread of its own, so a few minutes render side by side
// (fewer on a phone or a small computer, which have less memory).
const EXPORT_AT_ONCE = Math.max(1, Math.min(PHONE || (navigator.deviceMemory ?? 8) <= 2 ? 2 : 3, (navigator.hardwareConcurrency || 2) - 1));
const FORMATS = {
  mp3: { type: 'audio/mpeg', max: PHONE ? 120 : 180, bytesPerMinute: () => (MP3_KBPS * 1000 / 8) * 60 },
  wav: { type: 'audio/wav', max: PHONE ? 20 : 60, bytesPerMinute: (rate) => rate * 4 * 60 },
};

let exportControls = null; // while an export reads the piece: the steering it took when it started
let exportUrl = null;

const exportInput = $('export-minutes');
const exportFormat = $('export-format');
const exportButton = $('export');
const exportCancel = $('export-cancel');
const exportNow = $('export-now');
const exportProgress = $('export-progress');
const exportFile = $('export-file');

const megabytes = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB`);
const clockOf = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(Math.floor(s % 60))}` : `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`);

function exportMinutes() {
  const n = Number(exportInput.value);
  return Number.isFinite(n) ? n : 0;
}

// the size line, the limits and whether the button can be pressed
function showExport() {
  const format = FORMATS[exportFormat.value];
  exportInput.max = String(format.max);
  const minutes = exportMinutes();
  const ok = minutes >= 1 && minutes <= format.max;
  const rate = liveCtx?.sampleRate ?? 48000;
  $('export-size').textContent = !ok
    ? (minutes > format.max ? `${exportFormat.value} goes up to ${format.max} minutes here` : 'at least 1 minute')
    : `about ${megabytes(format.bytesPerMinute(rate) * minutes)}`;
  exportInput.setCustomValidity(ok ? '' : 'out of range');
  for (const b of document.querySelectorAll('#export-picks button')) {
    b.setAttribute('aria-pressed', String(Number(b.dataset.minutes) === minutes));
    b.disabled = !!exporting;
  }
  exportButton.disabled = !ready || !ok || !!exporting;
  exportInput.disabled = exportFormat.disabled = !!exporting;
}
exportInput.addEventListener('input', showExport);
exportFormat.addEventListener('change', showExport);
for (const b of document.querySelectorAll('#export-picks button')) {
  b.addEventListener('click', () => { exportInput.value = b.dataset.minutes; showExport(); });
}
showExport();

// The piece's code, read again but not played: its tempo is caught instead of set.
async function readPattern(code) {
  let cps = 0.5;
  const unpure = (x) => (x && x._Pattern ? x.__pure : x);
  const names = ['setcps', 'setCps', 'setcpm', 'setCpm'];
  const kept = names.map((n) => globalThis[n]);
  globalThis.setcps = globalThis.setCps = (x) => { cps = Number(unpure(x)); return strudel.silence; };
  globalThis.setcpm = globalThis.setCpm = (x) => { cps = Number(unpure(x)) / 60; return strudel.silence; };
  try {
    const { output } = strudel.transpiler(code, { emitMiniLocations: false, emitWidgets: false });
    const pattern = await Function(`"use strict";return (async ()=>{${output}})()`)();
    if (!pattern || typeof pattern.queryArc !== 'function') throw new Error('the piece gave no music to export');
    return { pattern, cps };
  } finally {
    names.forEach((n, i) => { globalThis[n] = kept[i]; });
  }
}

// The steering for an export, fixed when it starts, so later bars and earlier ones agree
// however the renderer reads them (and turning a knob meanwhile doesn't change the file).
function fixedControls(w) {
  let freeze = null;
  return (k) => {
    const c = { variety: w.variety, theme: w.theme, key: w.key, part: w.part, mine: w.motif != null };
    if (w.variety === 0) c.freeze = freeze ??= { at: k, level: NORMAL };
    return c;
  };
}

// Superdough (Strudel's sound engine) plays into whichever audio context it's given, and closes
// the one it leaves. The one you listen with must stay open, and one that's finished rendering
// can't be closed, so it's told they're closed already. Switching also empties superdough's
// pool of spare audio nodes, so it never hands one context a node from another.
function useAudioContext(next) {
  const leaving = strudel.getAudioContext();
  Object.defineProperty(leaving, 'state', { configurable: true, get: () => 'closed' });
  try {
    strudel.setAudioContext(next);
  } finally {
    delete leaving.state;
  }
}

// Strudel's own reverb (.room) makes its echo in the background. A render waits for it, so the
// first notes of a minute aren't dry.
let reverbsMade = []; // only those of renders still going: a finished render must be let go
let reverbHooked = false;
function hookReverbs() {
  if (reverbHooked || typeof BaseAudioContext.prototype.createReverb !== 'function') return;
  reverbHooked = true;
  const make = BaseAudioContext.prototype.createReverb;
  BaseAudioContext.prototype.createReverb = function (...args) {
    const node = make.apply(this, args);
    if (exporting) reverbsMade.push(node);
    return node;
  };
}
async function reverbsReady(ctx) {
  for (let waited = 0; waited < 3000; waited += 10) {
    if (reverbsMade.every((r) => r.context !== ctx || r.buffer)) return;
    await new Promise((r) => setTimeout(r, 10));
  }
}

// How long after it starts a note can still be heard, in seconds (a little more, never less).
// seconds: how long the note is held (Strudel has already stretched it by its clip).
function ringsFor(v, seconds) {
  // a recording with no clip or release plays to its end: the longest here are about 7 s, a bit
  // more pitched down. Anything else stops when it's let go, after its release.
  let ring = v.clip == null && v.release == null && !v.loop ? Math.max(seconds, 8.5) : seconds + (v.release ?? 0) + 0.1;
  if (v.room) ring += (v.roomsize ?? v.size ?? v.rsize ?? 2) + 0.5;
  if (v.delay) ring += 2.5;
  return ring;
}

// The notes for the part of the file from `from` to `to` (seconds), and those from before it
// that are still ringing, in the order they start: [{ value, on (seconds), hap }]
function notesFor(job, from, to) {
  const { pattern, cps, shaping } = job;
  const haps = pattern.queryArc(Math.max(0, from - EXPORT_LOOKBACK) * cps, to * cps, { _cps: cps });
  const list = [];
  for (const hap of haps) {
    if (!hap.hasOnset()) continue;
    const on = hap.whole.begin.valueOf() / cps;
    if (on < to) list.push({ hap, on });
  }
  list.sort((a, b) => a.on - b.on);
  shaping.seen = new Map(); // each part decides alone which doubled notes to drop, the same way every time
  const notes = [];
  for (const { hap, on } of list) {
    const shaped = shapeNote(hap, on, shaping);
    if (!shaped) continue;
    shaped.ensureObjectValue?.();
    const v = shaped.value;
    const seconds = shaped.duration / cps;
    if (on < from && on + ringsFor(v, seconds) <= from) continue;
    notes.push({ value: v, on, seconds, cycle: hap.whole.begin.valueOf() });
  }
  return notes;
}

// Renders frames a to b of the file (plus the overlap after b) and returns them, or null if
// the export was cancelled.
// Only one render talks to superdough at a time (it has one "current" context).
let turnTaken = Promise.resolve();
function inTurn(fn) {
  const run = turnTaken.then(fn);
  turnTaken = run.catch(() => {});
  return run;
}

// Strudel's few effects that run as AudioWorklets (crush, shape, distort and the like) make a
// render much slower, and renders with them can't run side by side. So a minute is first
// rendered without them; if one of its notes needed one, that minute (and every one after it)
// is rendered again with them.
function forgetReverbs(ctx) {
  reverbsMade = reverbsMade.filter((r) => r.context !== ctx);
}

async function renderMinute(job, a, b, overlap, onProgress) {
  if (!job.worklets) {
    const part = await renderPart(job, a, b, overlap, onProgress, false);
    if (!part || !part.errors) return part?.sound ?? null;
    job.worklets = true;
  }
  const part = await renderPart(job, a, b, overlap, onProgress, true);
  if (part) job.errors += part.errors;
  return part?.sound ?? null;
}

async function renderPart(job, a, b, overlap, onProgress, worklets) {
  const { rate } = job;
  const from = a / rate;
  const notes = notesFor(job, from, (b + overlap) / rate);
  // the run-up: back to the earliest note still ringing, and long enough for the page's own
  // reverb and limiter to settle
  let start = a === 0 ? 0 : from - (job.fx.reverb ? 3.5 : 1);
  if (a > 0 && notes.length) start = Math.min(start, notes[0].on);
  const startFrame = Math.max(0, Math.floor(start * rate));
  const ctx = new OfflineAudioContext(2, b + overlap - startFrame, rate);
  try {
    return await renderInto(ctx, job, notes, { a, b, overlap, startFrame, onProgress, worklets });
  } finally {
    forgetReverbs(ctx);
  }
}

async function renderInto(ctx, job, notes, { a, b, overlap, startFrame, onProgress, worklets }) {
  const { rate, cps } = job;
  const startAt = startFrame / rate;
  const length = ctx.length;
  let errors = 0;
  let controller = null;
  await inTurn(async () => {
    if (job.cancelled) return;
    useAudioContext(ctx);
    strudel.setSuperdoughAudioController(null);
    controller = strudel.getSuperdoughAudioController();
    await strudel.initAudio({ disableWorklets: !worklets });
    const c = buildChain(ctx, startAt);
    setEffects(c, job.fx, true, (param, value) => { param.value = value; });
    // effects that are off are left out, so the render has less to do
    if (!job.fx.reverb) c.send.disconnect();
    if (!job.fx.warmth) c.warmIn.disconnect(c.shelf);
    if (!job.fx.crackle) c.noise.stop();
    const out = controller.output.destinationGain;
    out.disconnect();
    out.connect(c.input);
  });

  let i = 0;
  const schedule = (until) => inTurn(async () => {
    if (job.cancelled) return;
    useAudioContext(ctx);
    strudel.setSuperdoughAudioController(controller);
    while (i < notes.length && notes[i].on - startAt < until) {
      const n = notes[i++];
      try {
        await strudel.superdough({ ...n.value }, n.on - startAt, n.seconds, cps, n.cycle);
      } catch (err) {
        errors++;
        if (worklets && job.errors + errors < 5) console.warn(err);
      }
    }
  });
  const seconds = length / rate;
  const quantum = 128 / rate;
  const pauseAt = (t) => {
    const at = Math.ceil(t / quantum) * quantum;
    return at > 0 && at < seconds - quantum ? ctx.suspend(at) : null;
  };
  const canPause = typeof ctx.suspend === 'function';
  let next = EXPORT_SLICE;
  if (job.cancelled) return null;
  await schedule(canPause ? next : Infinity);
  let pause = canPause ? pauseAt(next - 0.5) : null;
  await reverbsReady(ctx);
  const rendered = ctx.startRendering();
  while (pause) {
    await pause;
    if (job.cancelled) return null; // left paused: it's dropped
    onProgress(a, Math.max(0, startFrame + ctx.currentTime * rate - a));
    await schedule(next + EXPORT_SLICE);
    next += EXPORT_SLICE;
    pause = pauseAt(next - 0.5);
    await reverbsReady(ctx);
    ctx.resume();
  }
  const buffer = await rendered;
  if (job.cancelled) return null;
  const at = a - startFrame;
  return { errors, sound: [0, 1].map((ch) => buffer.getChannelData(ch).slice(at, at + (b - a) + overlap)) };
}

async function runExport() {
  if (exporting || !ready) return;
  const piece = current;
  const format = exportFormat.value;
  const minutes = exportMinutes();
  const job = {
    cancelled: false,
    errors: 0,
    fx: { ...fx },
    shaping: { mix: Object.fromEntries(Object.entries(mix).map(([k, m]) => [k, { ...m }])), swap: { ...swap }, seen: new Map() },
    wanted: { ...wanted },
  };
  exporting = job;
  const wasPlaying = playing;
  const liveController = strudel.getSuperdoughAudioController();
  let worker = null;
  let wakeLock = null;
  let swapped = false;
  const began = performance.now();
  const say = (text) => { exportNow.textContent = text; };
  if (exportUrl) { URL.revokeObjectURL(exportUrl); exportUrl = null; }
  exportFile.hidden = true;
  exportCancel.hidden = false;
  exportProgress.hidden = false;
  exportProgress.value = 0;
  toggleButton.disabled = true;
  showExport();
  say('getting ready…');
  window.addEventListener('beforeunload', holdPage);
  try {
    hookReverbs();
    if (!(await loadSoundsFor(piece))) throw new Error('couldn’t load the sounds');
    for (const inst of Object.values(job.shaping.swap)) {
      if (inst) { await loadSoundSet(inst.set); loadedSets.add(inst.set); }
    }
    const res = await fetch(piece.file, { cache: 'no-store' });
    if (!res.ok) throw new Error(`couldn’t read ${piece.file} (${res.status})`);
    const code = await res.text();
    if (job.cancelled) return;
    if (wasPlaying) stop(false);
    exportControls = fixedControls(job.wanted);
    motifForBuild = job.wanted.motif;
    const read = await readPattern(code).finally(() => { motifForBuild = undefined; });
    job.pattern = read.pattern;
    job.cps = read.cps * job.wanted.tempo;
    job.rate = liveCtx.sampleRate;
    const total = Math.round(minutes * 60 * job.rate);
    const fadeFrames = Math.round(Math.min(EXPORT_FADE, minutes * 6) * job.rate);
    const chunk = EXPORT_CHUNK * job.rate;
    const overlap = Math.round(EXPORT_CROSSFADE * job.rate);

    // the worker that writes the file
    worker = new Worker('export-worker.js?v=1');
    const files = [];
    let waiting = null;
    const ask = (message, transfer = []) => {
      waiting = new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => {
          if (data.type === 'error') return reject(new Error(data.message));
          if (data.parts.length) files.push(new Blob(data.parts));
          resolve(data);
        };
        worker.onerror = (e) => reject(new Error(e.message || 'the file writer stopped'));
      });
      worker.postMessage(message, transfer);
      return waiting;
    };
    await ask({ type: 'start', format, rate: job.rate, frames: total, kbps: MP3_KBPS });
    try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may sleep: fine on a computer */ }

    let shown = 0;
    const rendered = new Map(); // where each part starts -> how much of it is rendered
    const progress = (a, frames) => {
      rendered.set(a, frames);
      const now = performance.now();
      if (now - shown < 250) return;
      shown = now;
      let sum = 0;
      for (const f of rendered.values()) sum += f;
      const frame = Math.min(total, sum);
      const done = Math.min(1, frame / total);
      exportProgress.value = done;
      const spent = (now - began) / 1000;
      const left = done > 0.02 ? (spent / done) * (1 - done) : null;
      say(`rendering ${clockOf(frame / job.rate)} of ${clockOf(total / job.rate)} · ${Math.floor(done * 100)}%${left != null ? ` · about ${left < 60 ? `${Math.max(5, Math.round(left / 5) * 5)} s` : `${Math.round(left / 60)} min`} left` : ''}`);
    };

    swapped = true;
    const parts = [];
    for (let a = 0; a < total; a += chunk) parts.push({ a, b: Math.min(a + chunk, total) });
    const begin = (k) => {
      const p = parts[k];
      p.sound = renderMinute(job, p.a, p.b, p.b < total ? overlap : 0, progress);
      p.sound.catch(() => { job.cancelled = true; }); // one fails: the others stop too
    };
    for (let k = 0; k < Math.min(EXPORT_AT_ONCE, parts.length); k++) begin(k);
    let tail = null; // the overlap from the minute before, to cross-fade with
    let peak = 0;
    for (let k = 0; k < parts.length; k++) {
      const { a, b } = parts[k];
      const more = b < total ? overlap : 0;
      const sound = await parts[k].sound;
      parts[k].sound = null;
      if (!sound) return;
      progress(a, b - a);
      if (k + EXPORT_AT_ONCE < parts.length) begin(k + EXPORT_AT_ONCE);
      for (let ch = 0; ch < 2; ch++) {
        const data = sound[ch];
        if (tail) for (let i = 0; i < overlap; i++) { const w = (i + 0.5) / overlap; data[i] = tail[ch][i] * (1 - w) + data[i] * w; }
        // the fade at the very end of the file
        for (let i = Math.max(0, total - fadeFrames - a); i < b - a; i++) {
          const left = (total - a - i) / fadeFrames;
          data[i] *= Math.sin((Math.PI / 2) * Math.min(1, left)) ** 2;
        }
        for (let i = 0; i < b - a; i++) { const x = Math.abs(data[i]); if (x > peak) peak = x; }
      }
      tail = more ? sound.map((d) => d.slice(b - a)) : null;
      const [left, right] = sound; // handed over whole: the worker writes only the first b - a frames
      await waiting; // the worker is still writing the minute before: one at a time
      ask({ type: 'chunk', left, right, frames: b - a }, [left.buffer, right.buffer]);
    }
    await waiting;
    await ask({ type: 'end' });
    job.peak = peak;

    const blob = new Blob(files, { type: FORMATS[format].type });
    const name = `${piece.id}-${minutes % 60 === 0 && minutes >= 60 ? `${minutes / 60}-hour${minutes > 60 ? 's' : ''}` : `${minutes}-min`}.${format}`;
    exportUrl = URL.createObjectURL(blob);
    exportFile.href = exportUrl;
    exportFile.download = name;
    exportFile.textContent = `save ${name} · ${megabytes(blob.size)}`;
    exportFile.hidden = false;
    exportProgress.value = 1;
    const took = (performance.now() - began) / 1000;
    say(`done in ${clockOf(took)}${job.errors ? ` · ${job.errors} notes couldn’t be played` : ''}. if it didn’t download by itself, save it here:`);
    window.motifEngine.lastExport = { name, size: blob.size, seconds: took, peak, errors: job.errors, url: exportUrl };
    exportFile.click();
  } catch (err) {
    console.error(err);
    job.failed = true;
    job.cancelled = true; // stops any minute still rendering
    say(`couldn’t export: ${err.message || err}`);
    exportProgress.hidden = true;
  } finally {
    if (job.cancelled && !job.failed) {
      say('cancelled');
      exportProgress.hidden = true;
    }
    await turnTaken; // a render that's still talking to superdough finishes that first
    if (swapped || strudel.getAudioContext() !== liveCtx) {
      useAudioContext(liveCtx);
      strudel.setSuperdoughAudioController(liveController);
    }
    exportControls = null;
    barControls.clear();
    lastBar = null;
    reverbsMade = [];
    worker?.terminate();
    wakeLock?.release?.().catch(() => {});
    window.removeEventListener('beforeunload', holdPage);
    exporting = null;
    exportCancel.hidden = true;
    toggleButton.disabled = busy;
    showExport();
    if (wasPlaying && !playing) play(); // the music comes back (a new stream of it)
  }
}

function holdPage(e) {
  e.preventDefault();
  e.returnValue = '';
}

exportButton.addEventListener('click', runExport);
exportCancel.addEventListener('click', () => {
  if (exporting) exporting.cancelled = true;
  exportNow.textContent = 'cancelling…';
});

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
    const now = (liveCtx ?? strudel.getAudioContext()).currentTime;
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
    const link = readLink();
    await selectPiece(link.piece || pieces[0]);
    if (link.piece) applyLink(link.params);
    showMotif();
    renderPresets();
  } catch (err) {
    console.error(err);
    setStatus(`Couldn't read ${PIECES_FILE}: ${err.message || err}`, true);
    return;
  }
  requestAnimationFrame(draw);
  try {
    liveCtx = new AudioContext();
    const repl = await initStrudel({
      // Give Strudel its own audio context. Without this, @strudel/web 1.4.0 closes the
      // context it just made and nothing plays.
      audioContext: liveCtx,
      // play each note, and remember it for the drawing
      onSchedule: (hap, time, cps) => {
        const note = shapeNote(hap, time); // the mixer and sound swap
        if (!note) return;
        remember(note, time, cps);
        return strudel.webaudioOutput(note, time, cps);
      },
      onEvalError: (err) => {
        lastError = err;
        console.error(err);
      },
    });
    hookTempo(repl.scheduler);
    ready = true;
    attachChain();
    // sounds picked from a link before the audio could start
    for (const name of SWAPPABLE) if (swap[name]) chooseSound(name, swap[name].id);
    toggleLabel.textContent = 'Play';
    showExport();
    if (await loadSoundsFor(current)) setStatus('Ready');
  } catch (err) {
    console.error(err);
    setStatus(`Couldn't start Strudel: ${err.message || err}`, true);
  }
}

// a link pasted into the address bar of an open page
window.addEventListener('hashchange', async () => {
  const { piece, params } = readLink();
  if (!piece) return;
  if (piece !== current) {
    wanted.motif = motifThemes.parseMotif(params.get('motif')); // so the new piece starts with it
    await selectPiece(piece, true);
  }
  applyLink(params);
});

main();
})();
