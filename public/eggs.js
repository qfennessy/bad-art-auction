// Little surprises that nobody is told about. They only decorate the TV: they never change money, bids or guesses.
// The README lists them all, for the host.
import { h } from './common.js';
import { svg } from './art.js';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cross = (cls, pic, secs) => { if (calm || document.querySelector('.' + cls)) return false; const e = h('div', { class: `egg ${cls}`, 'aria-hidden': 'true' }, pic); document.body.append(e); setTimeout(() => e.remove(), secs * 1000); return true; };

const deer = (x, nose) => `<g transform="translate(${x} 0)"><g class="trot"><path d="M20 62L8 88M30 64L40 90M58 62L48 90M66 60L80 84" stroke="#7a4a24" stroke-width="6" stroke-linecap="round"/></g><path d="M14 46C22 34 56 36 68 40L84 16L104 22L102 32L88 34L76 62C60 70 24 70 16 62Z" fill="#a86c34"/><path d="M88 17L82 0M86 8L76 2M94 17L98 0M96 8L106 4" stroke="#5e3f10" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="92" cy="22" r="2.5" fill="#23201a"/><circle cx="105" cy="27" r="${nose ? 6 : 3.5}" fill="${nose ? '#ff3b30' : '#23201a'}"/><path d="M14 46L4 40" stroke="#fdfaf2" stroke-width="7" stroke-linecap="round"/></g>`;
const SLED = () => svg('0 0 560 130', `<path d="M150 56H520" stroke="#e8b548" stroke-width="3"/>${deer(200)}${deer(310)}${deer(420, true)}<path d="M10 50C4 96 24 100 60 100H140C158 100 164 82 160 60L142 74H60C44 74 40 60 34 44Z" fill="#c62b35" stroke="#8f1a24" stroke-width="4"/><path d="M14 116H160C176 116 180 104 176 96M46 100V116M126 100V116" stroke="#e8b548" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M40 70C34 30 74 22 80 52L78 74H46Z" fill="#8a5a35"/><path d="M88 76C86 44 128 44 130 76Z" fill="#c62b35"/><circle cx="110" cy="36" r="14" fill="#f6c8a4"/><path d="M96 38C98 60 122 60 124 38C116 46 104 46 96 38Z" fill="#fdfaf2"/><path d="M95 32C98 10 116 10 124 30Z" fill="#c62b35"/><rect x="93" y="28" width="34" height="7" rx="3.5" fill="#fdfaf2"/><circle cx="92" cy="18" r="6" fill="#fdfaf2"/>`);
const ELF = () => svg('0 0 150 150', `<g class="legs"><path class="a" d="M66 104L52 134H40" /><path class="b" d="M74 104L88 132H100"/></g><path d="M50 70C54 56 86 56 90 70L96 110H44Z" fill="#2e8b57"/><rect x="45" y="92" width="50" height="8" fill="#23201a"/><rect x="65" y="90" width="11" height="12" fill="#e8b548"/><circle cx="72" cy="46" r="19" fill="#f6c8a4"/><path d="M54 48L42 40L56 38Z" fill="#f6c8a4"/><circle cx="80" cy="45" r="2.6" fill="#23201a"/><path d="M76 54Q83 58 87 52" stroke="#23201a" stroke-width="2.5" fill="none"/><path d="M50 38C52 14 72 6 30 2C60 -6 96 14 93 38Z" fill="#c62b35"/><circle cx="30" cy="3" r="6" fill="#e8b548"/><rect x="48" y="33" width="47" height="8" rx="4" fill="#fdfaf2"/><g transform="translate(88 52) rotate(8)"><rect width="50" height="40" fill="#f8f3e6" stroke="#b9822a" stroke-width="6"/><path d="M12 28C16 10 32 10 38 28M20 18V19M30 18V19" stroke="#23201a" stroke-width="3" fill="none" stroke-linecap="round"/></g><path d="M84 76L98 78" stroke="#2e8b57" stroke-width="10" stroke-linecap="round"/>`);
export const sled = () => cross('sled', SLED(), 11); // Santa flies past
export const elf = () => cross('elf', ELF(), 9); // an elf runs along the desk with a stolen painting

// Famous names get a greeting when they join. None of these is the name of a real guest.
const NAMES = { santa: 'Santa is here. Everybody, act good.', rudolph: 'Rudolph! Sit by the window, please. We need the light.', grinch: 'The Grinch has joined. Kindly count the paintings.', scrooge: 'Mr. Scrooge! Bids start at fifty dollars. Do try to breathe.', elf: 'An elf! Please leave the paintings where they are.', frosty: 'Frosty, welcome. Please stay away from the fireplace.', banksy: 'Banksy? Somebody hide the paper shredder.', picasso: 'Picasso! At last, somebody who meant to draw it like that.', vincent: 'Vincent! Lend us an ear.', 'mona lisa': 'Mona Lisa! I cannot tell if she is happy to be here.', rembrandt: 'Rembrandt! Sir, this is not that kind of auction.' };
export const greeting = (name) => NAMES[name.trim().toLowerCase()] ?? null;

// The Mac's keyboard knows three secret words.
let typed = ''; const WORDS = { sled, elf };
export function type(key, extra = {}) { if (key.length !== 1) return; typed = (typed + key.toLowerCase()).slice(-12); for (const [w, f] of Object.entries({ ...WORDS, ...extra })) if (typed.endsWith(w)) { typed = ''; f(); return; } }

// The flat look's version of the painting that shreds itself. Returns a function that mends it.
export function shred(hang) {
  const pic = hang.querySelector('.work'), N = 15; if (!pic) return () => {};
  const strips = (cls) => h('div', { class: `strips ${cls}` }, Array.from({ length: N }, (_, i) => { const s = pic.cloneNode(true); s.setAttribute('class', 'strip'); s.style.cssText = `clip-path:inset(0 ${100 - (i + 1) * 100 / N}% 0 ${i * 100 / N}%);--d:${(i * 7) % N / N};--r:${((i * 5) % 7 - 3) * 0.5}deg`; return s; }));
  const a = strips('in'), b = strips('out'); hang.classList.add('shredding'); hang.querySelector('.frame').append(a); hang.prepend(b);
  return () => { hang.classList.remove('shredding'); a.remove(); b.remove(); };
}
