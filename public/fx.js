// Confetti, coins and snow. One canvas over the page, which only runs while something is falling.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PAPER = ['#ff5a4e', '#ffc93c', '#4fd18b', '#5cb0ff', '#f8f3e6', '#d978c8'];
let cv, g, W, H, bits = [], running = false, last = 0, snowing = false;
const rnd = (a, b) => a + Math.random() * (b - a);
function ready() {
  if (!cv) {
    cv = document.createElement('canvas'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); g = cv.getContext('2d');
    const size = () => { const d = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 2 : 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
  }
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
// x and y are parts of the screen, from 0 to 1.
export function burst({ x = 0.5, y = 0.4, n = 110, kind = 'confetti', power = 1 } = {}) {
  if (calm) return; ready(); const u = Math.min(W, H * 1.8);
  for (let i = 0; i < n && bits.length < 500; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(0.1, 0.75) * u * 0.8 * power;
    bits.push({ kind, x: x * W, y: y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v - u * 0.35 * power, r: u * (kind === 'coin' ? 0.013 : 0.0085) * rnd(0.8, 1.4) * (W < 800 ? 2 : 1), spin: rnd(-9, 9), a, c: PAPER[i % PAPER.length], life: rnd(2.2, 3.8) });
  }
}
export function snow(on) { snowing = on && !calm; if (snowing) ready(); }
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H);
  if (snowing && bits.filter((b) => b.kind === 'snow').length < 34 && Math.random() < 0.12) bits.push({ kind: 'snow', x: rnd(0, W), y: -10, vx: rnd(-14, 14), vy: rnd(35, 80), r: rnd(0.0012, 0.003) * W, a: 0, spin: 0, life: 60 });
  bits = bits.filter((b) => b.y < H + 30 && b.life > 0);
  for (const b of bits) {
    b.life -= dt; b.a += b.spin * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.kind !== 'snow') { b.vy += H * 0.95 * dt; const drag = b.kind === 'coin' ? 0.6 : 2; b.vx -= b.vx * drag * dt; if (b.kind === 'confetti') b.vy -= b.vy * 1.6 * dt; }
    g.save(); g.translate(b.x, b.y); g.globalAlpha = b.kind === 'snow' ? 0.65 : Math.min(1, b.life * 2);
    if (b.kind === 'snow') { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.fill(); }
    else if (b.kind === 'coin') { g.scale(Math.cos(b.a) || 0.05, 1); g.fillStyle = '#a8741a'; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.fill(); g.fillStyle = '#ffd25e'; g.beginPath(); g.arc(0, 0, b.r * 0.78, 0, 7); g.fill(); }
    else { g.rotate(b.a); g.scale(1, Math.cos(b.a * 1.7)); g.fillStyle = b.c; g.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); }
    g.restore();
  }
  if (bits.length || snowing) requestAnimationFrame(frame); else { running = false; g.clearRect(0, 0, W, H); }
}
