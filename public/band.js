// A small band, made in the browser. Old carols that belong to everyone, each in its own style.
// The band plays the tune, makes up a solo that is new every time, plays the tune again on another instrument, and moves on.
const semis = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, Ab: 8, A: 9, Bb: 10, B: 11 };
const midi = (n) => semis[n.slice(0, -1)] + 12 * (+n.at(-1) + 1), hz = (m) => 440 * 2 ** ((m - 69) / 12);
const chord = (c) => { const [, r, q] = /^([A-G][#b]?)(m7|m|7)?$/.exec(c), k = semis[r]; return { root: k, tones: [0, q?.startsWith('m') ? 3 : 4, 7].map((x) => (k + x) % 12), color: (k + (q ? 10 : 9)) % 12, third: q?.startsWith('m') ? 3 : 4 }; };
// Each tune is a list of bars: "chords: note beats note beats". A bar with two chords changes half way.
const bars = (s) => s.trim().split('|').map((b) => { const [c, n] = b.split(':'), w = n.trim().split(/\s+/), notes = []; for (let i = 0, at = 0; i < w.length; i += 2) { if (w[i] !== 'R') notes.push([at, midi(w[i]), +w[i + 1]]); at += +w[i + 1]; } return { chords: c.trim().split(',').map(chord), notes }; });
const jingle = 'C: E4 1 E4 1 E4 2|C: E4 1 E4 1 E4 2|C: E4 1 G4 1 C4 1.5 D4 .5|C7: E4 4|F: F4 1 F4 1 F4 1.5 F4 .5|C: F4 1 E4 1 E4 1 E4 .5 E4 .5|';
const deckA = 'C: G4 1.5 F4 .5 E4 1 D4 1|Am: C4 1 D4 1 E4 1 C4 1|G7,C: D4 .5 E4 .5 F4 .5 D4 .5 E4 1.5 D4 .5|G7,C: C4 1 B3 1 C4 2|';
const treeA = 'C: C5 .75 C5 .25 C5 1.5 D5 .5|C7: E5 .75 E5 .25 E5 1.5 E5 .5|Dm,G7: D5 .5 E5 .5 F5 1 B4 1|G7,C: D5 1 C5 1 ';
const godA = 'Dm: D4 1 A4 1 A4 1 G4 1|Dm,Bb: F4 1 E4 1 D4 1 C4 1|Bb,A7: D4 1 E4 1 F4 1 G4 1|';
const greenA = 'Am: C5 2 D5 1|Am: E5 1.5 F5 .5 E5 1|G: D5 2 B4 1|Em: G4 1.5 A4 .5 B4 1|';
const greenC = 'C: G5 3|C: G5 1.5 F#5 .5 E5 1|G: D5 2 B4 1|Em: G4 1.5 A4 .5 B4 1|';
export const TUNES = {
  jingle: { minor: false, key: 0, beats: 4, bars: bars('C: G3 1 E4 1 D4 1 C4 1|C: G3 3 G3 .5 G3 .5|C: G3 1 E4 1 D4 1 C4 1|F: A3 4|Dm: A3 1 F4 1 E4 1 D4 1|G7: B3 4|G7: G4 1 G4 1 F4 1 D4 1|C: E4 4|' + jingle + 'D7: E4 1 D4 1 D4 1 E4 1|G7: D4 2 G4 2|' + jingle + 'G7: G4 1 G4 1 F4 1 D4 1|C: C4 4') },
  deck: { minor: false, key: 0, beats: 4, bars: bars(deckA + deckA + 'G7: D4 1.5 E4 .5 F4 1 D4 1|C,G: E4 1.5 F4 .5 G4 1 D4 1|Em,Am: E4 .5 F#4 .5 G4 1 A4 .5 B4 .5 C5 1|D7,G7: B4 1 A4 1 G4 2|C: G4 1.5 F4 .5 E4 1 D4 1|Am: C4 1 D4 1 E4 1 C4 1|F,C: A4 .5 A4 .5 A4 .5 A4 .5 G4 1.5 F4 .5|G7,C: E4 1 D4 1 C4 2') },
  king: { minor: false, key: 0, beats: 4, bars: bars('C: C4 1 C4 1 C4 1 D4 1|C,G: C4 1 C4 1 G3 2|F,G7: A3 1 G3 1 A3 1 B3 1|C: C4 2 C4 2|C: C4 1 C4 1 C4 1 D4 1|C,G: C4 1 C4 1 G3 2|F,G7: A3 1 G3 1 A3 1 B3 1|C: C4 2 C4 2|C,G7: G4 1 F4 1 E4 1 D4 1|C,Am: E4 1 D4 1 C4 2|F,G7: A3 1 G3 1 A3 1 B3 1|C: C4 2 C4 2|Em,F: G3 1 G3 1 A3 1 B3 1|Am,Dm: C4 1 C4 1 D4 2|C,G7: G4 1 F4 1 E4 1 D4 1|C,F: C4 2 F4 2|C: C4 4|G7: R 4') },
  merry: { minor: true, key: 2, beats: 4, bars: bars('A7: R 3 D4 1|' + godA + 'Dm: A4 3 D4 1|' + godA + 'Dm: A4 3 A4 1|Gm: Bb4 1 G4 1 A4 1 Bb4 1|F,C: C5 1 D5 1 A4 1 G4 1|Dm,Bb: F4 1 D4 1 E4 1 F4 1|C7: G4 2 F4 1 G4 1|F: A4 2 Bb4 1 A4 1|Gm,A7: A4 1 G4 1 F4 1 E4 1|Dm: D4 2 F4 .5 E4 .5 D4 1|C7: G4 2 F4 1 G4 1|F,Bb: A4 1 Bb4 1 C5 1 D5 1|Gm,A7: A4 1 G4 1 F4 1 E4 1|Dm: D4 4') },
  tree: { minor: false, key: 0, beats: 3, bars: bars('G7: R 2.5 G4 .5|' + treeA + 'R .5 G4 .5|' + treeA + 'R .5 G5 .5|F: G5 .5 E5 .5 A5 1.5 G5 .5|Dm: G5 .5 F5 .5 F5 1.5 F5 .5|G7: F5 .5 D5 .5 G5 1.5 F5 .5|C: F5 .5 E5 .5 E5 1.5 G4 .5|' + treeA + 'R 1') },
  green: { minor: true, key: 9, beats: 3, bars: bars('E7: R 2 A4 1|' + greenA + 'Am: C5 2 A4 1|F: A4 1.5 G#4 .5 A4 1|E7: B4 2 G#4 1|E7: E4 2 A4 1|' + greenA + 'Am: C5 1.5 B4 .5 A4 1|E7: G#4 1.5 F#4 .5 G#4 1|Am: A4 3|Am: A4 3|' + greenC + 'Am: C5 2 A4 1|F: A4 1.5 G#4 .5 A4 1|E7: B4 2 G#4 1|E7: E4 3|' + greenC + 'Am: C5 1.5 B4 .5 A4 1|E7: G#4 1.5 F#4 .5 G#4 1|Am: A4 3') },
  wish: { minor: false, key: 5, beats: 3, bars: bars('C7: R 2 C4 1|F: F4 1 F4 .5 G4 .5 F4 .5 E4 .5|Bb: D4 1 D4 1 D4 1|G7: G4 1 G4 .5 A4 .5 G4 .5 F4 .5|C7: E4 1 C4 1 C4 1|A7: A4 1 A4 .5 Bb4 .5 A4 .5 G4 .5|Dm: F4 1 D4 1 C4 .5 C4 .5|Gm: D4 1 G4 1 E4 1|F: F4 2 C4 1|F: F4 1 F4 1 F4 1|C7: E4 2 E4 1|G7: F4 1 E4 1 D4 1|C7: C4 2 G4 1|F: A4 1 G4 1 F4 1|F: C5 1 C4 1 C4 .5 C4 .5|Gm: D4 1 G4 1 E4 1|F: F4 3') },
};
// What to play when. [tune, style, beats a minute, moved up or down, first lead, second lead]
export const SETS = {
  lobby: [['jingle', 'swing', 138, 3, 'vibes', 'reed'], ['king', 'bossa', 128, 5, 'pluck', 'vibes'], ['deck', 'swing', 150, -2, 'reed', 'vibes'], ['wish', 'waltz', 156, 0, 'vibes', 'pluck'], ['tree', 'waltz', 138, -4, 'reed', 'vibes']],
  draw: [['merry', 'sneaky', 108, 0, 'pluck', 'reed'], ['king', 'sneaky', 116, 2, 'reed', 'pluck'], ['green', 'waltz', 144, -5, 'vibes', 'reed'], ['deck', 'bossa', 120, 3, 'pluck', 'vibes'], ['merry', 'bossa', 126, -2, 'vibes', 'pluck'], ['wish', 'sneaky', 126, -3, 'pluck', 'reed']],
  end: [['jingle', 'boogie', 168, 5, 'reed', 'vibes'], ['deck', 'boogie', 160, 0, 'vibes', 'reed'], ['wish', 'waltz', 172, 2, 'reed', 'vibes']],
};
const LEVEL = { swing: 0.85, bossa: 0.95, waltz: 0.85, sneaky: 1.1, boogie: 0.9 }; // so every style sounds equally loud

export function band(ctx, out, rnd = Math.random) {
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const room = ctx.createConvolver(); { const n = Math.floor(ctx.sampleRate * 1.1), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } room.buffer = b; }
  const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 6500; warm.Q.value = 0.3; warm.connect(out);
  const wet = ctx.createGain(); wet.gain.value = 0.22; room.connect(wet); wet.connect(warm);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  let desk = null, song = null, timer = 0;

  // One sound: an oscillator with a quick start and a fade. `ring` is a second, higher one that gives a bell its shine.
  const osc = (type, f, at, dur, vol, { attack = 0.006, cut = 0, pan = 0, wob = 0, hold = false } = {}) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.value = f; p.pan.value = pan;
    if (wob) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = 5.2; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(f * wob, at + Math.min(0.4, dur)); l.connect(a); a.connect(o.frequency); l.start(at); l.stop(at + dur + 0.1); }
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); if (hold) { g.gain.setTargetAtTime(vol * 0.7, at + attack, 0.15); g.gain.setTargetAtTime(0, at + dur * 0.85, 0.04); } else g.gain.setTargetAtTime(0, at + attack, dur / 3.2);
    if (cut) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = cut; o.connect(f2); f2.connect(g); } else o.connect(g);
    g.connect(p); p.connect(desk.dry); p.connect(desk.send); o.start(at); o.stop(at + dur * 1.3 + 0.15);
  };
  const hit = (at, dur, vol, type, freq, q = 0.8, pan = 0) => { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); n.buffer = hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; p.pan.value = pan; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0005, at + dur); n.connect(f); f.connect(g); g.connect(p); p.connect(desk.dry); p.connect(desk.send); n.start(at, rnd() * 0.5, dur + 0.02); };
  const inst = {
    vibes: (m, at, d, v = 1) => { osc('sine', hz(m), at, Math.max(0.7, d * 1.5), 0.3 * v, { pan: 0.2 }); osc('sine', hz(m) * 4, at, 0.16, 0.05 * v, { pan: 0.2 }); },
    reed: (m, at, d, v = 1) => osc('square', hz(m), at, Math.max(0.12, d * 0.92), 0.13 * v, { attack: 0.03, cut: Math.min(2200, hz(m) * 3), pan: -0.2, wob: d > 0.5 ? 0.006 : 0, hold: true }),
    pluck: (m, at, d, v = 1) => { osc('triangle', hz(m), at, 0.3, 0.38 * v, { cut: 2600, pan: 0.15 }); osc('sine', hz(m) * 2, at, 0.1, 0.07 * v, { pan: 0.15 }); },
    keys: (m, at, d, v = 1) => { osc('sine', hz(m), at, Math.max(0.25, d), 0.085 * v, { pan: -0.3 }); osc('triangle', hz(m), at, 0.18, 0.045 * v, { cut: 1800, pan: -0.3 }); },
    bass: (m, at, d, v = 1) => { osc('triangle', hz(m), at, d * 1.1, 0.42 * v, { cut: 620, attack: 0.01 }); osc('sine', hz(m), at, d, 0.2 * v, { attack: 0.01 }); },
  };
  const kit = { ride: (at, v = 1) => hit(at, 0.12, 0.05 * v, 'highpass', 5200, 0.5, 0.35), brush: (at, v = 1) => hit(at, 0.17, 0.12 * v, 'bandpass', 2300, 0.5, -0.1), kick: (at, v = 1) => { osc('sine', 62, at, 0.16, 0.4 * v); }, snap: (at, v = 1) => { hit(at, 0.05, 0.42 * v, 'bandpass', 1900, 3, 0.25); }, rim: (at, v = 1) => hit(at, 0.035, 0.3 * v, 'bandpass', 1500, 4, -0.25), shake: (at, v = 1) => hit(at, 0.05, 0.035 * v, 'highpass', 5600, 0.6, 0.4), sleigh: (at, v = 1) => { for (const f of [4100, 5300]) hit(at, 0.09, 0.05 * v, 'bandpass', f, 9, 0.3); } };

  // Brings a note into a comfortable range.
  const near = (pc, low) => low + ((pc - low) % 12 + 12) % 12;
  function solo(s, bar, len) {
    const scale = (s.tune.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => (x + s.tune.key) % 12), out = [];
    if (!s.lick || rnd() < 0.55) s.lick = pick(len === 3 ? [[0, 1, 1.5, 2], [0.5, 1, 2], [0, 0.5, 1, 1.5, 2], [0, 1.5], [1, 1.5, 2, 2.5]] : [[0, 1, 1.5, 2.5], [0.5, 1, 1.5, 3], [0, 0.5, 1, 1.5, 2, 3], [1, 1.5, 2, 2.5, 3], [0, 1.5, 2], [2, 2.5, 3, 3.5], [0, 0.5, 1.5, 2.5, 3]]);
    s.lick.forEach((at, i) => { const c = bar.chords[Math.min(bar.chords.length - 1, Math.floor(at / len * bar.chords.length))], ok = at % 1 ? scale : [...c.tones, c.color]; if (rnd() < 0.3) s.up = -s.up; if (s.now > 81) s.up = -1; if (s.now < 66) s.up = 1; let m = s.now + s.up * pick([1, 2, 2, 3, 4]); while (!ok.includes(((m % 12) + 12) % 12)) m += s.up; s.now = m; out.push([at, m, Math.min(1, (s.lick[i + 1] ?? len) - at)]); });
    return out;
  }
  function playBar(s, at) {
    const { tune, style } = s, len = tune.beats, bar = tune.bars[s.i], beat = 60 / s.bpm, swing = style !== 'bossa', half = len / bar.chords.length, last = s.i === tune.bars.length - 1;
    const T = (b) => { const w = Math.floor(b), f = b - w; return at + (w + (swing && f === 0.5 ? 0.64 : f)) * beat; }, soft = () => 0.85 + rnd() * 0.3, C = (b) => bar.chords[Math.min(bar.chords.length - 1, Math.floor(b / half))], up = s.shift, B = (pc) => near(pc + up, 33);
    // Who has the tune: first lead, then a solo, then the second lead.
    const lead = s.round === 2 ? s.b : s.a, notes = s.round === 1 ? solo(s, bar, len) : bar.notes, voice = s.round === 1 ? s.c : lead;
    for (const [b, m, d] of notes) { let n = m + up + (s.round === 1 ? 0 : s.lift); inst[voice](n, T(b), (style === 'sneaky' ? Math.min(d, 0.5) : d) * beat, soft() * (s.round === 1 ? 0.8 : 1)); if (style === 'boogie' && s.round === 2) inst.keys(n - 12, T(b), d * beat, 1); }
    // Chords, close together in the middle, on a different rhythm from bar to bar.
    const comp = (b, d, v = 1) => { const c = C(b); for (const pc of [c.tones[1], c.color, c.tones[2]]) inst.keys(near(pc + up, 55), T(b), d * beat, v * soft()); };
    const fill = s.i % 4 === 3;
    if (len === 3) { inst.bass(B(C(0).root), T(0), beat * 1.6); if (rnd() < 0.6) inst.bass(B(C(2).tones[2]), T(2), beat * 0.8, 0.8); if (style === 'sneaky') { kit.snap(T(1), 0.8); kit.snap(T(2), 0.6); if (fill) kit.rim(T(2.5)); } else { kit.ride(T(0)); kit.ride(T(1), 0.8); kit.ride(T(1.5), 0.6); kit.ride(T(2), 0.8); kit.brush(T(1), 0.6); if (rnd() < 0.4) kit.brush(T(2.5), 0.5); } pick([() => { comp(1, 0.4); comp(2, 0.4, 0.8); }, () => comp(1.5, 0.8), () => comp(1, 1.2)])(); }
    else if (style === 'swing' || style === 'boogie') {
      if (style === 'boogie') for (let b = 0; b < 4; b++) { const c = C(b), r = B(c.root), w = r + [0, c.third, 7, 9][b]; inst.bass(w, T(b), beat * 0.6); inst.bass(w, T(b + 0.5), beat * 0.35, 0.6); }
      else { const next = tune.bars[(s.i + 1) % tune.bars.length].chords[0].root; for (let b = 0; b < 4; b++) { const c = C(b), r = B(c.root); inst.bass(b === 3 ? B(next) + pick([-1, 1, 2]) : b % half === 0 ? r : r + pick([c.third, 7, 7, 12, 9]), T(b), beat * 0.9, b % 2 ? 0.9 : 1); } }
      for (const b of [0, 1, 1.5, 2, 3, 3.5]) kit.ride(T(b), b % 1 ? 0.6 : 0.9); kit.brush(T(1), style === 'boogie' ? 1.3 : 0.8); kit.brush(T(3), style === 'boogie' ? 1.3 : 0.8); if (style === 'boogie') { kit.kick(T(0)); kit.kick(T(2)); kit.sleigh(T(1)); kit.sleigh(T(3)); } if (fill) for (const b of [2.5, 3, 3.5]) kit.brush(T(b), 0.8);
      pick([[0, 1.5], [1.5, 3], [0.5, 2.5], [1.5], [0, 2.5]]).forEach((b) => comp(b, 0.45));
    } else if (style === 'bossa') {
      const r = B(C(0).root), r2 = B(C(2).root); inst.bass(r, T(0), beat * 1.3); inst.bass(r + 7, T(1.5), beat * 0.45, 0.7); inst.bass(bar.chords.length > 1 ? r2 : r + 7, T(2), beat * 1.3, 0.9); inst.bass(r2, T(3.5), beat * 0.45, 0.7);
      for (let b = 0; b < 4; b += 0.5) kit.shake(T(b), b % 1 ? 0.7 : 1); for (const b of s.i % 2 ? [1, 2] : [0, 1.5, 3]) kit.rim(T(b), 0.6); (s.i % 2 ? [0, 1.5, 2.5] : [0.5, 2, 3]).forEach((b) => comp(b, 0.4));
    } else { // on tiptoe
      const c = C(0), c2 = C(2), r = B(c.root); inst.bass(r, T(0), beat * 0.5); inst.bass(r + pick([7, 12, c.third]), T(1), beat * 0.35, 0.6); inst.bass(B(c2.root), T(2), beat * 0.5); if (fill) { inst.bass(r + 2, T(3), beat * 0.4, 0.7); inst.bass(r + 1, T(3.5), beat * 0.4, 0.7); }
      kit.snap(T(1)); kit.snap(T(3)); if (rnd() < 0.5) kit.rim(T(2.5), 0.5); if (rnd() < 0.7) comp(1.5, 0.2, 0.8); if (rnd() < 0.35) comp(3.5, 0.2, 0.8);
      if (fill && s.round !== 1) [0.5, 1, 1.5].forEach((b, k) => inst.vibes(near(c.tones[k % 3] + up, 79), T(b + 1.5), beat * 0.4, 0.45));
    }
    if (last) kit.sleigh(T(len - 1), 1);
    return len * beat;
  }
  const deal = { lobby: [], draw: [], end: [] }; let before = '';
  // Goes through a whole set in a new order before it plays anything twice.
  function next(mood, at) {
    if (!deal[mood].length) { deal[mood] = [...SETS[mood]].sort(() => rnd() - 0.5); if (deal[mood].at(-1)[0] === before) deal[mood].reverse(); }
    const [name, style, bpm, shift, a, b] = deal[mood].pop(), tune = TUNES[name], mean = tune.bars.flatMap((x) => x.notes).reduce((t, n, _, l) => t + n[1] / l.length, 0) + shift; before = name;
    song = { mood, name, style, bpm, shift, a, b, c: ['vibes', 'pluck', 'reed'].find((x) => x !== a && x !== b), tune, i: 0, round: 0, at, now: 72, up: 1, lift: mean < 63 ? 12 : 0 };
    desk.level.gain.setTargetAtTime(LEVEL[style], at, 0.02);
  }
  const open = () => { const level = ctx.createGain(), dry = ctx.createGain(), send = ctx.createGain(); level.gain.value = 0.6; send.gain.value = 0.5; dry.connect(level); level.connect(warm); send.connect(room); return { level, dry, send }; };
  function close() { clearTimeout(timer); song = null; const d = desk; desk = null; if (!d) return; for (const g of [d.level, d.send]) g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => { d.level.disconnect(); d.send.disconnect(); }, 1200); }
  // Writes the music a little ahead of time, one bar after another.
  function fillTo(end) { while (song && song.at < end) { song.at += playBar(song, song.at); if (++song.i === song.tune.bars.length) { song.i = 0; if (++song.round === 3) next(song.mood, song.at + 0.9); } } }
  const tick = () => { if (!song) return; if (song.at < ctx.currentTime) song.at = ctx.currentTime + 0.1; fillTo(ctx.currentTime + 1.3); timer = setTimeout(tick, 200); };
  return {
    play(mood) { close(); desk = open(); next(mood, ctx.currentTime + 0.25); tick(); },
    stop: close, skip() { if (song) this.play(song.mood); }, now: () => song && `${song.name}, ${song.style}`,
    render(entry, secs) { desk = open(); const [m, i] = entry; deal[m] = [SETS[m][i]]; next(m, 0.05); fillTo(secs); }, // for measuring, all at once
  };
}
