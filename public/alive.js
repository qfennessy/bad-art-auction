// Brings a painting to life for a moment. The frame does the talking, so the drawing itself stays clear and unchanged:
// two eyes pop up on the top edge, and the bottom edge drops open like a jaw. This file has the flat version.
// The 3D version is in puppet.js.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, props = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, x] of Object.entries(props)) e.setAttribute(k, x); e.append(...kids); return e; };

// How each character in lib/cast.js holds its eyes. `lid` is how sleepy (0 to 1), `tilt` lifts the outer ends of the brows
// (cross) or the inner ends (worried, below 0), `lift` raises the brows, and `dart` is how often the eyes move.
export const LOOKS = {
  A: { lid: 0.55, tilt: -0.1, lift: 0.7, dart: 0.5 }, // grand actress
  B: { lid: 0, tilt: 0, lift: 0.9, dart: 1.8 }, // excited squeaker
  C: { lid: 0.8, tilt: -0.42, lift: 0.1, dart: 0.3 }, // gloomy giant
  D: { lid: 0.3, tilt: 0.16, lift: 0.5, dart: 1.1 }, // fast salesman
  E: { lid: 0.42, tilt: 0.62, lift: -0.3, dart: 0.7 }, // mighty warrior
  F: { lid: 0.05, tilt: -0.45, lift: 0.6, dart: 3 }, // nervous whisperer
};

// `hang` is the whole flat picture on the page. Returns a function that puts everything back as it was.
export function wake(hang, who) {
  const m = LOOKS[who] ?? LOOKS.B, frame = hang.querySelector('.frame'), R = 46;
  const eyes = [-1, 1].map((d) => {
    const pupil = el('g', { class: 'pupil' }, el('circle', { r: 22, fill: '#1d1a16' }), el('circle', { cx: -7, cy: -8, r: 7, fill: '#fff' }));
    const lid = el('g', { class: 'lid', style: `--lid:${-88 + m.lid * 46}px` }, el('rect', { x: -56, y: -52, width: 112, height: 96, fill: '#c3902f', stroke: '#5e3f10', 'stroke-width': 6 }));
    const eye = el('g', { transform: `translate(${d * 52} 0)` }, el('circle', { r: R, fill: '#fff' }), el('g', { 'clip-path': 'url(#eyehole)' }, pupil, lid), el('circle', { r: R, fill: 'none', stroke: '#5e3f10', 'stroke-width': 7 }),
      el('path', { d: 'M-40 8Q0 -18 40 8', fill: 'none', stroke: '#5e3f10', 'stroke-width': 15, 'stroke-linecap': 'round', transform: `translate(0 ${-58 - m.lift * 16}) rotate(${-d * m.tilt * 50})` }));
    eye.pupil = pupil; return eye;
  });
  const top = el('svg', { class: 'peepers', viewBox: '-120 -110 240 170', 'aria-hidden': 'true' }, el('clipPath', { id: 'eyehole' }, el('circle', { r: R })), ...eyes);
  const maw = document.createElement('div'); maw.className = 'maw'; maw.append(...['b', 'b', 'i'].map((t) => document.createElement(t)));
  hang.append(top); frame.append(maw);
  const tick = setInterval(() => { if (Math.random() < 0.3 * m.dart) { const a = Math.random() * 6.28; for (const e of eyes) e.pupil.style.transform = `translate(${Math.cos(a) * 16}px,${Math.sin(a) * 12}px)`; } }, 260);
  return () => { clearInterval(tick); top.remove(); maw.remove(); };
}
