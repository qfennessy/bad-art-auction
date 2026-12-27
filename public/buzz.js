// Touch feedback. Android phones can buzz whenever the game likes. iPhones have no such command for web pages:
// the only way is a real finger on a real on/off switch, which ticks once. So on iPhones every button gets an
// invisible switch on top. The tap still reaches the button underneath, with or without the tick.
const android = typeof navigator.vibrate === 'function';
const PATTERNS = { tap: 14, bid: 35, start: [60, 50, 60], hurry: [30, 60, 30], outbid: [90, 60, 90], sold: 140, bought: [40, 40, 40, 40, 180], win: [40, 40, 40, 40, 40, 40, 220], wrong: 260 };
export function buzz(kind) { if (android) try { navigator.vibrate(PATTERNS[kind] ?? 14); } catch { /* not allowed yet */ } }
const wantsSwitch = !android && 'switch' in HTMLInputElement.prototype && navigator.maxTouchPoints > 0;
function cover(b) {
  if (b.type === 'submit' || b.dataset.notick || b.querySelector(':scope > .tick')) return;
  const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'tick'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
  b.append(i);
}
if (wantsSwitch) {
  const all = (n) => { if (n.nodeType !== 1) return; if (n.tagName === 'BUTTON') cover(n); n.querySelectorAll('button').forEach(cover); };
  new MutationObserver((l) => l.forEach((m) => { if (m.target.tagName === 'BUTTON') cover(m.target); m.addedNodes.forEach(all); })).observe(document.body, { childList: true, subtree: true });
}
if (android) document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.dataset.buzz) buzz('tap'); }, true);
