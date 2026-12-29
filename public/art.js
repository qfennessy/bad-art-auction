// The artwork shared by the TV and the phones: title, paddles, lights, auctioneer and small signs.
import { h } from './common.js';
const NS = 'http://www.w3.org/2000/svg';
export function svg(box, inner, props = {}) {
  const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', box); e.innerHTML = inner;
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, v);
  if (!props['aria-label']) e.setAttribute('aria-hidden', 'true');
  return e;
}

// "Bad" is scrawled in crayon, and draws itself.
export function logo() {
  const crayon = ['M22 20C20 60 24 95 21 132', 'M20 24C62 8 88 34 62 58C50 68 34 70 24 72C74 66 98 96 72 120C56 134 32 132 20 130', 'M152 82C128 62 102 84 106 110C110 138 144 132 154 100C154 112 152 126 164 130', 'M224 84C198 66 176 88 180 112C184 136 216 130 226 104', 'M230 14C224 54 224 96 234 132'];
  const lines = crayon.map((d, i) => `<path d="${d}" pathLength="1" style="animation-delay:${0.3 + i * 0.32}s"/>`).join('');
  return h('h1', { class: 'logo' }, h('span', {}, 'The '), svg('0 0 250 146', `<g>${lines}</g><g class="rub">${lines}</g>`, { role: 'img', 'aria-label': 'Bad' }), h('span', {}, ' Art Auction'));
}

// The name of the game, with a ribbon that says which rules are in play.
export const title = () => h('div', { class: 'title' }, logo(), h('p', { class: 'ribbon' }, sign('love'), h('span', {}, 'Win Their Hearts')));

const COLORS = ['#d7263d', '#2a78d6', '#c77700', '#1f9254', '#8e44ad', '#d9541e', '#0f8a94', '#d23f7f', '#7a5230', '#4f5fd0', '#5d8a00', '#a3158a', '#00708a', '#a8640a', '#96202a', '#51697a'];
export const paddleColor = (no) => COLORS[(no - 1) % COLORS.length];
export const paddle = (no, cls = '') => svg('0 0 100 140', `<path d="M43 88h14l3 46a10 6 0 0 1-20 0z" fill="#b98146" stroke="#7a4f22" stroke-width="3"/><circle cx="50" cy="50" r="46" fill="#f8f3e6"/><circle cx="50" cy="50" r="40" fill="${paddleColor(no)}"/><path d="M18 36A35 35 0 0 1 50 14" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/><text x="50" y="67" text-anchor="middle" font-size="${no > 9 ? 44 : 50}" font-weight="800" fill="#fff" font-family="Avenir Next,Avenir,system-ui,sans-serif">${no}</text>`, { class: 'paddle ' + cls });

// A string of colored bulbs across the top.
export function lights(spans = 6) {
  const W = 200; let wire = 'M0 6', bulbs = '';
  const tint = ['#ff5a4e', '#ffc93c', '#4fd18b', '#5cb0ff'];
  for (let s = 0; s < spans; s++) {
    wire += `Q${s * W + W / 2} 44 ${(s + 1) * W} 6`;
    [0.1, 0.3, 0.5, 0.7, 0.9].forEach((t, i) => {
      const x = (s + t) * W, y = 6 + 2 * t * (1 - t) * 38, n = (s * 5 + i) % 4;
      bulbs += `<g class="bulb b${n}"><circle cx="${x}" cy="${y + 13}" r="15" fill="${tint[n]}" opacity=".22"/><rect x="${x - 3}" y="${y - 2}" width="6" height="7" fill="#2d3b35"/><path d="M${x} ${y + 24}C${x - 11} ${y + 14} ${x - 5} ${y + 4} ${x} ${y + 4}S${x + 11} ${y + 14} ${x} ${y + 24}Z" fill="${tint[n]}"/></g>`;
    });
  }
  return svg(`0 0 ${spans * W} 56`, `<path d="${wire}" fill="none" stroke="#150c26" stroke-width="3"/>${bulbs}`, { class: 'lights' });
}

export const auctioneer = () => svg('0 0 250 250', `
  <g class="body">
    <path d="M28 250C30 190 58 172 92 166L150 166C186 172 210 192 212 250Z" fill="#1d2430"/>
    <path d="M94 162L121 246L148 162Z" fill="#fdfaf2"/>
    <path d="M94 160L72 176L108 226L121 246Z M148 160L170 176L134 226L121 246Z" fill="#323c4e"/>
    <circle cx="121" cy="212" r="3.5" fill="#1d2430"/><circle cx="121" cy="230" r="3.5" fill="#1d2430"/>
    <path d="M121 178L94 164V194ZM121 178L148 164V194Z" fill="#c62b35"/><rect x="114" y="171" width="14" height="15" rx="4" fill="#8f1a24"/>
    <path d="M176 200c9-8 15-3 13 5 8 1 7 11-1 11-1 7-11 7-12 0-8 0-9-10 0-16z" fill="#2e8b57"/><circle cx="181" cy="207" r="4" fill="#e23b45"/>
    <g class="head">
      <ellipse cx="75" cy="112" rx="9" ry="13" fill="#eab38f"/><ellipse cx="167" cy="112" rx="9" ry="13" fill="#eab38f"/>
      <path d="M76 100C74 60 168 60 166 100C168 146 148 168 121 168S74 146 76 100Z" fill="#f6c8a4"/>
      <circle cx="90" cy="128" r="10" fill="#ec9379" opacity=".6"/><circle cx="152" cy="128" r="10" fill="#ec9379" opacity=".6"/>
      <path d="M70 98C88 86 110 92 121 100C132 92 154 86 172 98C174 122 150 130 136 120C128 114 114 114 106 120C92 130 68 122 70 98Z" fill="#5a2a92" stroke="#e0b050" stroke-width="3.5"/><ellipse cx="103" cy="107" rx="12" ry="9" fill="#fdf3e4"/><ellipse cx="140" cy="107" rx="12" ry="9" fill="#fdf3e4"/>
      <g class="eyes"><ellipse cx="103" cy="107" rx="5" ry="7" fill="#23201a"/><ellipse cx="140" cy="107" rx="5" ry="7" fill="#23201a"/><circle cx="105" cy="104" r="1.8" fill="#fff"/><circle cx="142" cy="104" r="1.8" fill="#fff"/></g>
      <circle cx="140" cy="107" r="16" fill="#fff" fill-opacity=".16" stroke="#e0b050" stroke-width="3.5"/><path d="M155 113C166 130 168 150 160 172" fill="none" stroke="#e0b050" stroke-width="2"/>
      <g class="brows" fill="none" stroke="#e9e4da" stroke-width="6" stroke-linecap="round"><path d="M92 92Q101 85 111 91"/><path d="M130 87Q141 79 152 87"/></g>
      <path d="M121 108Q110 126 121 128Q132 129 130 122" fill="#eeb18c"/>
      <g class="mouth"><ellipse cx="121" cy="150" rx="13" ry="10" fill="#6b1f22"/><ellipse cx="121" cy="156" rx="8" ry="4" fill="#e2737a"/></g>
      <path d="M121 131C108 124 98 146 74 134C78 154 106 154 121 141C136 154 164 154 168 134C144 146 134 124 121 131Z" fill="#f4f0e6" stroke="#d6cfbf" stroke-width="1.5"/>
      <path class="bald" d="M80 92C84 60 158 60 162 92Z" fill="#f6c8a4"/><g class="hat"><path d="M74 80C80 34 130 4 178 34C206 50 210 74 212 88C196 72 182 66 168 82Z" fill="#c62b35"/><path d="M168 82C172 66 160 44 140 34" fill="none" stroke="#961d28" stroke-width="4"/>
      <circle cx="212" cy="94" r="13" fill="#fdfaf2"/><rect x="66" y="70" width="110" height="21" rx="10.5" fill="#fdfaf2"/></g>
    </g>
  </g>
  <g class="arm">
    <path d="M196 250L188 214L212 208L226 250Z" fill="#1d2430"/><rect x="186" y="200" width="27" height="12" rx="4" fill="#fdfaf2" transform="rotate(-12 199 206)"/>
    <path d="M200 206L218 122" stroke="#8a5a2b" stroke-width="9" stroke-linecap="round"/>
    <g transform="rotate(12 219 116)"><rect x="192" y="101" width="54" height="30" rx="7" fill="#a86c34"/><rect x="198" y="101" width="6" height="30" fill="#e0b050"/><rect x="234" y="101" width="6" height="30" fill="#e0b050"/></g>
    <circle cx="203" cy="196" r="13" fill="#f6c8a4"/>
  </g>`, { class: 'auctioneer' });

const SIGNS = {
  draw: '<path d="M14 70C10 32 40 10 66 14C94 18 94 48 76 50C62 52 62 62 66 70C70 84 54 92 42 90C26 88 16 82 14 70Z" fill="#e9c08a" stroke="#7a4f22" stroke-width="4"/><circle cx="34" cy="38" r="7" fill="#c62b35"/><circle cx="56" cy="28" r="7" fill="#f2c21a"/><circle cx="28" cy="60" r="7" fill="#2f6fc4"/><circle cx="42" cy="76" r="6" fill="#2e8b57"/><path d="M92 8L60 62" stroke="#c98a3c" stroke-width="7" stroke-linecap="round"/><path d="M64 54L54 74L70 60Z" fill="#23201a"/>',
  bid: '<g transform="translate(-2 14) rotate(-12 30 60) scale(.6)"><path d="M43 88h14l3 46a10 6 0 0 1-20 0z" fill="#b98146"/><circle cx="50" cy="50" r="46" fill="#f8f3e6"/><circle cx="50" cy="50" r="39" fill="#2a78d6"/></g><g transform="translate(40 8) rotate(10 30 60) scale(.6)"><path d="M43 88h14l3 46a10 6 0 0 1-20 0z" fill="#b98146"/><circle cx="50" cy="50" r="46" fill="#f8f3e6"/><circle cx="50" cy="50" r="39" fill="#d7263d"/><text x="50" y="70" text-anchor="middle" font-size="58" font-weight="800" fill="#fff" font-family="Avenir Next,system-ui">$</text></g>',
  name: '<path d="M8 30L58 12L94 48L50 92L8 72Z" fill="#f8f3e6" stroke="#8a5f1c" stroke-width="4" stroke-linejoin="round"/><circle cx="24" cy="42" r="6" fill="#2c1a50"/><text x="56" y="70" text-anchor="middle" font-size="50" font-weight="700" fill="#a3283c" font-family="Iowan Old Style,Georgia,serif">?</text>',
  tv: '<path d="M34 6L50 22L68 4" fill="none" stroke="#e0b050" stroke-width="5" stroke-linecap="round"/><rect x="6" y="20" width="88" height="62" rx="10" fill="#7a4f22" stroke="#e0b050" stroke-width="4"/><rect x="15" y="29" width="70" height="44" rx="5" fill="#fff3cf"/><g class="look"><ellipse cx="38" cy="51" rx="9" ry="12" fill="#fff" stroke="#23201a" stroke-width="3"/><ellipse cx="62" cy="51" rx="9" ry="12" fill="#fff" stroke="#23201a" stroke-width="3"/><circle cx="40" cy="47" r="4.5" fill="#23201a"/><circle cx="64" cy="47" r="4.5" fill="#23201a"/></g><path d="M26 82v10M74 82v10" stroke="#e0b050" stroke-width="5" stroke-linecap="round"/>',
  love: '<path d="M50 90C20 66 6 50 6 31C6 16 16 7 28 7C38 7 46 12 50 21C54 12 62 7 72 7C84 7 94 16 94 31C94 50 80 66 50 90Z" fill="#e0344c" stroke="#fff" stroke-width="5"/><path d="M20 31C20 24 24 20 30 20" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="6" stroke-linecap="round"/>',
  secret: '<circle cx="50" cy="50" r="40" fill="#f6c8a4"/><path d="M4 36C30 26 44 34 50 40C56 34 70 26 96 36C96 62 76 68 62 60C56 56 44 56 38 60C24 68 4 62 4 36Z" fill="#5a2a92" stroke="#e0b050" stroke-width="4"/><ellipse cx="30" cy="47" rx="9" ry="6" fill="#fff"/><ellipse cx="70" cy="47" rx="9" ry="6" fill="#fff"/><circle cx="33" cy="47" r="4" fill="#23201a"/><circle cx="73" cy="47" r="4" fill="#23201a"/><path d="M40 74Q50 80 60 74" fill="none" stroke="#6b1f22" stroke-width="4" stroke-linecap="round"/>',
  money: '<path d="M34 22L28 6L42 12L50 4L58 12L72 6L66 22Z" fill="#e9c06a"/><path d="M34 26C6 48 4 94 28 94H72C96 94 94 48 66 26Z" fill="#c98a2b"/><rect x="30" y="20" width="40" height="9" rx="4" fill="#a3283c"/><text x="50" y="78" text-anchor="middle" font-size="46" font-weight="800" fill="#fff3cf" font-family="Avenir Next,system-ui">$</text>',
  crown: '<path d="M10 80L4 28L30 50L50 12L70 50L96 28L90 80Z" fill="#f2c14a" stroke="#a8741a" stroke-width="4" stroke-linejoin="round"/><rect x="10" y="76" width="80" height="14" rx="4" fill="#d79a2b"/><circle cx="50" cy="64" r="7" fill="#c62b35"/><circle cx="28" cy="68" r="5" fill="#2f6fc4"/><circle cx="72" cy="68" r="5" fill="#2e8b57"/>',
  gavel: '<rect x="14" y="78" width="60" height="13" rx="5" fill="#7a4f22"/><g transform="rotate(-32 50 45)"><rect x="46" y="38" width="54" height="9" rx="4" fill="#a86c34"/><rect x="16" y="18" width="34" height="50" rx="7" fill="#b98146"/><rect x="16" y="26" width="34" height="6" fill="#e0b050"/><rect x="16" y="54" width="34" height="6" fill="#e0b050"/></g>',
};
// One to five hearts. `n` can end in a half.
const HEART = 'M20 35C8 25 1 19 1 11C1 5 5 1 10.500 1C14.500 1 18 3 20 7C22 3 25.500 1 29.500 1C35 1 39 5 39 11C39 19 32 25 20 35Z', HALF = 'M20 35C8 25 1 19 1 11C1 5 5 1 10.500 1C14.500 1 18 3 20 7Z';
export const heart = (fill = 1) => svg('-1.5 -1 43 38', `<path class="hole" d="${HEART}"/>${fill ? `<path class="red" d="${fill < 1 ? HALF : HEART}"/><path d="M7 11C7 8 9 6.500 11.500 6.500" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.6" stroke-linecap="round"/>` : ''}`, { class: 'heart' });
export const hearts = (n, cls = '') => h('span', { class: `hearts ${cls}`, role: 'img', 'aria-label': `${n} of 5 hearts` }, [0, 1, 2, 3, 4].map((i) => heart(Math.max(0, Math.min(1, n - i)))));
export const sign = (name, cls = '') => svg('0 0 100 100', SIGNS[name], { class: `sign ${cls}` });

// The example used to explain the rules: a cat in a top hat, drawn about as well as a guest would.
const K = '#23201a', H = '#7d4bb0', s = (c, w, ...p) => ({ c, w, p });
export const EXAMPLE = {
  title: 'Cat in a top hat', options: ['Penguin going to a wedding', 'Cat in a top hat', 'Mouse under a bucket', 'Magician with whiskers'],
  strokes: [
    s(K, 11, 370, 345, 318, 420, 312, 510, 352, 600, 440, 652, 545, 655, 640, 610, 690, 520, 684, 425, 628, 348), s(K, 11, 335, 395, 300, 270, 392, 330), s(K, 11, 612, 335, 716, 262, 676, 405),
    s(H, 26, 318, 312, 420, 298, 540, 300, 672, 318), s(H, 26, 392, 292, 380, 110, 480, 98, 600, 106, 596, 290), s(H, 26, 420, 140, 565, 132, 420, 180, 570, 176, 418, 220, 572, 218, 420, 262, 570, 262), s('#c62b35', 24, 394, 272, 594, 274),
    s('#2e8b57', 24, 430, 440, 434, 452), s('#2e8b57', 24, 568, 436, 572, 448), s('#c62b35', 16, 482, 512, 518, 510, 500, 530, 482, 512),
    s(K, 9, 500, 532, 496, 566, 452, 580, 430, 556), s(K, 9, 498, 566, 540, 582, 568, 552), s(K, 6, 400, 520, 228, 488), s(K, 6, 398, 545, 220, 562), s(K, 6, 606, 516, 780, 478), s(K, 6, 606, 542, 790, 552),
  ],
};
