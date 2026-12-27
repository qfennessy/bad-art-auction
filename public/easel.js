// The drawing screen: pen, paint bucket, stickers and zoom. The sheet is 1000 by 750, the same as on the TV.
import { $, h, store, picture } from './common.js';
import { fillAt, STICKERS, bake, strokesOf } from './pen.js';
import { neaten } from './neat.js';
import { guide } from './guides.js';
import { buzz } from './buzz.js';
export const PAPER = '#f8f3e6';
const COLORS = [['Black', '#23201a'], ['Red', '#c62b35'], ['Orange', '#e67e22'], ['Yellow', '#f2c21a'], ['Green', '#2e8b57'], ['Blue', '#2f6fc4'], ['Purple', '#7d4bb0'], ['Brown', '#8a5a35'], ['Skin', '#f6c8a4'], ['White', '#ffffff']];
const SIZES = [[4, 6], [9, 11], [26, 20]];

export function easel({ title, id, save, finish, label, timed, left, put, tell, outline, parts = [] }) {
  let items = store.get('art:' + id) ?? [], past = [], cur = null, sel = -1, color = COLORS[0][1], width = 9, mode = 'draw', neat = store.get('neat') ?? true;
  const lines = outline ? guide(outline) : []; let traced = lines.length > 0 && !!store.get('trace:' + id);
  let dirty = items.length > 0, closed = false, hurried = false, view = { z: 1, x: 0, y: 0 };
  const c = h('canvas', { 'aria-label': 'Drawing area' }), g = c.getContext('2d'); c.width = 1000; c.height = 750;

  const trace = (p, straight) => {
    g.moveTo(p[0], p[1]); if (p.length === 2) g.lineTo(p[0] + 0.1, p[1]);
    if (straight) { for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); return; }
    for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    if (p.length > 2) g.lineTo(p.at(-2), p.at(-1));
  };
  const ink = (k) => { g.beginPath(); trace(k.p, k.f === 1); if (k.f) { k.h?.forEach((p) => trace(p, true)); g.fillStyle = k.c; g.fill('evenodd'); } else { g.strokeStyle = k.c; g.lineWidth = k.w; g.lineCap = g.lineJoin = 'round'; g.stroke(); } };
  const half = (it) => Math.max(118 * it.k, 80 / view.z);
  // The three round handles on a chosen sticker: remove, mirror, and resize or turn.
  const handles = (it) => { const r = half(it), edge = 34 / view.z; return [['x', -1, -1], ['m', 1, -1], ['r', 1, 1]].map(([n, a, b]) => { const x = a * r, y = b * r; return [n, Math.max(edge, Math.min(1000 - edge, it.x + x * Math.cos(it.r) - y * Math.sin(it.r))), Math.max(edge, Math.min(750 - edge, it.y + x * Math.sin(it.r) + y * Math.cos(it.r)))]; }); };
  function paint() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, 1000, 750); g.setTransform(view.z, 0, 0, view.z, view.x, view.y);
    const all = strokesOf(items); all.filter((k) => k.f === 1).forEach(ink);
    // The outline is only ever painted on this phone. It is never part of the drawing that is sent.
    if (traced) { g.globalAlpha = 0.42; lines.forEach((p) => ink({ c: '#2f6fc4', w: 7, p })); g.globalAlpha = 1; }
    all.filter((k) => k.f !== 1).forEach(ink); if (cur) ink(cur);
    const it = items[sel]; if (it) {
      const r = half(it), u = 1 / view.z; g.save(); g.translate(it.x, it.y); g.rotate(it.r); g.setLineDash([14 * u, 10 * u]); g.strokeStyle = '#2a78d6'; g.lineWidth = 4 * u; g.strokeRect(-r, -r, 2 * r, 2 * r); g.restore();
      for (const [n, x, y] of handles(it)) {
        g.beginPath(); g.arc(x, y, 32 * u, 0, 7); g.fillStyle = { x: '#c62b35', m: '#2a78d6', r: '#f0bd50' }[n]; g.fill(); g.lineWidth = 5 * u; g.strokeStyle = '#fff'; g.stroke();
        g.fillStyle = n === 'r' ? '#23201a' : '#fff'; g.font = `800 ${38 * u}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ x: '\u2715', m: '\u2194', r: '\u21BB' }[n], x, y + 2 * u);
      }
    }
    out.hidden = view.z === 1; ask.hidden = !lines.length || traced || items.length > 0 || !!cur;
  }
  // The finger's own line fades away for a moment, so it is clear what was tidied.
  let ghost = null; const fade = (k) => { const t0 = performance.now(), me = (ghost = {}); (function f() { if (ghost !== me || cur || grab) return; const a = 0.5 * (1 - (performance.now() - t0) / 260); paint(); if (a <= 0) return; g.globalAlpha = a; ink(k); g.globalAlpha = 1; requestAnimationFrame(f); })(); };
  const keep = () => { past.push(items); if (past.length > 60) past.shift(); };
  const changed = () => { dirty = true; store.set('art:' + id, items); paint(); };
  const change = (next) => { keep(); items = next; changed(); };
  const swap = (it) => { items = items.map((o, i) => (i === sel ? it : o)); };

  // Fingers. One draws, taps or drags. Two zoom the sheet, or resize and turn the chosen sticker.
  const fingers = new Map(); let grab = null, tap = null;
  const sheet = (e) => { const r = c.getBoundingClientRect(), b = 5; return [(e.clientX - r.left - b) / (r.width - 2 * b) * 1000, (e.clientY - r.top - b) / (r.height - 2 * b) * 750]; };
  const world = ([x, y]) => [Math.max(0, Math.min(1000, (x - view.x) / view.z)), Math.max(0, Math.min(750, (y - view.y) / view.z))];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const inside = (it, [x, y]) => near([it.x, it.y], [x, y]) < half(it) * 1.05;
  const look = (z, x, y) => { z = Math.max(1, Math.min(5, z)); view = { z, x: Math.min(0, Math.max(1000 - 1000 * z, x)), y: Math.min(0, Math.max(750 - 750 * z, y)) }; if (z < 1.04) view = { z: 1, x: 0, y: 0 }; };
  const pair = () => { const [a, b] = [...fingers.values()]; return { d: Math.max(1, near(a, b)), t: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  const straighten = (r) => { const q = Math.round(r / (Math.PI / 2)) * (Math.PI / 2); return Math.abs(r - q) < 0.09 ? q : r; };
  c.addEventListener('pointerdown', (e) => {
    if (closed || fingers.size > 1) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch { /* not needed */ }
    fingers.set(e.pointerId, sheet(e)); const p = world(sheet(e)), it = items[sel];
    if (fingers.size === 2) { cur = tap = null; const s = pair(); grab = it ? { how: 'pinch', s, it } : { how: 'zoom', s, view }; paint(); return; }
    if (it) {
      const hit = handles(it).map(([n, x, y]) => [n, near([x, y], p)]).filter((q) => q[1] < 56 / view.z).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (hit === 'x') { const i = sel; sel = -1; change(items.filter((_, j) => j !== i)); tray(); return; }
      if (hit === 'm') { keep(); swap({ ...it, m: !it.m }); changed(); return; }
      if (hit === 'r') { keep(); grab = { how: 'turn', it, d: Math.max(20 / view.z, near([it.x, it.y], p)), a: Math.atan2(p[1] - it.y, p[0] - it.x) }; return; }
      if (inside(it, p)) { keep(); grab = { how: 'move', it, p }; return; }
      sel = -1; tray(); paint();
    }
    if (mode === 'sticker') { const i = items.findLastIndex((o) => o.s !== undefined && inside(o, p)); if (i >= 0) { sel = i; keep(); grab = { how: 'move', it: items[i], p }; tray(); paint(); } return; }
    if (mode === 'fill') { tap = p; return; }
    cur = { c: color, w: Math.max(3, Math.round(width / Math.sqrt(view.z))), p }; paint();
  });
  c.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, sheet(e));
    if (grab) {
      const p = world(sheet(e)), { how, it } = grab;
      if (how === 'move') swap({ ...it, x: it.x + p[0] - grab.p[0], y: it.y + p[1] - grab.p[1] });
      if (how === 'turn') swap({ ...it, k: Math.max(0.25, Math.min(4, it.k * near([it.x, it.y], p) / grab.d)), r: straighten(it.r + Math.atan2(p[1] - it.y, p[0] - it.x) - grab.a) });
      if (fingers.size === 2) {
        const n = pair(), s = grab.s;
        if (how === 'pinch') swap({ ...it, k: Math.max(0.25, Math.min(4, it.k * n.d / s.d)), r: straighten(it.r + n.t - s.t), x: it.x + (n.x - s.x) / view.z, y: it.y + (n.y - s.y) / view.z });
        if (how === 'zoom') { const z = Math.max(1, Math.min(5, grab.view.z * n.d / s.d)), f = z / grab.view.z; look(z, n.x - (s.x - grab.view.x) * f, n.y - (s.y - grab.view.y) * f); }
      }
      paint(); return;
    }
    if (!cur) return;
    const evs = e.getCoalescedEvents?.() ?? []; for (const x of evs.length ? evs : [e]) { const q = world(sheet(x)), p = cur.p; if (near(q, p.slice(-2)) >= 5 / view.z) p.push(...q); } paint();
  });
  const up = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (grab) { if (fingers.size === 0 || grab.how === 'move' || grab.how === 'turn') { if (grab.how !== 'zoom') changed(); grab = null; } else if (fingers.size === 1) { const z = grab.how === 'zoom'; grab = null; if (!z) changed(); } return; }
    if (tap && e.type === 'pointerup') { const p = tap; tap = null; pour(p); return; }
    if (cur) {
      // Tidy at the size it was drawn, so small details drawn while zoomed in are treated the same way.
      const z = view.z, big = (p) => p.map((n) => n * z), fit = (r) => ({ ...line, p: r.p.map((n) => Math.round(n / z)), ...(r.kind && { n: r.kind }) }), line = cur; cur = null;
      const s = neaten(big(line.p), neat, neat ? strokesOf(items).map((k) => ({ ...k, p: big(k.p) })) : []);
      if (!s.kind) { change([...items, fit(s)]); return; }
      // Two steps, so the first Undo brings back the line as it was drawn, in case the guess was wrong.
      const drawn = fit(neaten(big(line.p), false)); change([...items, drawn]); change([...items.slice(0, -1), fit(s)]); buzz('tap'); fade(drawn);
      if (!store.get('neatly')) { store.set('neatly', 1); tell('Made it neat. Undo brings your own line back.', 3500); }
    }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  function pour([x, y]) {
    const probe = c.ownerDocument.createElement('canvas').getContext('2d'), over = (k) => { const q = new Path2D(); k.p.forEach((n, i, a) => { if (i % 2 === 0) q.lineTo(n, a[i + 1]); }); return probe.isPointInPath(q, x, y); };
    const i = items.findLastIndex((it) => it.s !== undefined && bake(it).some((k) => k.f === 2 && over(k)));
    if (i >= 0) { change(items.map((it, j) => (j === i ? { ...it, c: color } : it))); buzz('tap'); return; }
    const f = fillAt(strokesOf(items), x, y, color); if (!f) return tell('Tap in the middle of a shape to fill it.');
    change([...items, f]); buzz('tap');
  }

  // Buttons under the sheet.
  const inks = h('div', { class: 'inks' }, COLORS.map(([n, x]) => h('button', { 'aria-label': n, style: `background:${x}`, onclick: () => { color = x; if (items[sel]) { keep(); swap({ ...items[sel], c: x }); changed(); } sync(); } })));
  const sizes = SIZES.map(([w, px]) => h('button', { class: 'quiet', 'aria-label': `Brush size ${px}`, onclick: () => { width = w; sync(); } }, h('span', { class: 'dot', style: `width:${px}px;height:${px}px` })));
  const tidyUp = h('button', { class: 'quiet wide', onclick: () => { neat = !neat; store.set('neat', neat); sync(); tell(neat ? 'Rough shapes and lines will be made neat.' : 'Your lines will stay as you draw them.'); } }, lines.length ? 'Neat' : 'Neat shapes');
  const modes = [['draw', 'Draw'], ['fill', 'Fill'], ['sticker', 'Stickers']].map(([m, t]) => h('button', { class: 'quiet', onclick: () => { mode = m; sel = -1; tray(); sync(); paint(); } }, t));
  const undo = h('button', { class: 'quiet', onclick: () => { if (past.length) { items = past.pop(); sel = -1; tray(); changed(); } } }, 'Undo');
  const show = (on) => { traced = on; store.set('trace:' + id, on); if (on) { mode = 'draw'; sel = -1; tray(); } sync(); paint(); };
  const ask = h('button', { class: 'showme', type: 'button', hidden: true, onclick: () => { show(true); tell('Trace the blue lines.', 3500); } }, 'Show me how');
  const lead = lines.length ? h('button', { class: 'quiet wide', onclick: () => show(!traced) }, 'Outline') : null;
  const clear = h('button', { class: 'quiet', onclick: () => { if (items.length) { sel = -1; tray(); change([]); } } }, 'Clear');
  // Stickers that suit the idea come first, then the everyday ones, then all the rest.
  const suits = parts.map((n) => STICKERS.findIndex((q) => q[0] === n)).filter((s) => s >= 0), order = [...suits, ...STICKERS.map((_, s) => s).filter((s) => !suits.includes(s))];
  const strip = h('div', { class: 'strip' }, order.map((s) => { const name = STICKERS[s][0], pic = picture(bake({ s, x: 0, y: 0, k: 1, r: 0 })); pic.setAttribute('viewBox', '-150 -130 300 260'); return h('button', { type: 'button', class: parts.includes(name) ? 'fits' : '', 'data-notick': 1, onclick: () => { change([...items, { s, x: Math.round((500 - view.x) / view.z), y: Math.round((375 - view.y) / view.z), k: 1.3 / view.z, r: 0 }]); sel = items.length - 1; tray(); paint(); buzz('tap'); } }, pic, h('small', {}, name)); }));
  const tools = h('div', { class: 'tray' }), out = h('button', { class: 'zoomout', type: 'button', hidden: true, onclick: () => { look(1, 0, 0); paint(); } }, 'Zoom out');
  let trayed = ''; // The row under the sheet changes with the tool in use, but always has the same height.
  function tray() {
    const now = mode === 'sticker' ? (sel >= 0 ? 'edit' : 'strip') : mode; if (now === trayed) return; trayed = now;
    tools.replaceChildren(...({ draw: () => [h('div', { class: lead ? 'tools six' : 'tools' }, sizes, tidyUp, lead, clear)], fill: () => [h('p', { class: 'hint' }, 'Pick a color, then tap inside a shape. Small gaps are fine.')], strip: () => [strip],
      edit: () => [h('p', { class: 'hint' }, 'Drag it. Pull the yellow dot to resize or turn. Tap a color to change it.'), h('button', { class: 'ok', type: 'button', onclick: () => { sel = -1; tray(); paint(); } }, 'OK')] })[now]());
  }
  const sync = () => {
    [...inks.children].forEach((b, i) => b.setAttribute('aria-pressed', COLORS[i][1] === color)); sizes.forEach((b, i) => b.setAttribute('aria-pressed', SIZES[i][0] === width));
    modes.forEach((b, i) => b.setAttribute('aria-pressed', ['draw', 'fill', 'sticker'][i] === mode)); tidyUp.setAttribute('aria-pressed', neat); lead?.setAttribute('aria-pressed', traced);
  };
  const all = () => strokesOf(cur ? [...items, cur] : items);
  const done = h('button', { onclick: async () => { done.disabled = true; if (await finish(all())) { closed = true; store.del('art:' + id); store.del('trace:' + id); } else done.disabled = false; } }, label);
  put(h('div', { class: 'top phrase' }, h('h2', {}, timed && h('small', {}, 'Draw this. Keep it secret.'), title), timed && h('b', { id: 'secs' })), h('div', { class: 'sheet' }, c, out, ask), tools, inks,
    h('div', { class: 'modes' }, modes, undo), done);
  $('#app').className = 'easel'; tray(); sync(); paint();
  if (!store.get('pinched')) { store.set('pinched', 1); tell('Tip: pinch with two fingers to zoom in.', 3500); }
  if (save) {
    // Save a draft every few seconds, and again as the clock runs out, so a locked phone never loses its art.
    let last = Date.now();
    const t = setInterval(async () => {
      if (closed || !c.isConnected) return clearInterval(t);
      if (timed && !hurried && left() < 10500) { hurried = true; buzz('hurry'); $('#secs')?.classList.add('hot'); }
      if (timed && left() < 250) { closed = true; clearInterval(t); done.disabled = true; done.textContent = 'Handing it in...'; const k = all(); for (let i = 0; i < 4; i++) if (await finish(k, true)) break; store.del('art:' + id); store.del('trace:' + id); return; }
      if (dirty && Date.now() - last > 4000) { dirty = false; last = Date.now(); save(all()).catch(() => { dirty = true; }); }
    }, 200);
  }
}
