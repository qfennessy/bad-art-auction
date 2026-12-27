import { api, $, h, money, store, picture, stayAwake } from './common.js';
import { title, paddle, lights, sign, wishIcon, letter, EXAMPLE } from './art.js';
import { burst } from './fx.js';
import { buzz } from './buzz.js';
import { easel as openEasel } from './easel.js';
const app = $('#app'), toast = $('#toast');
let me = store.get('me'), v = null, offset = 0, shown = '', guestMode = false, menuOpen = false, epoch = 0;
const left = () => (v?.deadline ? Math.max(0, v.deadline - (v.paused ? v.now : Date.now() + offset)) : 0);
let toastTimer; const tell = (t, ms = 2600) => { toast.textContent = t; toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, ms); };
let scene = '';
// A new scene slides in. Updates inside the same scene just change, so nothing jumps under a finger.
const put = (...k) => { const now = v ? `${v.step}${v.paused}${v.slide}` : ''; app.className = now !== scene ? 'enter' : ''; scene = now; app.replaceChildren(...k.filter(Boolean)); };
document.body.prepend(lights(3));
const act = async (op, more = {}) => {
  const e = ++epoch;
  try { const x = await api({ op, ...me, ...more }); if (x.phase && e === epoch) take(x); return true; } catch (err) { tell(err.message); return false; }
};
function take(x) { const old = v; v = x; offset = x.now - Date.now(); render(); if (old) react(old, x); }
const flash = (kind) => { const f = h('div', { class: `flash ${kind}` }); document.body.append(f); setTimeout(() => f.remove(), 900); };
// What the phone does when something happens to this player: buzz (where the phone allows it), flash, confetti.
function react(a, b) {
  const A = a.lot, B = b.lot;
  if (b.phase === 'bid' && a.phase === 'bid' && A.id === B.id && A.iHigh && !B.iHigh) { buzz('outbid'); flash('bad'); return; }
  if (a.step === b.step) return;
  if (b.phase === 'lobby') { store.del('art:guest' + b.code); cashShown = null; tell('A new auction is starting. You are still in.', 4000); return; }
  document.querySelector('dialog')?.close(); // the rules must never cover a turn
  if (b.phase === 'draw' && b.draw) buzz('start');
  if (b.phase === 'orders') buzz('start');
  if (b.phase === 'bid' && !B.insider) buzz('start');
  if (b.phase === 'sold') { if (B.iHigh) { buzz('bought'); flash('good'); burst({ y: 0.35, n: 50 }); } else if (B.mine && B.high) { buzz('win'); burst({ y: 0.35, n: 40, kind: 'coin' }); } else buzz('sold'); }
  if (b.phase === 'guess' && !B.insider) buzz('start');
  if (b.phase === 'result') { if (B.iHigh ? B.gain > 0 : B.win) { buzz('win'); flash('good'); burst({ y: 0.35, n: 90 }); burst({ y: 0.35, n: 30, kind: 'coin' }); } else if (B.iHigh && B.gain) { buzz('wrong'); flash('bad'); } }
  if (b.phase === 'finale' && b.rank === 1) { buzz('win'); burst({ y: 0.3, n: 160 }); setTimeout(() => burst({ y: 0.3, n: 60, kind: 'coin' }), 700); }
}
const RULES = [['draw', 'Draw', 'Your phone offers three secret ideas. Pick one and draw it. Tap "Show me how" to get an outline you can trace. No letters, no numbers, no telling. It does not have to be good.'], ['secret', 'Secret order', 'Your phone shows two wishes. Buy a painting that fits, and the museum pays $800 for the first wish and $500 for the second. Each wish pays once. Anything else pays $200. You get new wishes every round.'],
  ['bid', 'Bid', 'Every drawing is auctioned. The highest bid buys it. The artist keeps the money. Stop before it costs more than it pays.'],
  ['name', 'Name it', 'Pick the real title from four. The buyer is only paid for the right title. If you didn\'t buy it, the right title pays $50.'], ['crown', 'Win', 'You start with $1,000. The most money at the end wins.']];
function help() {
  const d = h('dialog', { onclose: () => d.remove(), 'aria-label': 'How to play' }, h('h2', {}, 'How to play'), RULES.map(([i, t, x]) => h('div', { class: 'rule' }, sign(i), h('p', {}, h('b', {}, t), x))), h('button', { onclick: () => d.close() }, 'Got it'));
  document.body.append(d); d.showModal();
}
async function poll() {
  const mine = me; // a phone that changes its name starts a new loop, and this one ends
  while (me === mine) {
    const e = epoch;
    // A slow answer from before a tap must not undo what the tap showed.
    try { const x = await api({ op: 'state', ...me }); if (e === epoch) take(x); }
    catch (err) { if (me !== mine) return; if (err.status === 401 || err.status === 404) { const c = err.status === 401 ? me.code : ''; store.del('me'); me = null; v = null; joinPage('Please join again.', c); return; } if (err.offline) tell(err.message); }
    await new Promise((r) => setTimeout(r, document.hidden ? 3000 : v?.phase === 'bid' ? 550 : v?.phase === 'finale' ? 2500 : 1000));
  }
}
// Gives up this phone's name, so the right one can be picked. Only before the show starts.
async function changeName() {
  const c = me.code; epoch++;
  try { await api({ op: 'leave', ...me }); } catch (e) { tell(e.message); return; }
  store.del('me'); store.del('name'); me = null; v = null; epoch++; joinPage('', c);
}
// When the page last moved. A tap that comes with a scroll is an accident.
let moved = 0; addEventListener('scroll', () => { moved = Date.now(); }, { passive: true });
function joinPage(msg = '', known = '') {
  shown = ''; const room = new URLSearchParams(location.search).get('room') || known;
  const code = h('input', { value: room.toUpperCase().slice(0, 4), maxlength: 4, autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', required: true });
  const name = h('input', { value: store.get('name') ?? '', maxlength: 14, autocomplete: 'given-name', required: true });
  const out = h('div', { role: 'status' }, msg), btn = h('button', {}, 'Join the auction'), list = h('div', { class: 'guests' }), sure = h('button', { type: 'button', hidden: true }), foot = h('div', { class: 'foot' }, out, sure);
  let busy = false;
  const go = async (who, reclaim) => {
    if (busy) return; busy = true;
    try { const r = await api({ op: 'join', code: code.value.trim(), name: who, reclaim }); me = { code: r.code, token: r.token }; store.set('me', me); store.set('name', who.trim()); stayAwake(); take(r.view); poll(); }
    catch (e) {
      if (e.message === 'NAME_TAKEN') { sure.hidden = true; out.replaceChildren(h('p', {}, `Someone is already playing as ${who.trim()}.`), h('button', { type: 'button', class: 'quiet', style: 'margin-top:10px', onclick: () => go(who, true) }, `I'm ${who.trim()}, let me back in`)); out.scrollIntoView({ block: 'nearest' }); }
      else out.textContent = e.message;
    }
    busy = false;
  };
  const typed = h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); go(name.value, false); } }, h('label', {}, 'Your first name', name), btn);
  const show = async () => {
    list.replaceChildren(); sure.hidden = true; typed.hidden = false; const c = code.value.trim(); if (c.length !== 4) return;
    let r; try { r = await api({ op: 'guests', code: c }); } catch (e) { out.textContent = e.message; return; }
    if (c !== code.value.trim() || !r.guests.length) return;
    out.textContent = msg; typed.hidden = true;
    // A tap on a name only marks it. The button at the bottom joins, so a slip while scrolling does no harm.
    const mark = (b) => { for (const x of list.children) x.setAttribute('aria-pressed', x === b); out.replaceChildren(); buzz('tap'); }, calm = (f) => () => { if (Date.now() - moved > 150) f(); };
    list.replaceChildren(...r.guests.map((g) => { const b = h('button', { type: 'button', 'aria-pressed': 'false', class: g.taken ? 'quiet taken' : 'quiet', onclick: calm(() => { mark(b); typed.hidden = true; sure.hidden = false; sure.textContent = `Join as ${g.name}`; sure.onclick = () => go(g.name, false); }) }, g.name); return b; }),
      h('button', { type: 'button', class: 'quiet', 'aria-pressed': 'false', onclick: calm(() => { mark(list.lastChild); sure.hidden = true; typed.hidden = false; name.focus(); }) }, 'Someone else'));
  };
  code.addEventListener('input', show);
  put(h('div', { class: 'mid joining' }, title(), room ? h('p', { class: 'dim' }, 'Tap your name.') : h('label', {}, 'Code on the TV', code), list, typed, foot,
    matchMedia('(pointer:fine)').matches && h('p', { class: 'dim c' }, 'Is this the computer for the TV? ', h('a', { href: '/tv', style: 'color:inherit;font-weight:700' }, 'Open the TV screen'))));
  if (room) { typed.hidden = true; show(); }
}
let cashShown = null;
// Tapping your own money shows everybody's.
function purses() {
  // After a sale the totals would show who the artist is, so they wait for the answer.
  if (['sold', 'guess', 'reveal'].includes(v.phase)) return tell('You can see this again after the answer. It would give the artist away.', 4000);
  const d = h('dialog', { onclose: () => d.remove(), 'aria-label': 'The money' }, h('h2', {}, 'The money'), h('div', { class: 'purses' }, [...v.players].sort((a, b) => b.cash - a.cash).map((p) => h('p', { class: p.id === v.me.id ? 'mine' : '' }, paddle(p.no), h('span', {}, p.id === v.me.id ? `${p.name} (you)` : p.name), h('b', {}, money(p.cash))))), h('button', { onclick: () => d.close() }, 'Close'));
  document.body.append(d); d.showModal(); d.scrollTop = 0;
}
function purse() {
  const b = h('button', { type: 'button', class: 'cash', 'aria-label': `You have ${money(v.me.cash)}. Show everybody's money.`, onclick: purses }, money(v.me.cash)), from = cashShown, to = v.me.cash; cashShown = to;
  if (from !== null && from !== to) { b.classList.add(to > from ? 'up' : 'down'); const t0 = performance.now(); (function f(t) { const p = Math.min(1, Math.max(0, (t - t0) / 900)); b.textContent = money(Math.round((from + (to - from) * p) / 10) * 10); if (p < 1) requestAnimationFrame(f); else b.textContent = money(to); })(t0); }
  return b;
}
const top = () => h('div', { class: 'top' }, paddle(v.me.no), h('span', {}, v.me.name), v.phase === 'reveal' ? '' : purse(), h('button', { class: 'quiet ask', 'aria-label': 'How to play', onclick: help }, '?'));
const bar = () => { const b = h('div', { class: 'bar' }, h('i')); b.dataset.total = Math.max(left(), 1); return b; };
setInterval(() => { const b = $('.bar'); if (b) { const s = left(); b.firstChild.style.transform = `scaleX(${Math.min(1, s / Math.max(+b.dataset.total, 9000))})`; b.classList.toggle('hot', s < 6000); } const t = $('#secs'); if (t) t.textContent = Math.min(Math.ceil(left() / 1000), 99); }, 100);
// The secret order: what the museum would pay this player for. It never says whether the painting on show fits, because that would be a hint.
const orderCard = (big) => v.order?.length > 0 && h('div', { class: `order ${big ? 'big' : ''}` }, h('b', {}, 'Your secret order'), v.order.map((o) => h('p', { class: o.done ? 'cross' : '' }, wishIcon(o.name), h('span', {}, o.name), h('i', {}, o.done ? 'Paid' : money(o.pay)))), h('p', { class: 'rest' }, wishIcon(), h('span', {}, 'Anything else'), h('i', {}, '$200')));
// A new order arrives in a sealed letter. A tap opens it, and it opens by itself for anybody who waits.
let opened = '';
function sealed() {
  const at = v.code + v.step, lid = h('button', { class: 'sealed', 'data-buzz': 1 }, letter(), h('span', {}, 'Tap to open your secret order')), box = h('div', { class: 'post' }, orderCard(true), opened !== at && lid); let going = false;
  const open = () => { if (going) return; going = true; opened = at; buzz('bid'); lid.classList.add('open'); setTimeout(() => lid.remove(), 900); };
  lid.addEventListener('click', open); if (opened !== at) setTimeout(() => { if (lid.isConnected) open(); }, 4500); return box;
}
const message = (big, small, icon = 'tv', tone = '') => h('div', { class: `mid card ${tone}` }, sign(icon), h('h1', {}, big), small && h('p', {}, small));
const muteText = () => (v.muted ? 'Turn the TV sound on' : 'Mute the TV');
// The first tap asks, and the second tap does it.
function startOver() {
  const b = h('button', { class: 'quiet over', onclick: () => {
    if (b.dataset.sure) { act('restart', { step: v.step }); return; }
    b.dataset.sure = 1; b.textContent = 'Sure? Tap again to start over'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start over'; }, 4000);
  } }, 'Start over'); return b;
}
function menu() {
  if (!v.me.lead) return null;
  const running = v.phase !== 'lobby';
  const d = h('details', { open: menuOpen, ontoggle: () => { menuOpen = d.open; } }, h('summary', {}, 'Host controls'),
    h('div', { class: 'pair' }, running && h('button', { class: 'quiet', onclick: () => act('pause') }, v.paused ? 'Resume' : 'Pause'), running && h('button', { class: 'quiet', onclick: () => act('skip', { step: v.step }) }, 'Skip ahead'),
      h('button', { class: 'quiet mute', onclick: () => act('mute', { on: !v.muted }) }, muteText()), running && startOver()));
  return d;
}

const easel = (o) => openEasel({ ...o, left, put, tell });
// A sheet to try the tools on while people arrive. Nothing on it is kept.
function pad() {
  guestMode = true; const leave = () => { guestMode = false; shown = ''; render(); };
  easel({ title: 'Practice sheet', id: 'pad' + v.code, outline: 'cat', parts: ['Crown', 'Sunglasses', 'Skateboard'], label: 'Done practicing', finish: async () => { setTimeout(leave); return true; } });
}
function guestEasel() {
  guestMode = true;
  const name = h('input', { maxlength: 14, 'aria-label': 'Little artist\'s name', placeholder: 'Little artist\'s name', value: v.guest ?? '' });
  easel({ title: 'A special guest artist', id: 'guest' + v.code, label: 'Send to the auction house', finish: async (k) => {
    if (!name.value.trim()) { tell('Please type the little artist\'s name.'); return false; }
    if (!k.length) { tell('The paper is still blank.'); return false; }
    const ok = await act('guest', { name: name.value, strokes: k }); if (ok) { guestMode = false; shown = ''; render(); } return ok;
  } });
  app.append(name, h('button', { class: 'quiet', onclick: () => { guestMode = false; shown = ''; render(); } }, 'Go back'));
}
async function gallery(box) {
  for (const g of v.gallery) {
    let k; try { k = (await api({ op: 'drawing', id: g.id, ...me })).strokes; } catch { continue; }
    box.append(h('div', { class: 'piece' }, picture(k), h('p', {}, h('b', {}, g.title), `By ${g.artist}. ${g.buyer ? `Sold to ${g.buyer} for ${money(g.price)}.` : 'Not sold.'}`)));
  }
}
// Tapping the big paddle makes it wave here, and on the TV.
let waved = 0;
function waver() {
  const p = paddle(v.me.no, 'hero'); p.addEventListener('click', () => { p.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(0)' }], 620); buzz('tap'); if (Date.now() - waved > 650) { waved = Date.now(); act('wave'); } }); return p;
}
function render() {
  const m = $('.mute'); if (m && m.lastChild) { const t = [...m.childNodes].find((n) => n.nodeType === 3); if (t && t.data !== muteText()) t.data = muteText(); }
  if (guestMode && v.phase === 'lobby') return; guestMode = false;
  const L = v.lot;
  // Only redraw when something this phone shows has changed.
  const key = JSON.stringify([v.phase, v.slide, v.tried?.includes(v.me.id), v.step, v.paused, v.me, v.phase === 'lobby' && [v.players.length, v.guest], v.draw?.done, v.draw?.phrase, L && [L.price, L.high, L.myGuess], v.order]);
  if (key === shown) return; shown = key;
  if (v.paused && v.phase !== 'draw') return put(top(), message('Paused', 'Back in a moment.'), menu() ?? '');
  const page = {
    lobby: () => [h('div', { class: 'mid' }, waver(), h('h1', { class: 'c' }, `Welcome, ${v.me.name}!`), h('p', { class: 'dim c' }, v.guest ? `${v.guest}'s artwork is ready for the auction.` : `You are paddle number ${v.me.no}. Watch the TV for the start.`),
      h('div', { class: 'new' }, letter(), h('div', {}, h('b', {}, 'New game: Secret Orders'), h('p', {}, 'Being first to $1,000 does not win. Your phone will tell you what to buy, and what it is worth to you.'))),
      v.me.lead && h('button', { disabled: v.players.length < 2, onclick: () => act('start') }, v.players.length < 2 ? 'Waiting for another player' : `Start with ${v.players.length} players`),
      h('button', { class: 'quiet', onclick: pad }, 'Try the drawing tools'),
      h('button', { class: 'quiet', onclick: help }, 'How to play'),
      h('button', { class: 'quiet', onclick: changeName }, `Not ${v.me.name}? Change name`),
      h('button', { class: 'quiet', onclick: guestEasel }, v.guest ? 'Redo the toddler\'s drawing' : 'Let a toddler draw one'))],
    intro: () => [lesson()],
    draw: () => (v.draw ? [message('Handed in!', 'Keep your idea secret. The auction starts when everyone is done.', 'secret')] : [message('Artists at work', 'You\'ll get ideas to draw in the next round. You can still bid in this one.', 'draw')]),
    orders: () => [h('div', { class: 'mid' }, h('h1', { class: 'c' }, v.round > 1 ? 'Your new wishes' : 'Your two wishes'), sealed(), h('p', { class: 'c' }, 'Buy a painting that fits, name it, and the museum pays you this much. Each wish pays once.'), h('p', { class: 'dim c' }, `${v.guest && v.round === 1 ? `${v.guest}'s drawing fits every wish. ` : ''}Keep your list to yourself.`))],
    show: () => [message(L.insider ? 'This one is yours' : 'Eyes on the TV', L.insider ? 'Keep a straight face. You get the money if it sells.' : 'A new work is coming up. Is it on your list?', L.insider ? 'secret' : 'tv'), orderCard()],
    bid: () => bidPage(L),
    sold: () => [message(L.iHigh ? 'You bought it!' : L.high ? `Sold to ${L.high}` : 'No bids', L.iHigh ? `You paid ${money(L.price)}. Now name it right, so that the museum pays you.` : L.mine && L.high ? `You earned ${money(L.price)}. Say nothing.` : 'Next, guess the title.', L.mine && L.high ? 'money' : 'gavel', L.iHigh ? 'good' : ''), orderCard()],
    guess: () => (L.insider ? [message('This one is yours', 'Enjoy watching them guess.', 'secret')] : [h('div', { class: 'task' }, sign('name'), h('h2', {}, L.iHigh ? 'Name it right to get paid' : 'Guess the title to win $50')), bar(),
      h('div', { class: 'opts' }, L.options.map((o, i) => h('button', { class: L.myGuess === i ? 'on' : '', 'aria-pressed': L.myGuess === i, onclick: () => act('guess', { choice: i }) }, h('b', {}, 'ABCD'[i]), h('span', {}, o)))), h('p', { class: 'dim' }, L.myGuess == null ? 'What do you think the picture on the TV shows?' : 'Saved. You can still change it.')]),
    reveal: () => [message('Eyes on the TV', 'Here comes the answer.')],
    result: () => [message(L.iHigh && L.win ? (L.gain > 0 ? `You made ${money(L.gain)}` : L.gain ? `You lost ${money(-L.gain)}` : 'You broke even') : L.win ? `You won ${money(L.win)}` : L.insider ? 'Your secret is out' : L.myGuess == null ? 'No guess this time' : 'Not this time', `It was "${L.options[L.answer]}", by ${L.artist}.${L.iHigh ? ` You paid ${money(L.price)}, and ${!L.win ? 'got nothing back' : L.wish ? `your wish "${L.wish}" paid ${money(L.win)}` : `got ${money(L.win)}, because it filled no wish`}.` : ''} You now have ${money(v.me.cash)}.`, L.win ? 'money' : L.insider ? 'secret' : 'name', (L.iHigh ? L.gain > 0 : L.win) ? 'good' : L.iHigh && L.gain ? 'bad' : ''), orderCard()],
    standings: () => [message(`You have ${money(v.me.cash)}`, `You are number ${v.players.filter((p) => p.cash > v.me.cash).length + 1} of ${v.players.length}. The next round starts soon.`, 'money')],
  };
  if (v.phase === 'draw' && v.draw?.choices) return put(top(), ...ideas(v.draw), menu() ?? '');
  if (v.phase === 'draw' && v.draw && !v.draw.done) {
    if ($('main canvas')?.dataset.id === v.draw.id) return;
    easel({ title: v.draw.phrase, id: v.draw.id, outline: v.draw.guide, parts: v.draw.parts, timed: true, label: 'Hand it in', save: (k) => api({ op: 'draw', ...me, strokes: k }), finish: async (k) => act('draw', { strokes: k, done: true }) });
    $('main canvas').dataset.id = v.draw.id; const m = menu(); if (m) app.append(m); return;
  }
  if (v.phase === 'finale') {
    const box = h('div', { style: 'display:grid;gap:18px' });
    put(top(), sign(v.rank === 1 ? 'crown' : 'money', 'big'), h('h1', {}, v.rank === 1 ? 'You won!' : `You finished number ${v.rank}`), h('p', { class: 'dim' }, 'Here is everything sold tonight.'), v.me.lead && startOver(), box, h('button', { class: 'quiet', onclick: () => { store.del('me'); location.href = '/'; } }, 'Join another auction'));
    gallery(box); return;
  }
  put(top(), ...page[v.phase](), menu() ?? '');
}
// Three ideas to choose from. After half a minute the phone picks one, so nobody runs out of drawing time.
function ideas(d) {
  let sent = false; const pick = (n) => { if (sent) return; sent = true; act('pick', { choice: n }).then((ok) => { if (!ok) { sent = false; shown = ''; } }); };
  const list = h('div', { class: 'ideas' }, d.choices.map((t, n) => h('button', { onclick: () => pick(n) }, t)));
  setTimeout(() => { if (list.isConnected && !v.paused && !sent) { tell('We picked one for you.'); pick(Math.floor(Math.random() * d.choices.length)); } }, 30000);
  return [h('div', { class: 'mid' }, h('h1', { class: 'c' }, 'Pick one to draw'), h('p', { class: 'dim c' }, 'Only you can see these. Choose the one that makes you smile.'), list, h('p', { class: 'dim c' }, 'It does not have to be good. You can trace an outline if you like.'))];
}
// During the rules, each phone shows the same step as the TV. The last step is a free practice bid.
function lesson() {
  const n = v.slide ?? 0;
  if (n === 0) return message('Eyes on the TV', 'Here is how to play. The most money at the end wins.');
  if (n === 5) return h('div', { class: 'mid card' }, h('h1', {}, 'Ways to get rich'), h('ul', {}, ['Sell your drawing', 'Buy what is on your list', 'Guess the others: $50 each'].map((x) => h('li', {}, x))));
  if (n < 5) { const [i, t, x] = [null, ['draw', '1. Draw', `You will see three secret ideas here. Pick your favorite, like "${EXAMPLE.title}", and draw it. You can trace an outline, and there are stickers to help.`], ['secret', '2. Secret order', 'Two wishes will appear here. They pay $800 and $500. Anything else pays $200.'], ['bid', '3. Bid', 'Prices will appear here. Tap one to bid. The artist gets the money.'], ['name', '4. Name it', 'Four titles will appear here. Tap the real one. The buyer is only paid for the right one.']][n]; return message(t, x, i); }
  if (v.tried?.includes(v.me.id)) return h('div', { class: 'mid card good' }, paddle(v.me.no, 'hero up'), h('h1', {}, 'Your paddle is up!'), h('p', {}, 'That is how you bid. The auction starts in a moment.'));
  return h('div', { class: 'mid' }, h('h1', { class: 'c' }, 'Your turn!'), h('p', { class: 'dim c' }, 'Tap to raise your paddle. This one is free.'), h('button', { class: 'giant', 'data-buzz': 1, onclick: () => { buzz('bid'); act('try'); } }, 'Bid $50'));
}
function bidPage(L) {
  if (L.insider) return [message(L.high ? `${money(L.price)} so far` : 'This one is yours', 'Keep a straight face. The money is yours if it sells.', 'secret'), bar()];
  const steps = L.price ? [50, 100, 200].map((x) => L.price + x) : [50, 100, 200];
  const high = L.high && v.players.find((p) => p.name === L.high);
  return [h('div', { class: `mid bidding ${L.iHigh ? 'lead' : ''}` }, h('div', { class: 'holder' }, high && paddle(high.no), h('p', {}, L.high ? (L.iHigh ? 'You have the top bid!' : `${L.high} has the top bid`) : 'No bids yet. Be brave.')), h('p', { class: 'price' }, L.price ? money(L.price) : '$0'), bar(),
    h('div', { class: 'bids' }, steps.map((n) => { const b = h('button', { disabled: L.iHigh || n > v.me.cash, 'data-buzz': 1, 'aria-label': `Bid ${n} dollars`, onclick: () => { if (b.disabled) return; b.disabled = true; buzz('bid'); act('bid', { amount: n }).then((ok) => { if (!ok) shown = ''; }); } }, h('small', {}, 'Bid'), money(n)); return b; })),
    orderCard() || h('p', { class: 'dim c' }, 'Anything you buy pays $200.'))];
}
if (me && (!new URLSearchParams(location.search).get('room') || new URLSearchParams(location.search).get('room') === me.code)) { stayAwake(); api({ op: 'state', ...me }).then((x) => { take(x); poll(); }).catch((e) => { if (e.offline) { tell(e.message, 6000); setTimeout(() => location.reload(), 4000); } else { store.del('me'); me = null; joinPage(); } }); }
else { me = null; joinPage(); }
