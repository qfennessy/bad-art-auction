// Sound effects and music are made in the browser. Speech comes from recorded or live ElevenLabs clips.
import { band } from './band.js';
let ctx, master, musicBus, voiceBus, meter, wave, current;
let silent = false;
// Turns all sound off or on. Everything keeps playing in silence, so the show keeps its timing.
export function mute(on) { silent = on; if (master) master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03); }
export async function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = silent ? 0 : 1; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master);
    voiceBus = ctx.createGain(); voiceBus.connect(master); meter = ctx.createAnalyser(); meter.fftSize = 256; voiceBus.connect(meter); wave = new Uint8Array(256);
  }
  await ctx.resume();
}
const cache = new Map();
const load = (key) => {
  if (!cache.has(key)) cache.set(key, fetch(`/voice/${key}.mp3`).then((r) => { if (!r.ok) throw new Error(key); return r.arrayBuffer(); }).catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};
export const preload = (keys) => Promise.allSettled(keys.map(load));
export const decode = (buf) => ctx.decodeAudioData(buf);
export const clip = (key) => load(key).then((b) => ctx.decodeAudioData(b.slice(0))); // hundreds of clips stay small in memory until one is needed
export function hush() { try { current?.stop(); } catch { /* already over */ } current = null; }
export const speaking = () => !!current;
// How loud the voice is right now, from 0 to 1. It moves the auctioneer's mouth.
export function level() { if (!current || !meter) return 0; meter.getByteTimeDomainData(wave); let top = 0; for (const x of wave) top = Math.max(top, Math.abs(x - 128)); return Math.min(1, top / 70); }
// `rate` above 1 makes a voice squeaky, and below 1 makes it deep.
export function play(buffer, rate = 1) {
  hush();
  return new Promise((done) => {
    const n = ctx.createBufferSource(); n.buffer = buffer; n.playbackRate.value = rate; n.connect(voiceBus); current = n;
    musicBus.gain.setTargetAtTime(0.05, ctx.currentTime, 0.1);
    let over = false;
    const end = () => { if (over) return; over = true; clearTimeout(t); if (current === n) current = null; musicBus.gain.setTargetAtTime(0.16, ctx.currentTime, 0.3); done(); };
    const t = setTimeout(end, buffer.duration / rate * 1000 + 1500);
    n.onended = end; n.start();
  });
}
function tone(f, at, dur, vol, type = 'triangle', bus = master) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; o.connect(g); g.connect(bus);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.start(at); o.stop(at + dur + 0.02);
}
function noise(at, dur, vol, freq, q = 1) {
  const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol; n.buffer = b; n.connect(f); f.connect(g); g.connect(master); n.start(at);
}
export const fx = {
  gavel() { const t = ctx.currentTime; for (const d of [0, 0.22]) { noise(t + d, 0.09, 2.2, 900); tone(190, t + d, 0.13, 0.7, 'sine'); tone(410, t + d, 0.06, 0.3); } },
  bid() { const t = ctx.currentTime; tone(880, t, 0.5, 0.25); tone(1318, t + 0.07, 0.6, 0.22); },
  heart(n = 0) { const t = ctx.currentTime, f = [523, 587, 659, 784, 1047][n] ?? 1047; tone(f, t, 0.5, 0.26); tone(f * 1.5, t + 0.05, 0.5, 0.14); },
  tick() { tone(1200, ctx.currentTime, 0.05, 0.12, 'square'); },
  coins() { const t = ctx.currentTime; for (let i = 0; i < 9; i++) { tone(1568 + 200 * (i % 3), t + i * 0.07, 0.18, 0.1); tone(2637, t + i * 0.07, 0.1, 0.05); } },
  wake() { const t = ctx.currentTime; [330, 440, 587, 880].forEach((f, i) => tone(f, t + i * 0.05, 0.16, 0.16, 'square')); },
  boom() { if (!ctx) return; const t = ctx.currentTime + 0.15; noise(t, 0.7, 0.5, 90, 0.6); tone(52, t, 0.5, 0.35, 'sine'); for (let i = 0; i < 14; i++) noise(t + 0.25 + Math.random() * 0.9, 0.03, 0.10 * Math.random(), 2600 + Math.random() * 2600, 1.2); }, // a far-off firework
  whoosh() { const t = ctx.currentTime; for (let i = 0; i < 9; i++) noise(t + i * 0.05, 0.16, 0.22, 380 + i * 160, 0.7); },
  roll(secs = 2) { const t = ctx.currentTime; for (let x = 0; x < secs; x += 0.055) noise(t + x, 0.05, 0.1 + 0.3 * x / secs, 240, 0.9); },
  join() { const t = ctx.currentTime; tone(659, t, 0.25, 0.2); tone(988, t + 0.09, 0.35, 0.2); },
  right() { const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.6, 0.22)); this.clap(); },
  wrong() { const t = ctx.currentTime; [392, 370, 349, 311].forEach((f, i) => tone(f, t + i * 0.26, i === 3 ? 0.9 : 0.28, 0.2, 'sawtooth')); },
  clap(secs = 2.2) { const t = ctx.currentTime; for (let i = 0; i < secs * 55; i++) { const x = Math.random() * secs; noise(t + x, 0.03, 0.55 * (1 - x / secs) + 0.05, 1100 + Math.random() * 1400, 0.8); } },
};
let players, mood = null, tunes = true;
const strike = () => { players ??= band(ctx, musicBus); if (mood && tunes) players.play(mood); else players.stop(); };
// `on` is the kind of music: 'lobby', 'draw' or 'end'. Anything else stops it.
export function music(on) { on ||= null; if (on === mood) return; mood = on; if (ctx) strike(); }
export function allowMusic(yes) { if (yes === tunes) return; tunes = yes; if (ctx) strike(); }
export function nextTune() { if (mood && tunes) players?.skip(); }
