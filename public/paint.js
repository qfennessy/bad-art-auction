// Turns finger drawings into thick oil paint for the 3D gallery. The shapes and colors stay exactly as they were drawn.
// Two pictures are made: the colors, and a second one that says how thick (red) and how dull (green) the paint is.
import { strokePath } from './common.js';

const box = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mix = (hex, to, a) => { const n = parseInt(hex.slice(1), 16), f = (s) => Math.round(((n >> s) & 255) * (1 - a) + to * a); return `rgb(${f(16)},${f(8)},${f(0)})`; };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// The same smooth curve the phones draw, as a list of points.
function flatten(p) {
  if (p.length === 2) return [[p[0], p[1]], [p[0] + 0.1, p[1]]];
  const out = [[p[0], p[1]]]; let x = p[0], y = p[1];
  for (let i = 2; i < p.length - 2; i += 2) {
    const ex = (p[i] + p[i + 2]) / 2, ey = (p[i + 1] + p[i + 3]) / 2, n = Math.max(2, Math.min(12, Math.ceil(Math.hypot(ex - x, ey - y) / 7)));
    for (let j = 1; j <= n; j++) { const t = j / n, u = 1 - t; out.push([u * u * x + 2 * u * t * p[i] + t * t * ex, u * u * y + 2 * u * t * p[i + 1] + t * t * ey]); }
    x = ex; y = ey;
  }
  out.push([p.at(-2), p.at(-1)]); return out;
}

let ground; // bare canvas, with its weave
function weave(w, h) {
  if (ground?.w === w) return ground;
  const c = box(w, h), b = box(w, h), g = c.getContext('2d'), k = b.getContext('2d');
  g.fillStyle = '#f8f3e6'; g.fillRect(0, 0, w, h); k.fillStyle = 'rgb(48,225,0)'; k.fillRect(0, 0, w, h);
  const s = w / 1000; k.globalAlpha = 0.35; g.globalAlpha = 0.05; g.fillStyle = '#8a7448';
  for (let y = 0; y < h; y += 4 * s) for (let x = (Math.round(y / (4 * s)) % 2) * 4 * s; x < w; x += 8 * s) { k.fillStyle = 'rgb(78,225,0)'; k.fillRect(x, y, 4 * s, 3 * s); g.fillRect(x, y, 4 * s, 3 * s); }
  return (ground = { w, c, b });
}

export class Oil {
  constructor(strokes, w = 1280) {
    this.w = w; this.h = w * 0.75; this.color = box(w, this.h); this.relief = box(w, this.h);
    this.layers = { under: [box(w, this.h), box(w, this.h)], over: [box(w, this.h), box(w, this.h)] };
    this.g = Object.fromEntries(Object.entries(this.layers).map(([k, a]) => [k, a.map((c) => { const g = c.getContext('2d'); g.scale(w / 1000, w / 1000); g.lineJoin = 'round'; g.lineCap = 'round'; return g; })]));
    this.items = strokes.map((k) => {
      if (k.f) return { k, len: 260, done: 0 };
      const hairs = Math.max(3, Math.min(9, Math.round(k.w / 4))), pts = flatten(k.p), at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { k, pts, at, len: at.at(-1) + 40, done: 0, hairs: Array.from({ length: hairs }, (_, i) => ({ off: ((i + 0.5) / hairs - 0.5) * 0.86 * k.w, light: rnd(), hi: rnd() })) };
    });
    this.total = this.items.reduce((a, x) => a + x.len, 0) || 1; this.compose();
  }
  // Paints up to this share of the whole work, from 0 to 1.
  to(share) {
    let left = share * this.total;
    for (const it of this.items) { const want = Math.max(0, Math.min(1, left / it.len)); left -= it.len; if (want > it.done) { it.k.f ? this.fill(it, want) : this.stroke(it, want); it.done = want; } if (left <= 0) break; }
    this.compose();
  }
  fill(it, want) {
    if (want < 1 && it.k.f === 1) return; // a bucket fill splashes in all at once
    if (it.filled) return; it.filled = true; const { k } = it, [g, b] = this.g[k.f === 1 ? 'under' : 'over'], d = new Path2D([k.p, ...(k.h ?? [])].map((p) => strokePath(p, k.f === 1)).join(''));
    g.fillStyle = k.c; g.fill(d, 'evenodd'); b.fillStyle = 'rgb(105,110,0)'; b.fill(d, 'evenodd');
    // Broad brush marks inside the shape.
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < k.p.length; i += 2) { x0 = Math.min(x0, k.p[i]); x1 = Math.max(x1, k.p[i]); y0 = Math.min(y0, k.p[i + 1]); y1 = Math.max(y1, k.p[i + 1]); }
    g.save(); b.save(); g.clip(d, 'evenodd'); b.clip(d, 'evenodd');
    const n = Math.min(700, ((x1 - x0) * (y1 - y0)) / 420), size = Math.min(70, 14 + (x1 - x0) * 0.12);
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), a = 0.5 + 0.6 * Math.sin(x / 90 + y / 130), dx = Math.cos(a) * size, dy = Math.sin(a) * size, v = 75 + rnd() * 75;
      g.globalAlpha = 0.13; g.strokeStyle = mix(k.c, rnd() < 0.5 ? 255 : 0, 0.35); g.lineWidth = 3 + rnd() * 5; b.globalAlpha = 0.6; b.strokeStyle = `rgb(${v},105,0)`; b.lineWidth = g.lineWidth;
      for (const q of [g, b]) { q.beginPath(); q.moveTo(x - dx / 2, y - dy / 2); q.quadraticCurveTo(x + dy * 0.1, y - dx * 0.1, x + dx / 2, y + dy / 2); q.stroke(); }
    }
    g.restore(); b.restore();
  }
  stroke(it, want) {
    const { k, pts, at } = it, end = at.at(-1), a = Math.min(1, it.done * it.len / (end || 1)) * end, z = Math.min(1, want * it.len / (end || 1)) * end, [g, b] = this.g.over, seg = [];
    const point = (d) => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; const t = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
    seg.push(point(Math.max(0, a - 2))); for (let i = 0; i < at.length; i++) if (at[i] > a && at[i] < z) seg.push(pts[i]); seg.push(point(z));
    const line = (q, off = 0) => { q.beginPath(); seg.forEach((p, i) => { const o = seg[Math.max(0, i - 1)], n = seg[Math.min(seg.length - 1, i + 1)], dx = n[0] - o[0], dy = n[1] - o[1], l = Math.hypot(dx, dy) || 1, x = p[0] - dy / l * off, y = p[1] + dx / l * off; i ? q.lineTo(x, y) : q.moveTo(x, y); }); q.stroke(); };
    g.lineCap = b.lineCap = 'round'; g.globalAlpha = b.globalAlpha = 1; g.strokeStyle = k.c; g.lineWidth = k.w; line(g);
    for (const [w, h] of [[1, 95], [0.84, 135], [0.62, 160]]) { b.strokeStyle = `rgb(${h},85,0)`; b.lineWidth = k.w * w; line(b); }
    g.lineCap = b.lineCap = 'butt'; // the marks left by each hair of the brush
    for (const f of it.hairs) { g.globalAlpha = 0.3; g.strokeStyle = mix(k.c, f.light < 0.5 ? 255 : 0, 0.32); g.lineWidth = b.lineWidth = Math.max(1.2, k.w * 0.07); line(g, f.off); b.globalAlpha = 0.75; b.strokeStyle = f.hi < 0.5 ? 'rgb(210,70,0)' : 'rgb(105,110,0)'; line(b, f.off); }
    g.globalAlpha = b.globalAlpha = 1;
  }
  compose() {
    const base = weave(this.w, this.h), u = this.layers.under, o = this.layers.over;
    [[this.color, base.c, u[0], o[0]], [this.relief, base.b, u[1], o[1]]].forEach(([c, ...from]) => { const g = c.getContext('2d'); for (const x of from) g.drawImage(x, 0, 0); });
  }
}
