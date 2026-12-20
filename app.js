// Loads Strudel and the local piano samples, then plays never-home-endless.js.
// You don't need to touch this file to change the music: edit never-home-endless.js instead.

const GENERATOR_FILE = 'never-home-endless.js';
const SAMPLE_DIR = new URL('samples/salamander/', location.href).href;

// The Salamander piano was recorded every 3 half steps (A, C, D#, F#) from A0 to C8.
// Strudel picks the nearest recorded note and retunes it for the notes in between.
// "s" stands for sharp in the file names, because # can't be used in a web address.
const PITCHES = ['A0'];
for (let octave = 1; octave <= 7; octave++) {
  PITCHES.push(`C${octave}`, `Ds${octave}`, `Fs${octave}`, `A${octave}`);
}
PITCHES.push('C8');

// Strudel sound name -> file prefix in samples/salamander
const LAYERS = { piano_soft: 'soft', piano: 'mid', piano_loud: 'loud' };

const playButton = document.getElementById('play');
const stopButton = document.getElementById('stop');
const statusLine = document.getElementById('status');

function setStatus(text, isError = false) {
  statusLine.textContent = text;
  statusLine.classList.toggle('error', isError);
}

function sampleMap() {
  const map = {};
  for (const [sound, prefix] of Object.entries(LAYERS)) {
    map[sound] = Object.fromEntries(PITCHES.map((p) => [p, `${prefix}-${p}.mp3`]));
  }
  return map;
}

async function loadPiano() {
  const map = sampleMap();
  await strudel.samples(map, SAMPLE_DIR);

  // Load every sample up front so the first notes aren't late or missing.
  const urls = Object.values(map).flatMap((bank) => Object.values(bank).map((file) => SAMPLE_DIR + file));
  const ctx = strudel.getAudioContext();
  let done = 0;
  await Promise.all(
    urls.map((url) =>
      strudel.loadBuffer(url, ctx).then(() => {
        done++;
        setStatus(`Loading the piano samples… ${done} of ${urls.length}`);
      }),
    ),
  );
}

let lastError = null;

async function main() {
  try {
    await initStrudel({
      // Give Strudel its own audio context. Without this, @strudel/web 1.4.0 closes the
      // context it just made and nothing plays.
      audioContext: new AudioContext(),
      onEvalError: (err) => {
        lastError = err;
        console.error(err);
      },
    });
    await loadPiano();
    setStatus('Ready. Press Play.');
    playButton.textContent = 'Play';
    playButton.disabled = false;
  } catch (err) {
    console.error(err);
    setStatus(`Couldn't load the piano: ${err.message || err}`, true);
  }
}

playButton.addEventListener('click', async () => {
  playButton.disabled = true;
  try {
    await strudel.getAudioContext().resume();
    // Read the generator fresh each time, so edits show up on the next Play.
    const res = await fetch(GENERATOR_FILE, { cache: 'no-store' });
    if (!res.ok) throw new Error(`couldn't read ${GENERATOR_FILE} (${res.status})`);
    const code = await res.text();
    lastError = null;
    await strudel.evaluate(code);
    if (lastError) throw lastError;
    setStatus('Playing. Every press of Play starts a new endless stream.');
    stopButton.disabled = false;
  } catch (err) {
    console.error(err);
    setStatus(`Something in ${GENERATOR_FILE} went wrong:\n${err.message || err}`, true);
  } finally {
    playButton.disabled = false;
    playButton.textContent = 'Play again';
  }
});

stopButton.addEventListener('click', () => {
  strudel.hush();
  stopButton.disabled = true;
  playButton.textContent = 'Play';
  setStatus('Stopped.');
});

main();
