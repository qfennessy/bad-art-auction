// Neat shapes. Works out what a rough finger line was meant to be, and draws that instead: circles, ovals, boxes,
// triangles, stars, straight and zigzag lines, arcs, and anything whose left side is meant to match its right side.
// It also joins loose ends to nearby lines, and matches new shapes to their neighbors, such as the second wheel of a car.
// Points are flat lists [x, y, x, y, ...] on a 1000 by 750 sheet. No page code here, so it can be tested alone.
export const pts = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
export const flat = (a) => a.flatMap(([x, y]) => [Math.round(x), Math.round(y)]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), avg = (a) => a.reduce((m, x) => m + x, 0) / a.length, mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const length = (a) => a.reduce((n, q, i) => (i ? n + dist(a[i - 1], q) : 0), 0);
const offLine = (q, a, b) => { const L = dist(a, b); return L < 1 ? dist(q, a) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; };
const box = (a) => { const x = a.map((q) => q[0]), y = a.map((q) => q[1]), l = Math.min(...x), t = Math.min(...y), r = Math.max(...x), b = Math.max(...y); return { l, t, r, b, w: r - l, h: b - t, x: (l + r) / 2, y: (t + b) / 2, big: Math.hypot(r - l, b - t) }; };
export function thin(a, slack) { // drop points that do not change the shape
  if (a.length < 3) return a;
  let far = 0, at = 0; for (let i = 1; i < a.length - 1; i++) { const d = offLine(a[i], a[0], a.at(-1)); if (d > far) { far = d; at = i; } }
  return far <= slack ? [a[0], a.at(-1)] : [...thin(a.slice(0, at + 1), slack).slice(0, -1), ...thin(a.slice(at), slack)];
}
export function even(a, n) { // the same path with n evenly spaced points
  const step = length(a) / (n - 1), o = [a[0]]; let left = step, from = a[0];
  for (let i = 1; i < a.length;) { const d = dist(from, a[i]); if (d >= left && step > 0) { from = mid(from, a[i], left / d); o.push(from); left = step; if (o.length >= n) break; } else { left -= d; from = a[i++]; } }
  while (o.length < n) o.push(a.at(-1)); return o;
}
const soften = (o, times) => { for (let k = 0; k < times; k++) o = o.map((q, i) => (i && i < o.length - 1 ? [(o[i - 1][0] + 2 * q[0] + o[i + 1][0]) / 4, (o[i - 1][1] + 2 * q[1] + o[i + 1][1]) / 4] : q)); return o; };
const calm = (a) => thin(soften(even(a, clamp(Math.round(length(a) / 9), 8, 240)), 4), 1.2); // smooth out the wobble, keeping both ends
const sharp = (a) => flat(a.flatMap((q) => [q, q])); // doubled points stay sharp when drawn as curves

// ---- Closing the loop. A rough circle often runs past its own start, or stops short of it. ----
function loopOf(a) {
  const L = length(a), n = clamp(Math.round(L / 7), 24, 160), e = even(a, n), reach = Math.floor(n * 0.28); let best = null;
  for (let i = 0; i < reach; i++) for (let j = n - 1; j >= n - reach; j--) { const cut = i + n - 1 - j; if (cut > reach) break; const d = dist(e[i], e[j]) + cut * (L / n) * 0.12; if (!best || d < best.d) best = { d, i, j }; }
  const ring = e.slice(best.i, best.j + 1), gap = dist(ring[0], ring.at(-1));
  return gap < Math.min(box(ring).big * 0.24, 130) && length(ring) > gap * 5 ? ring : null;
}

// ---- Best straight sides for a path: the split into n pieces whose points lie closest to straight lines. ----
function sides(a, most, closed) {
  const N = a.length, all = closed ? [...a, ...a] : a, S = [[0, 0, 0, 0, 0]]; for (const [x, y] of all) { const p = S.at(-1); S.push([p[0] + x, p[1] + y, p[2] + x * x, p[3] + y * y, p[4] + x * y]); }
  const line = (i, j) => { const n = j - i + 1, [x, y, xx, yy, xy] = S[j + 1].map((v, k) => v - S[i][k]), mx = x / n, my = y / n, A = xx - n * mx * mx, B = yy - n * my * my, C = xy - n * mx * my; return { c: [mx, my], t: 0.5 * Math.atan2(2 * C, A - B), e: Math.max(0, (A + B) / 2 - Math.hypot((A - B) / 2, C)) }; };
  const cost = Array.from({ length: all.length }, () => []), price = (i, j) => (cost[i][j] ??= line(i, j).e), out = [], least = closed ? 3 : 2;
  const solve = (from) => { // cheapest way to get from one corner around to the end
    const end = closed ? from + N : N - 1; let row = Array(end + 1).fill(Infinity); row[from] = 0; const back = [];
    for (let n = 1; n <= most; n++) {
      const next = Array(end + 1).fill(Infinity), b = []; for (let j = from + least; j <= end; j++) for (let i = n === 1 ? from : from + least * (n - 1); i <= j - least; i++) { if (row[i] === Infinity) { if (n === 1) break; continue; } const c = row[i] + price(i, j); if (c < next[j]) { next[j] = c; b[j] = i; } }
      back.push(b); row = next; if (row[end] < (out[n]?.e ?? Infinity)) { const cuts = [end]; for (let k = n - 1; k >= 0; k--) cuts.unshift(back[k][cuts[0]]); out[n] = { e: row[end], cuts }; }
    }
  };
  if (closed) for (let s = 0; s < N; s++) solve(s); else solve(0);
  const size = box(a).big;
  return out.map((o) => {
    if (!o) return null; const fit = o.cuts.slice(1).map((j, k) => line(o.cuts[k], j)), n = fit.length, at = (i) => all[i], P = [];
    const meet = (p, q, near) => { const d = Math.sin(q.t - p.t); if (Math.abs(d) < 0.2) return near; const k = ((q.c[0] - p.c[0]) * Math.sin(q.t) - (q.c[1] - p.c[1]) * Math.cos(q.t)) / d; return [p.c[0] + k * Math.cos(p.t), p.c[1] + k * Math.sin(p.t)]; };
    const onto = (f, q) => { const k = (q[0] - f.c[0]) * Math.cos(f.t) + (q[1] - f.c[1]) * Math.sin(f.t); return [f.c[0] + k * Math.cos(f.t), f.c[1] + k * Math.sin(f.t)]; };
    if (closed) for (let k = 0; k < n; k++) P.push(meet(fit[(k + n - 1) % n], fit[k], at(o.cuts[k])));
    else { P.push(onto(fit[0], a[0])); for (let k = 1; k < n; k++) P.push(meet(fit[k - 1], fit[k], at(o.cuts[k]))); P.push(onto(fit.at(-1), a.at(-1))); }
    // A real corner lies on the drawn line. On a curve, the corner sticks out into the empty space beside it.
    const m = P.length, side = P.map((q, k) => dist(q, P[(k + 1) % m])).slice(0, closed ? m : m - 1); let blunt = 0;
    P.forEach((q, k) => { if (!closed && (!k || k === m - 1)) return; blunt = Math.max(blunt, Math.min(...a.map((z) => dist(z, q))) / Math.min(side[k], side[(k + m - 1) % m])); });
    // How much the sides bulge to one side. Curves do, and wobbly straight lines do not.
    const bow = Math.sqrt(avg(o.cuts.slice(1).map((j, k) => { const i = o.cuts[k], cut = Math.floor((j - i) * 0.13), a0 = at(i + cut), a1 = at(j - cut), w = dist(a0, a1) || 1; let m = 0, c = 0; for (let z = i + cut + 1; z < j - cut; z++) { const q = at(z); m += ((a1[0] - a0[0]) * (q[1] - a0[1]) - (a1[1] - a0[1]) * (q[0] - a0[0])) / w; c++; } return c ? (m / c / w) ** 2 : 0; })));
    return { n, P, bow, off: Math.sqrt(o.e / N) / size, blunt, short: Math.min(...side) / size };
  });
}

// ---- Best oval for a loop. ----
function oval(a) {
  const c = [avg(a.map((q) => q[0])), avg(a.map((q) => q[1]))], s = box(a).big / 2, M = Array.from({ length: 5 }, () => Array(6).fill(0));
  for (const q of a) { const x = (q[0] - c[0]) / s, y = (q[1] - c[1]) / s, v = [x * x, x * y, y * y, x, y, 1]; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) M[i][j] += v[i] * v[j]; }
  for (let i = 0; i < 5; i++) { let p = i; for (let k = i + 1; k < 5; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-9) return null; for (let k = 0; k < 5; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j < 6; j++) M[k][j] -= f * M[i][j]; } }
  const [A, B, C, D, E] = M.map((r, i) => r[5] / r[i]), den = 4 * A * C - B * B; if (den <= 1e-9) return null;
  const x = (B * E - 2 * C * D) / den, y = (B * D - 2 * A * E) / den, F = 1 + A * x * x + B * x * y + C * y * y, t = 0.5 * Math.atan2(B, A - C), k = Math.hypot(A - C, B), u = (A + C + k) / 2, v = (A + C - k) / 2; if (F / u <= 0 || F / v <= 0) return null;
  const o = { c: [c[0] + x * s, c[1] + y * s], rx: Math.sqrt(F / u) * s, ry: Math.sqrt(F / v) * s, t };
  o.off = Math.sqrt(avg(a.map((q) => { const dx = q[0] - o.c[0], dy = q[1] - o.c[1], X = dx * Math.cos(t) + dy * Math.sin(t), Y = dy * Math.cos(t) - dx * Math.sin(t), r = Math.hypot(X / o.rx, Y / o.ry) || 1; return (Math.hypot(X, Y) * (1 - 1 / r)) ** 2; }))) / (2 * s); return o;
}
const drawOval = ({ c, rx, ry, t }) => Array.from({ length: 41 }, (_, i) => { const x = rx * Math.cos(i * Math.PI / 20), y = ry * Math.sin(i * Math.PI / 20); return [c[0] + x * Math.cos(t) - y * Math.sin(t), c[1] + x * Math.sin(t) + y * Math.cos(t)]; });

// ---- Making corners regular. ----
const BOW = 0.036, QUARTER = Math.PI / 2, lean = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), tilted = (t) => t - Math.round(t / QUARTER) * QUARTER; // how far a side is from level or upright
function level(P, closed, most = 0.17) { // sides that are nearly level or upright become exactly that
  P = P.map((q) => [...q]); const m = P.length;
  for (let k = 0; k < (closed ? m : m - 1); k++) { const a = P[k], b = P[(k + 1) % m], t = lean(a, b); if (Math.abs(tilted(t)) > most) continue; const i = Math.abs(Math.cos(t)) > 0.7 ? 1 : 0, v = (a[i] + b[i]) / 2; for (const q of P) if (q !== a && q !== b && Math.abs(q[i] - a[i]) < 0.01) q[i] = v; a[i] = b[i] = v; }
  return P;
}
function mirror(P, closed, most) { // the left side is made to match the right side, if they nearly do already
  const m = P.length, b = box(P); let best = null;
  for (let s = 0; s < (closed ? m : 1); s++) { const pair = P.map((_, k) => P[closed ? (s - k + 2 * m) % m : m - 1 - k]), x = avg(P.map((q, k) => (q[0] + pair[k][0]) / 2)), off = Math.sqrt(avg(P.map((q, k) => (q[0] + pair[k][0] - 2 * x) ** 2 + (q[1] - pair[k][1]) ** 2))) / b.big; if (!best || off < best.off) best = { off, pair, x }; }
  return best.off < most ? P.map((q, k) => [(q[0] + 2 * best.x - best.pair[k][0]) / 2, (q[1] + best.pair[k][1]) / 2]) : null;
}
function square4(P) {
  const t = P.map((q, k) => lean(q, P[(k + 1) % 4])), bend = t.map((x, k) => Math.abs(tilted(t[(k + 1) % 4] - x))), len = P.map((q, k) => dist(q, P[(k + 1) % 4]));
  if (Math.max(...len) / Math.min(...len) < 1.4 && Math.abs(tilted(lean(P[0], P[2]))) < 0.24 && Math.abs(tilted(lean(P[1], P[3]))) < 0.24) { const b = box(P); return { kind: 'diamond', P: [[b.x, b.t], [b.r, b.y], [b.x, b.b], [b.l, b.y]] }; }
  if (Math.max(...bend) < 0.4) { // a box
    let r = avg([0, 1, 2, 3].map((k) => { const d = tilted(t[k] - t[0]); return tilted(t[0]) + d; })); if (Math.abs(r) < 0.24) r = 0; const c = [avg(P.map((q) => q[0])), avg(P.map((q) => q[1]))], flatFirst = Math.abs(Math.cos(t[0] - r)) > 0.7; let w = (len[0] + len[2]) / 4, h = (len[1] + len[3]) / 4; if (!flatFirst) [w, h] = [h, w];
    if (Math.abs(w / h - 1) < 0.16) w = h = (w + h) / 2;
    return { kind: r ? 'tilted box' : 'box', P: [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]) };
  }
  const flatOnes = level(P, true); return { kind: 'corners', P: mirror(flatOnes, true, 0.05) ?? flatOnes };
}
function star(P) { // five points, drawn around the edge or as one crossing line
  const m = P.length, c = [avg(P.map((q) => q[0])), avg(P.map((q) => q[1]))], r = P.map((q) => dist(q, c)), turn = P.map((q, k) => { let d = lean(c, P[(k + 1) % m]) - lean(c, q); d = Math.atan2(Math.sin(d), Math.cos(d)); return d; }), around = Math.abs(turn.reduce((s, x) => s + x, 0)) / (2 * Math.PI); let out;
  if (m === 5 && around > 1.7 && around < 2.3 && Math.max(...r) / Math.min(...r) < 1.7) out = P;
  if (m === 10 && around > 0.9 && around < 1.1) { const e = [0, 1].map((o) => avg(r.filter((_, k) => k % 2 === o))), o = e[0] > e[1] ? 0 : 1; if (e[o] > e[1 - o] * 1.35 && r.every((x, k) => (k % 2 === o ? x > e[1 - o] * 1.1 : x < e[o] * 0.9))) out = P.filter((_, k) => k % 2 === o); }
  if (!out) return null; const R = avg(out.map((q) => dist(q, c))), up = avg(out.map((q) => { const a = lean(c, q) + QUARTER, s = 2 * Math.PI / 5; return a - Math.round(a / s) * s; })), t0 = (Math.abs(up) < 0.25 ? 0 : up) - QUARTER;
  return Array.from({ length: 10 }, (_, k) => { const q = k % 2 ? R * 0.42 : R, a = t0 + k * Math.PI / 5; return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)]; });
}

// How far the pen turned in all. Once around is 6.3. The bumps of a cloud add much more, so a cloud stays a cloud.
const turning = (loop) => { const a = soften([...loop, loop[0], loop[1]], 2); let t = 0; for (let i = 2; i < a.length; i++) { const d = lean(a[i - 1], a[i]) - lean(a[i - 2], a[i - 1]); t += Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); } return t; };
function closedShape(ring) {
  const loop = even([...ring, ring[0]], 61).slice(0, 60), b = box(loop); if (b.big < 24) return null; const small = b.big < 110; // eyes and windows: a finger wobbles more than a small circle allows
  const o = oval(loop), S = sides(loop, 10, true), fits = (n, off, blunt, bow = 0.07) => S[n] && S[n].bow < bow && S[n].off < off && S[n].blunt < blunt && S[n].short > (n > 6 ? 0.06 : 0.1);
  const four = S[4]?.off ?? 1, turned = turning(loop), round = o && Math.min(o.rx, o.ry) > 7 && (small ? o.off < clamp(4.5 / b.big, 0.034, 0.075) && o.off < four * 1.5 && turned < 10 : o.off < 0.034 && turned < 8.2 && o.off < four * 1.05);
  const bends = (P) => P.reduce((t, q, k) => { const d = lean(q, P[(k + 1) % P.length]) - lean(P[(k + P.length - 1) % P.length], q); return t + Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); }, 0);
  const crisp = [5, 6, 7, 8].find((n) => fits(n, 0.0125, n > 5 ? 0.08 : 0.13, BOW * Math.min(1, 5.5 / n)) && turned < bends(S[n].P) * 1.25 + 0.8);
  const five = star(S[5]?.P ?? []) ?? (fits(10, 0.02, 0.4) ? star(S[10].P) : null); if (five && (S[5].off < 0.03 || S[10].off < 0.014)) return { kind: 'star', P: five };
  if (small && round && four > o.off * 0.5) { /* a small round thing is a circle, not a box with soft corners */ } else if (!round && turned > 9 && !crisp && Math.min(S[3]?.off ?? 1, four) > 0.02) { /* too curly for straight sides, such as a heart */ } else if (!round || four < o.off * 0.62 || S[crisp]?.off < o.off * 0.6) {
    if (fits(3, 0.026, 0.2) && (S[3].off < four + 0.009 || S[4].short < 0.12)) { const P = level(S[3].P, true, 0.2); return { kind: 'triangle', P: mirror(P, true, 0.075) ?? P }; }
    if (fits(4, 0.026, 0.17) && four < (S[5]?.off ?? 1) + 0.011) return square4(S[4].P);
    if (crisp) { const P = level(S[crisp].P, true, 0.13); return { kind: 'corners', P: mirror(P, true, 0.05) ?? P }; }
  }
  if (round) {
    if (Math.abs(o.rx / o.ry - 1) < (small ? 0.32 : 0.2) && o.ry / o.rx - 1 < (small ? 0.32 : 0.25)) { o.rx = o.ry = Math.sqrt(o.rx * o.ry); o.t = 0; return { kind: 'circle', c: o.c, P: drawOval(o) }; }
    if (Math.abs(tilted(o.t)) < 0.24) o.t = Math.round(o.t / QUARTER) * QUARTER; return { kind: 'oval', c: o.c, P: drawOval(o) };
  }
  const soft = even([...soften([...ring, ring[0]], 3)], 97).slice(0, 96), m = mirror(soft, true, 0.045); // hearts, bells, trees, ghosts
  return m && { kind: 'matched', P: thin([...m, m[0]], 1) };
}

function openShape(a) {
  const L = length(a), s = a[0], e = a.at(-1), gap = dist(s, e), b = box(a), soft = soften(even(a, 60), 2), S = sides(soft, 7, false), one = S[1];
  if (gap > 40 && L < gap * 1.2 && Math.max(...soft.map((q) => offLine(q, ...one.P))) < Math.max(gap * 0.07, 7)) return { kind: 'line', P: level(one.P, false) };
  if (b.big < 60) return null;
  const o = arc(soft); if (o && o.off < S[2].off * 0.72) return { kind: 'arc', P: mirror(o.P, false, 0.06) ?? o.P };
  for (let n = 2; n <= 7; n++) if (S[n] && S[n].off < (n > 2 ? 0.0115 : 0.0145) && S[n].blunt < (n > 4 ? 0.085 : 0.12) && S[n].bow < BOW * Math.min(1.2, 5 / n) && S[n].short > 0.09) { const P = level(S[n].P, false, 0.14); return { kind: 'bends', P: mirror(P, false, 0.05) ?? P }; }
  const m = mirror(even(soft, 61), false, 0.04); return m && { kind: 'matched', P: thin(m, 1) };
}
function arc(a) { // part of a circle: a smile, a rainbow, a handle
  let x = 0, y = 0; const c0 = [avg(a.map((q) => q[0])), avg(a.map((q) => q[1]))]; let suu = 0, svv = 0, suv = 0, a1 = 0, a2 = 0;
  for (const q of a) { const u = q[0] - c0[0], v = q[1] - c0[1], z = u * u + v * v; suu += u * u; svv += v * v; suv += u * v; a1 += u * z / 2; a2 += v * z / 2; }
  const d = suu * svv - suv * suv; if (Math.abs(d) < 1e-6) return null; x = c0[0] + (a1 * svv - a2 * suv) / d; y = c0[1] + (a2 * suu - a1 * suv) / d;
  const c = [x, y], r = avg(a.map((q) => dist(q, c))), off = Math.sqrt(avg(a.map((q) => (dist(q, c) - r) ** 2))) / box(a).big; if (off > 0.024) return null;
  let sweep = 0; for (let i = 1; i < a.length; i++) { const t = lean(c, a[i]) - lean(c, a[i - 1]); sweep += Math.atan2(Math.sin(t), Math.cos(t)); } if (Math.abs(sweep) < 0.4 || Math.abs(sweep) > 5.8) return null;
  const from = lean(c, a[0]), n = Math.max(8, Math.round(Math.abs(sweep) * 8)); return { off, P: Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(from + sweep * i / n), y + r * Math.sin(from + sweep * i / n)]) };
}

// ---- Fitting in with what is already on the sheet. ----
function neighbors(s, others) {
  const near = others.filter((k) => k.f !== 1 && k.p.length > 2).map((k) => ({ ...k, a: pts(k.p) })), b = box(s.P);
  const move = (dx, dy) => { s.P = s.P.map((q) => [q[0] + dx, q[1] + dy]); };
  // The second eye, wheel or window takes the size of the first one, and lines up with it.
  if (['circle', 'oval', 'box'].includes(s.kind)) {
    const twin = near.filter((k) => k.n === s.kind).map((k) => box(k.a)).reverse().find((t) => Math.abs(b.w / t.w - 1) < 0.24 && Math.abs(b.h / t.h - 1) < 0.24);
    if (twin) { const fx = twin.w / b.w, fy = twin.h / b.h; s.P = s.P.map((q) => [b.x + (q[0] - b.x) * fx, b.y + (q[1] - b.y) * fy]); if (Math.abs(twin.y - b.y) < twin.h * 0.24) move(0, twin.y - b.y); else if (Math.abs(twin.x - b.x) < twin.w * 0.24) move(twin.x - b.x, 0); }
    else if (s.kind !== 'box') { const hub = near.filter((k) => k.n === 'circle' || k.n === 'oval').map((k) => box(k.a)).find((t) => Math.hypot(t.x - b.x, t.y - b.y) < Math.max(t.big, b.big) * 0.05); if (hub) move(hub.x - b.x, hub.y - b.y); }
  }
  const runs = near.flatMap((k) => k.a.slice(1).map((q, i) => [k.a[i], q])).filter(([p, q]) => dist(p, q) > 0.5);
  // The flat edge of a box or a roof lands exactly on a flat line close by.
  if (['box', 'triangle', 'corners'].includes(s.kind)) for (const i of [1, 0]) {
    const m = s.P.length, edges = s.P.map((q, k) => [q, s.P[(k + 1) % m]]).filter(([p, q]) => Math.abs(p[i] - q[i]) < 0.6 && dist(p, q) > 30); let best = null;
    for (const [p, q] of edges) for (const [u, v] of runs) { if (Math.abs(u[i] - v[i]) > 1.5 || dist(u, v) < 30) continue; const d = u[i] - p[i], o = 1 - i, over = Math.min(Math.max(p[o], q[o]), Math.max(u[o], v[o])) - Math.max(Math.min(p[o], q[o]), Math.min(u[o], v[o])); if (over > 10 && Math.abs(d) < 17 && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, at: p[i] }; }
    if (best) s.P = s.P.map((q) => { const z = [...q]; if (Math.abs(z[i] - best.at) < 0.6) z[i] += best.d; return z; });
  }
  // Loose ends reach out to the nearest line, so arms touch bodies and the paint bucket has no gaps to leak through.
  if (!s.closed) {
    const L = length(s.P), T = Math.min(27, L * 0.2), pull = [s.P[0], s.P.at(-1)].map((q) => {
      let best = null; for (const k of near) for (const z of [k.a[0], k.a.at(-1), ...(k.n && k.n !== 'circle' && k.n !== 'oval' && k.n !== 'arc' && k.n !== 'matched' ? k.a : [])]) { const d = dist(z, q); if (d < T && (!best || d < best.d)) best = { d, z }; }
      if (!best) for (const [u, v] of runs) { const w = dist(u, v), t = clamp(((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / w / w, 0, 1), z = mid(u, v, t), d = dist(z, q); if (d < T && (!best || d < best.d)) best = { d, z }; }
      return best ? [best.z[0] - q[0], best.z[1] - q[1]] : null;
    });
    if (pull[0] || pull[1]) {
      const [p, q] = [pull[0] ?? [0, 0], pull[1] ?? [0, 0]], straight = s.kind === 'line' && [0, 1].find((i) => Math.abs(s.P[0][i] - s.P[1][i]) < 0.01);
      if (straight === 0 || straight === 1) { const shift = pull[0] && pull[1] ? (p[straight] + q[straight]) / 2 : p[straight] + q[straight]; p[straight] = q[straight] = shift; }
      let run = 0; s.P = s.P.map((z, i, a) => { if (i) run += dist(a[i - 1], z); const t = L ? run / L : 0; return [z[0] + p[0] * (1 - t) + q[0] * t, z[1] + p[1] * (1 - t) + q[1] * t]; });
    }
  }
}

// `p` is the finger's path. Returns the points to draw, and what the shape was taken for ('' if it was only smoothed).
export function neaten(p, shapes = true, others = []) {
  const a = pts(p); if (a.length < 3) return { p, kind: '' }; const L = length(a); if (L < 45) return { p, kind: '' };
  const b = box(a), ring = L > 60 ? loopOf(a) : null; let s = null;
  if (shapes) { if (ring) { s = closedShape(ring); if (s) s.closed = true; } else s = openShape(a); }
  s ??= ring && dist(ring[0], ring.at(-1)) < Math.max(38, b.big * 0.12) ? { kind: '', closed: true, P: calm([...ring, ring[0]]) } : { kind: '', P: calm(a) };
  if (shapes) neighbors(s, others);
  const P = s.P.map(([x, y]) => [clamp(x, 0, 1e4), clamp(y, 0, 1e4)]);
  if (['box', 'tilted box', 'diamond', 'triangle', 'corners', 'star'].includes(s.kind)) return { p: sharp([...P, P[0]]), kind: s.kind };
  return { p: s.kind === 'bends' ? sharp(P) : flat(P), kind: s.kind };
}
export const tidy = (p, shapes = true, others) => neaten(p, shapes, others).p;
