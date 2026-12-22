// motif-engine: turns the music the page renders for an export into a file, a piece at a time,
// so a long export never has to hold all of its sound at once.
// The page sends { type: 'start' }, then one { type: 'chunk' } per minute or so of sound, then
// { type: 'end' }. Each answer carries the finished bytes for that part of the file.
// mp3 uses lamejs (vendor/lamejs, LGPL-3.0), a JavaScript port of LAME (lame.sourceforge.io).

let format = null;
let encoder = null;

// float samples (-1 to 1) to 16-bit, with a little random dither so quiet endings fade
// smoothly instead of crunching down to silence
function toInt16(data) {
  const out = new Int16Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const x = data[i] * 32767 + (Math.random() - Math.random());
    out[i] = x > 32767 ? 32767 : x < -32768 ? -32768 : Math.round(x);
  }
  return out;
}

function wavHeader(frames, rate) {
  const bytes = frames * 4; // 2 channels, 2 bytes each
  const view = new DataView(new ArrayBuffer(44));
  const text = (at, s) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // plain PCM
  view.setUint16(22, 2, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, bytes, true);
  return view.buffer;
}

function send(parts, type, extra = {}) {
  const buffers = parts.filter((p) => p.byteLength).map((p) => (p.byteOffset === 0 && p.byteLength === p.buffer.byteLength ? p.buffer : p.slice().buffer));
  postMessage({ type, parts: buffers, ...extra }, buffers);
}

onmessage = ({ data }) => {
  try {
    if (data.type === 'start') {
      format = data.format;
      if (format === 'mp3') {
        importScripts('vendor/lamejs/lame.min.js');
        encoder = new lamejs.Mp3Encoder(2, data.rate, data.kbps);
        send([], 'ready');
      } else {
        send([new Uint8Array(wavHeader(data.frames, data.rate))], 'ready');
      }
    } else if (data.type === 'chunk') {
      const left = toInt16(data.left.subarray(0, data.frames));
      const right = toInt16(data.right.subarray(0, data.frames));
      if (format === 'mp3') {
        const parts = [];
        const step = 1152 * 32;
        for (let i = 0; i < left.length; i += step) {
          parts.push(encoder.encodeBuffer(left.subarray(i, i + step), right.subarray(i, i + step)));
        }
        send(parts, 'chunk', { frames: left.length });
      } else {
        const both = new Int16Array(left.length * 2);
        for (let i = 0, j = 0; i < left.length; i++) {
          both[j++] = left[i];
          both[j++] = right[i];
        }
        send([new Uint8Array(both.buffer)], 'chunk', { frames: left.length });
      }
    } else if (data.type === 'end') {
      send(format === 'mp3' ? [encoder.flush()] : [], 'end');
      encoder = null;
    }
  } catch (err) {
    postMessage({ type: 'error', message: String(err?.message || err) });
  }
};
