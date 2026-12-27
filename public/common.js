export async function api(body) {
  let r;
  try { r = await fetch('/api/game', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(12000) }); }
  catch { throw Object.assign(new Error('No connection. Check the wifi.'), { offline: true }); }
  const j = await r.json().catch(() => ({ error: 'Something went wrong.' }));
  if (!r.ok || j.error) throw Object.assign(new Error(j.error ?? 'Something went wrong.'), { status: r.status });
  return j;
}
export const $ = (s, el = document) => el.querySelector(s);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false).map(String2Node));
  return e;
}
const String2Node = (x) => (x instanceof Node ? x : document.createTextNode(String(x)));
export const money = (n) => '$' + Number(n).toLocaleString('en-US');
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* private browsing */ } },
};

export function strokePath(p, straight) {
  if (straight) return `M${p[0]} ${p[1]}` + p.slice(2).map((n, i) => (i % 2 ? ` ${n}` : `L${n}`)).join('') + 'Z';
  if (p.length === 2) return `M${p[0]} ${p[1]}l.1 0`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p.at(-2)} ${p.at(-1)}`;
}
// Draws the work as SVG. With `ms`, it is redrawn stroke by stroke over that time.
export function picture(strokes, ms = 0, wait = 0) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 750'); svg.setAttribute('class', 'work');
  const under = document.createElementNS(NS, 'g'), over = document.createElementNS(NS, 'g'); svg.append(under, over); // bucket fills go under every line
  const len = (k) => { if (k.f) return 0; let n = 40; for (let i = 2; i < k.p.length; i += 2) n += Math.hypot(k.p[i] - k.p[i - 2], k.p[i + 1] - k.p[i - 1]); return n; };
  const total = strokes.reduce((a, k) => a + len(k), 0) || 1;
  let t = wait;
  for (const k of strokes) {
    const e = document.createElementNS(NS, 'path');
    const look = k.f ? { d: [k.p, ...(k.h ?? [])].map((p) => strokePath(p, k.f === 1)).join(''), fill: k.c, 'fill-rule': 'evenodd' } : { d: strokePath(k.p), stroke: k.c, 'stroke-width': k.w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    for (const [a, v] of Object.entries(look)) e.setAttribute(a, v);
    if (ms && k.f) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: t, fill: 'both' }); t += 60; }
    else if (ms) {
      const dur = (len(k) / total) * ms;
      e.setAttribute('pathLength', 1); e.style.strokeDasharray = '1 2';
      e.animate([{ strokeDashoffset: 1.02, opacity: 0 }, { strokeDashoffset: 1.02, opacity: 1, offset: 0.001 }, { strokeDashoffset: 0, opacity: 1 }], { duration: Math.max(dur, 16), delay: t, fill: 'both' });
      t += dur;
    }
    if (k.f === 1) under.append(e); else over.append(e);
  }
  return svg;
}
export function stayAwake() {
  const ask = () => navigator.wakeLock?.request('screen').catch(() => {});
  ask(); document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
}
