import { api, $, h, money, store, picture, stayAwake } from './common.js';
import * as S from './sound.js';
import { title, paddle, lights, auctioneer, sign, heart, hearts, EXAMPLE } from './art.js';
import { burst, snow } from './fx.js';
import { wake } from './alive.js';
import * as eggs from './eggs.js';

const scene = $('#scene'), cap = $('#caption'), note = $('#note');
let me = store.get('tv'), v = null, offset = 0, playing = -1, run = 0, script = {}, joined = new Set(), begun = false;
const send = (op, more = {}) => api({ op, ...me, ...more }).then(take);
const now = () => (v?.paused ? v.now : Date.now() + offset);
const left = () => Math.max(0, (v.deadline ?? 0) - now());
const put = (...k) => scene.replaceChildren(...k);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Picks a version of a line. Every version is used once before any comes back, even across shows on this Mac. Newer ones tend to come first.
function pick(kind) {
  const all = Object.keys(script).filter((k) => k.startsWith(kind) && /^\d*$/.test(k.slice(kind.length))), bags = store.get('bags2') ?? {}, last = bags[kind + '-last'];
  let bag = (bags[kind] ?? []).filter((k) => all.includes(k));
  if (!bag.length) { bag = all.map((k, i) => [Math.random() + i / all.length, k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (bag.length > 1 && bag.at(-1) === last) bag.reverse(); }
  const k = bag.pop(); bags[kind] = bag; bags[kind + '-last'] = k; store.set('bags2', bags); return k;
}
const say = (t) => { cap.textContent = t; cap.classList.toggle('empty', !t); cap.classList.toggle('long', t?.length > 105); };
const again = (el, c) => { el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };
const host = $('#host'), man = auctioneer(); host.append(man); $('#stage').prepend(lights(7));
const bang = () => { S.fx.gavel(); again(man, 'bang'); again($('#stage'), 'shake'); };
const mood = (m) => { man.dataset.mood = m ?? ''; };
let actor = man; // whose mouth is moving: the auctioneer, or a painting
(function talk() { const n = S.level().toFixed(2); actor.style.setProperty('--open', n); if (actor !== man) man.style.setProperty('--open', 0); requestAnimationFrame(talk); })();
// Poke the auctioneer often enough, and his hat has had enough.
let pokes = 0; host.addEventListener('click', () => {
  if (!begun || !v) return; again(man, 'poked'); pokes++;
  const n = Math.min(5, Math.ceil(pokes / 2)); if ((n === 5 || !S.speaking()) && ['lobby', 'draw'].includes(v.phase) && !v.paused) { const id = run; line('poke' + n, () => id === run); if (n === 5) { pokes = 0; again(man, 'hatless'); S.fx.whoosh(); } }
});
let shredded = false; // at most one painting destroys itself in each show
const noOf = (name) => v.players.find((p) => p.name === name)?.no ?? 1;

// The 3D gallery behind the page. The G key or the start-screen button swaps it for the simple flat look at any time.
let gal = null, saying = '', look = store.get('look') ?? (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'flat' : '3d'); const asked = new URLSearchParams(location.search).get('look');
const deep = () => look === '3d' && gal; if (asked) look = asked === 'flat' ? 'flat' : '3d';
async function setLook(to, why = '') {
  look = to;
  if (to === '3d' && !gal) {
    try { gal = (await import('./gallery.js')).openGallery(document.body, { mouth: () => (actor === man ? 0 : S.level()), sound: S.fx, force: asked === '3d', tooSlow: () => setLook('flat', 'Switched to the simple look, to keep things smooth.') }); }
    catch (e) { console.warn(e); look = 'flat'; why = 'This browser cannot show the 3D gallery.'; }
  }
  gal?.sleep(look !== '3d'); document.body.classList.toggle('g3', look === '3d');
  if (why) { saying = note.textContent = why; note.hidden = false; setTimeout(() => { saying = ''; note.hidden = true; }, 5000); }
  if (deep() && v) { hangPast(); if (v.lot) gal.at(v.lot.i, art.strokes, v.lot.n, ['show', 'love', 'bid'].includes(v.phase) ? undefined : v.lot.price); else gal.go(v.phase === 'standings' ? 'wall' : v.past?.length ? 'roam' : 'lobby', (v.past?.length || 1) - 1); }
  live?.();
}
const flipLook = () => { const to = look === '3d' ? 'flat' : '3d'; store.set('look', to); return setLook(to); };
const hangPast = () => { if (deep() && v.past) gal.past(v.past, (id) => api({ op: 'drawing', id, ...me }).then((r) => r.strokes)); };
const hold = () => { if (deep()) gal.at(v.lot.i, art.strokes, v.lot.n, v.lot.price); };
const badge = (p, cls = '') => h('span', { class: `badge ${cls}` }, paddle(p.no), h('span', {}, p.name));
const firstLot = () => v.round === 1 && v.lot.n === 1;
const tip = (t) => firstLot() && h('p', { class: 'tip' }, t);

// The button here, the M key and the host's phone all switch the sound off and on.
let quiet = false, muteTap = 0; const muteBtn = $('#mute');
function showMute(on) { quiet = on; S.mute(on); muteBtn.setAttribute('aria-pressed', on); $('span', muteBtn).textContent = on ? 'Muted' : 'Mute'; }
function flipMute() { muteTap = Date.now(); showMute(!quiet); muteBtn.blur(); send('mute', { on: quiet }).catch(() => {}); }
muteBtn.addEventListener('click', flipMute);
// Music has its own switch, so the voice can carry on without it. This Mac remembers the choice.
let tunes = store.get('music') !== 'off'; S.allowMusic(tunes);
function flipMusic() { tunes = !tunes; store.set('music', tunes ? 'on' : 'off'); S.allowMusic(tunes); live?.(); }

// Back to the start screen with the same guests. The first press asks, and the second press does it.
const overBtn = $('#over'); let sure = 0;
const calm = () => { sure = 0; overBtn.textContent = 'Start over'; delete overBtn.dataset.sure; };
function startOver() {
  overBtn.blur(); if (!v || v.phase === 'lobby') return;
  if (sure) { clearTimeout(sure); calm(); send('restart', { step: v.step }).catch(() => {}); return; }
  overBtn.textContent = 'Sure? Press again'; overBtn.dataset.sure = 1; sure = setTimeout(calm, 4000);
}
overBtn.addEventListener('click', startOver);

function take(x) {
  if (v && x.code === v.code && x.step < v.step) return v; // a slow answer from before the last change
  if (Date.now() - muteTap > 2500 && !!x.muted !== quiet) showMute(!!x.muted); // an answer from before the tap must not undo it
  v = x; offset = x.paused ? 0 : x.now - Date.now(); note.hidden = !saying; hangPast();
  $('#paused').hidden = !x.paused; document.body.classList.toggle('running', x.phase !== 'lobby'); overBtn.hidden = x.phase === 'lobby';
  if (x.step !== playing && !x.paused) { playing = x.step; S.hush(); mood(); snow(['lobby', 'standings', 'finale'].includes(x.phase)); const id = ++run; (scenes[x.phase] ?? (() => {}))(() => id === run); }
  live?.();
  return x;
}
let live = null;
async function poll() {
  for (;;) {
    try { if (me && begun) await send('state'); }
    catch (e) {
      if (e.status === 404 || e.status === 401) { store.del('tv'); location.reload(); return; }
      note.textContent = 'Connection lost. Trying again.'; note.hidden = false;
    }
    await wait(v?.phase === 'bid' ? 400 : 700);
  }
}
// Speak a recorded line, or a live one. The words are always shown too, and a failed clip never stops the show.
async function line(key, ok) {
  if (!ok()) return;
  const words = script[key] ?? '', c = await S.clip(key).catch(() => null); if (!ok()) return;
  // Long lines are shown a sentence or two at a time, roughly in step with the voice.
  const parts = []; for (const x of words.match(/[^.!?]+[.!?]+["']?\s*/g) ?? [words]) { if (parts.length && (parts.at(-1) + x).length <= 100) parts[parts.length - 1] += x; else parts.push(x); }
  const secs = c?.duration ?? 1.5 + words.length * 0.055; let sofar = 0;
  parts.forEach((x, i) => { if (i) setTimeout(() => { if (ok() && !v.paused) say(x.trim()); }, (sofar / words.length) * secs * 1000); sofar += x.length; }); say(parts[0].trim());
  try { if (!c) throw new Error('no clip'); await S.play(c); } catch { await wait(1500 + (script[key]?.length ?? 0) * 55); }
  while (v.paused && ok()) await wait(300);
}
const liveClip = (kind) => fetch('/api/game', { method: 'POST', body: JSON.stringify({ op: 'voice', kind, ...me }), signal: AbortSignal.timeout(9000) })
  .then((r) => { if (!r.ok) throw new Error('voice'); return r.arrayBuffer(); }).then(S.decode).catch(() => null);
async function next(ok) {
  while (ok()) {
    const step = v.step;
    try { await send('advance', { step }); } catch { /* the poll shows the warning */ }
    if (!ok() || v.step !== step) return;
    await wait(400);
  }
}
const bar = () => h('div', { class: 'bar' }, h('i'));
function runBar(el, total, ok) {
  let last = 99;
  (function f() {
    if (!ok()) return;
    const s = left(); el.firstChild.style.transform = `scaleX(${Math.min(1, s / total)})`; el.classList.toggle('hot', s < 6000);
    const n = Math.ceil(s / 1000); if (n < last && n <= 5 && n > 0 && !v.paused) S.fx.tick(); last = n;
    requestAnimationFrame(f);
  })();
}
let art = { id: null, strokes: [] };
async function work(ms = 0, curtain = false) {
  const id = v.lot?.id; // gone if the host skipped ahead while this scene was waiting
  if (id && art.id !== id) {
    for (let i = 0; i < 4; i++) { try { art = { id, strokes: (await api({ op: 'drawing', id, ...me })).strokes }; break; } catch { await wait(500); } }
  }
  return framed(picture(art.id === id ? art.strokes : [], ms, curtain ? 1500 : 0), v.lot && `Lot ${v.lot.n}`, curtain, true);
}
// A `real` picture is replaced by the oil painting when the 3D gallery is on.
const framed = (pic, tag, curtain, real) => h('div', { class: real ? 'hang real' : 'hang' }, h('div', { class: 'frame' }, pic, curtain && h('div', { class: 'curtain' }, h('i'), h('i'))), h('div', { class: 'lamp' }), tag && h('div', { class: 'tag' }, tag));
// The painting comes to life: its frame grows eyes and a jaw, and it says something in its own voice. The drawing stays clear.
async function chat(f, kind, ok) {
  if (!v.lot?.voice || !ok()) return;
  const key = pick(kind + v.lot.voice), words = script[key], rate = v.lot.rate; if (!words) return;
  const c = await S.clip(key).catch(() => null); if (!ok()) return;
  const side = f.parentElement && $('.side', f.parentElement), done = wake(f, v.lot.voice), bubble = h('p', { class: 'bubble', 'aria-live': 'polite' }, words.trim());
  say(''); side?.append(bubble); f.classList.add('talking'); f.parentElement?.classList.add('hush'); actor = f; if (deep()) gal.talk(true, v.lot.voice); S.fx.wake(); mood('keen');
  await wait(450); if (ok()) { if (c) await S.play(c, rate); else await wait(1500 + words.length * 55); }
  while (v.paused && ok()) await wait(300);
  if (ok()) await wait(350);
  if (actor === f) actor = man;
  gal?.talk(false);
  done(); bubble.remove(); f.classList.remove('talking'); f.parentElement?.classList.remove('hush'); if (ok()) mood();
}
const lotno = () => h('p', { class: 'lotno' }, `Round ${v.round} of ${v.rounds}. Lot ${v.lot.n} of ${v.lot.of}.`);
const board = () => { const p = [...v.players].sort((a, b) => b.cash - a.cash); return h('div', { class: 'board' }, p.map((x) => h('div', { class: x.cash === p[0].cash ? 'top' : '', style: `--w:${Math.max(4, x.cash / Math.max(p[0].cash, 1) * 100)}%` }, paddle(x.no), h('span', {}, x.name), h('b', {}, money(x.cash))))); };

// The B key shows everybody's money for a while. Never between a sale and the answer, when the totals would show who the artist is.
function flipBoard() {
  const old = document.querySelector('#money'); if (old) { old.remove(); return; }
  if (!v || !v.players.length || ['lobby', 'sold', 'guess', 'reveal', 'hearts', 'standings', 'finale'].includes(v.phase)) return;
  const at = v.step, t0 = Date.now(), box = h('div', { id: 'money' }, h('h2', {}, 'The money right now'), board()); document.body.append(box);
  const t = setInterval(() => { if (!box.isConnected || v?.step !== at || Date.now() - t0 > 10000) { clearInterval(t); box.remove(); } }, 100);
}

// Saved groups of guests, so the same names can be tapped at every party. They are kept with the game, and never in its code.
async function guestLists() {
  if (document.querySelector('dialog[open]')) return;
  const d = h('dialog', { 'aria-label': 'Guest lists', onclose: () => d.remove() }), msg = h('p', { role: 'status' });
  const act = (f) => async (e) => { e?.preventDefault(); msg.textContent = ''; try { await f(); } catch (x) { msg.textContent = x.message; } };
  const use = (id) => act(async () => { await send('group-use', { id }); store.set('group', id); d.close(); });
  const edit = (g) => {
    const here = v.players.filter((p) => !p.bot).map((p) => p.name), name = h('input', { value: g?.name ?? '', maxlength: 30, placeholder: 'Christmas family', required: true }), who = h('textarea', { rows: 6, placeholder: 'One name on each line', required: true });
    who.value = (g?.guests ?? here).join('\n'); let sure = false;
    const save = act(async () => { await send('group-save', { id: g?.id, name: name.value, guests: who.value }); store.set('group', (await api({ op: 'groups', ...me })).using); d.close(); });
    const drop = h('button', { type: 'button', class: 'quiet', onclick: act(async () => { if (!sure) { sure = true; drop.textContent = 'Sure? Press again'; return; } await send('group-delete', { id: g.id }); if (store.get('group') === g.id) store.del('group'); await lists(); }) }, 'Delete');
    d.replaceChildren(h('h2', {}, g ? 'Change this group' : 'New group'), h('form', { onsubmit: save }, h('label', {}, 'Name of the group', name), h('label', {}, 'Guests, one on each line', who), h('div', { class: 'row' }, h('button', {}, 'Save and use'), g && drop, h('button', { type: 'button', class: 'quiet', onclick: act(lists) }, 'Back'))), msg); name.focus();
  };
  const lists = async () => {
    const r = await api({ op: 'groups', ...me }), row = (id, name, n, g) => h('div', { class: 'row' }, h('button', { class: 'quiet', 'aria-pressed': String(r.using === id), onclick: use(id) }, h('b', {}, name), h('span', {}, n)), g && h('button', { class: 'quiet', 'aria-label': `Change ${name}`, onclick: () => edit(g) }, 'Change'));
    const count = (n) => (n === 1 ? '1 guest' : `${n} guests`);
    d.replaceChildren(h('h2', {}, 'Who is playing?'), h('div', { class: 'groups' }, r.groups.map((g) => row(g.id, g.name, count(g.guests.length), g)), row(null, 'Usual list', r.usual ? count(r.usual) : 'Guests type their names')), h('div', { class: 'row' }, h('button', { onclick: () => edit() }, 'New group'), h('button', { class: 'quiet', onclick: () => d.close() }, 'Close')), msg);
  };
  try { await lists(); document.body.append(d); d.showModal(); } catch (e) { note.textContent = e.message; note.hidden = false; }
}

const scenes = {
  lobby(ok) {
    const waves = {}; shredded = false; pokes = 0; { const d = new Date(); if (d.getMonth() === 11 && [24, 25].includes(d.getDate())) (async () => { await wait(20000); while (ok()) { eggs.sled(); await wait(150000); } })(); }
    art = { id: null, strokes: [] }; reveal = joke = null; gal?.clear(); if (deep()) gal.go('lobby'); S.music('lobby'); // after a restart, the walls are bare again
    const url = `${location.origin}/?room=${v.code}`, q = qrcode(0, 'M'); q.addData(url); q.make();
    const qr = h('div', { class: 'qr' }); qr.innerHTML = q.createSvgTag({ scalable: true, margin: 0 });
    const names = h('div', { class: 'names' }), go = h('button', { onclick: () => begin() }, 'Start the auction'), msg = h('span', { class: 'lotno' });
    const begin = () => send('start').catch((e) => { msg.textContent = e.message; });
    const teaser = h('button', { class: 'quiet', title: 'Jokes about how people play', onclick: () => send('options', { teasing: !v.teasing }).catch(() => {}) }, 'Teasing on');
    const talker = h('button', { class: 'quiet', title: 'Paintings come to life and beg to be bought', onclick: () => send('options', { talking: !v.talking }).catch(() => {}) }, 'Talking art on');
    const tuner = h('button', { class: 'quiet', title: 'Background music. The J key plays another tune', onclick: () => flipMusic() }, 'Music on');
    const ruler = h('button', { class: 'quiet', title: 'Explain the game before the first drawing', onclick: () => send('options', { rules: !v.rules }).catch(() => {}) }, 'Rules on');
    const viewer = h('button', { class: 'quiet', title: 'Turn this off if the picture stutters (G key)', onclick: () => flipLook() }, '3D gallery on');
    const paints = [], choice = (key, vals, unit) => { const b = vals.map((n) => h('button', { class: 'quiet', 'aria-label': `${n} ${unit}`, onclick: () => send('options', { [key]: n }).catch(() => {}) }, n)); paints.push(() => b.forEach((x, i) => x.setAttribute('aria-pressed', v[key] === vals[i]))); return h('div', { class: 'row' }, b, h('span', { class: 'lotno' }, unit)); };
    put(h('div', { class: 'lobby' }, h('div', {}, qr, h('p', { class: 'code', style: 'text-align:center;margin-top:calc(1.4*var(--u))' }, v.code)),
      h('div', {}, title(), h('p', { style: 'margin-top:calc(1.2*var(--u));color:var(--dim)' }, `Point your phone's camera at the square. Or go to ${location.host} and type ${v.code}.`),
        names, h('div', { style: 'display:grid;gap:calc(1.6*var(--u))' }, h('div', { class: 'row', style: 'gap:calc(3.5*var(--u))' }, choice('rounds', [1, 2, 3], 'rounds'), choice('drawSecs', [75, 90, 120], 'seconds to draw')),
          h('div', { class: 'row' }, go, h('button', { class: 'quiet', onclick: () => line('check', () => v.phase === 'lobby') }, 'Sound check'), h('button', { class: 'quiet', onclick: () => send('practice').catch((e) => { msg.textContent = e.message; }) }, 'Practice alone'), ruler, tuner, teaser, talker, viewer, msg)))));
    paints.push(() => { tuner.textContent = `Music ${tunes ? 'on' : 'off'}`; tuner.setAttribute('aria-pressed', tunes); ruler.textContent = `Rules ${v.rules ? 'on' : 'off'}`; ruler.setAttribute('aria-pressed', v.rules); teaser.textContent = `Teasing ${v.teasing ? 'on' : 'off'}`; teaser.setAttribute('aria-pressed', v.teasing); talker.textContent = `Talking art ${v.talking ? 'on' : 'off'}`; talker.setAttribute('aria-pressed', v.talking); viewer.textContent = `3D gallery ${look === '3d' ? 'on' : 'off'}`; viewer.setAttribute('aria-pressed', look === '3d'); });
    // While people arrive, the auctioneer's caption walks through the rules without the voice.
    const hints = ['Tonight: draw something badly, then sell it to your family.', '1. Your phone offers three silly ideas. Pick one and draw it.', '2. Everybody secretly gives each drawing one to five hearts.', '3. Bid on the drawings the family will love. Every heart pays the buyer $200.', '4. If your own drawing is sold, you keep the money.', 'Most money at the end wins. A full demonstration comes first.'];
    (async () => { for (let i = 0; ok(); i++) { if (!S.speaking()) say(hints[i % hints.length]); await wait(5500); } })();
    live = () => {
      if (!ok()) return; paints.forEach((f) => f());
      for (const p of v.players) if (!joined.has(p.id)) { joined.add(p.id); S.fx.join(); const hi = eggs.greeting(p.name); if (hi && !p.bot) { say(hi); if (/santa/i.test(p.name)) eggs.sled(); } }
      const key = JSON.stringify([v.players.map((p) => p.id), v.guest, v.group]); if (names.dataset.k !== key) { names.dataset.k = key; names.classList.toggle('many', v.players.length > 5);
      names.replaceChildren(h('button', { class: 'list', title: 'Choose, add or change a saved group of guests', onclick: guestLists }, v.group ? `Guest list: ${v.group}` : 'Guest list'), ...v.players.map((p) => h('button', { title: 'Click to remove', class: 'badge', 'data-id': p.id, onclick: () => send('remove', { id: p.id }).catch(() => {}) }, paddle(p.no), h('span', {}, p.name))),
        ...(v.guest ? [h('span', { class: 'done' }, `Special guest: ${v.guest.name}`)] : [])); }
      go.disabled = v.players.length < 2;
      for (const [id, n] of Object.entries(v.waves ?? {})) if (waves[id] !== n) { const e = names.querySelector(`[data-id="${id}"]`); if (waves[id] !== undefined || n === 1) if (e) { again(e, 'waving'); S.fx.tick(); } waves[id] = n; }
      msg.textContent = v.solo ? 'Now join with your phone. Practice starts by itself.' : [4, 5].includes(v.players.length) && v.rounds < 3 ? `With ${v.players.length} players, 3 rounds is best.` : '';
    };
  },
  // The rules, shown with a worked example. Phones follow along, slide by slide.
  async intro(ok) {
    live = null; S.music(false); bang(); await wait(600);
    const sound = (at, f) => (secs) => setTimeout(() => { if (ok() && !v.paused) f(); }, at * secs * 1000);
    const at = (n, el, how = 'fade') => { el.classList.add(how); el.style.setProperty('--at', n); return el; };
    const step = (n, icon, title) => h('div', { class: 'step' }, h('b', {}, n), sign(icon), h('h2', {}, title));
    const cat = (ms = 0) => picture(EXAMPLE.strokes, ms, ms ? 6200 : 0);
    const FROSTY = { no: 4, name: 'Frosty' }, RUDOLPH = { no: 1, name: 'Rudolph' }, ELF = { no: 2, name: 'Elf' };
    const bidRow = (n, p, amount) => at(n, h('div', { class: 'bidrow' }, paddle(p.no), h('span', {}, p.name), h('b', {}, money(amount))), 'rise');
    const slides = [
      () => [h('div', { class: 'center' }, title(), at(0.36, h('h2', { class: 'goal' }, 'Finish with the most money')), at(0.6, h('p', { class: 'purse' }, sign('money'), 'Everyone starts with $1,000')),
        h('div', { class: 'trio' }, at(0.76, h('div', {}, sign('draw'), '1. Draw')), at(0.82, h('div', {}, sign('love'), '2. Hearts')), at(0.88, h('div', {}, sign('bid'), '3. Bid')), at(0.94, h('div', {}, sign('name'), '4. Name it'))))],
      () => [h('div', { class: 'demo' }, h('div', { class: 'phone' }, h('small', {}, 'Pick one to draw'), h('div', { class: 'offers' }, ['Pig on stilts', EXAMPLE.title, 'Clock with feet'].map((t) => at(0.12, h('span', { class: t === EXAMPLE.title ? 'mine' : '' }, t)))), h('div', { class: 'paper' }, cat(6000))),
        h('div', { class: 'side' }, step(1, 'draw', 'Pick an idea and draw it'), at(0.3, h('p', { class: 'fact' }, `You get ${v.drawSecs} seconds.`)), at(0.52, h('p', { class: 'fact' }, 'No letters. No numbers.')), at(0.62, h('p', { class: 'fact' }, 'Don\'t tell anyone what it is.')), at(0.74, h('p', { class: 'fact soft' }, 'Can\'t draw? Perfect. Your phone has stickers to help.'))))],
      () => [h('div', { class: 'lot demo' }, framed(cat(), 'Example'), h('div', { class: 'side' }, step(2, 'love', 'Give it hearts'), at(0.12, h('p', { class: 'fact' }, 'One to five, on your phone, in secret.')), at(0.42, h('p', { class: 'fact soft' }, 'Did it make you smile? Be generous.')), at(0.56, h('p', { class: 'fact' }, 'The average is its score:')), at(0.6, hearts(4, 'big')), at(0.74, h('p', { class: 'fact win' }, 'Every heart pays the buyer $200.')))), sound(0.6, S.fx.bid), sound(0.76, S.fx.coins)],
      () => [h('div', { class: 'lot demo' }, framed(cat(), 'Example'), h('div', { class: 'side' }, step(3, 'bid', 'Buy what they will love'), at(0.24, h('p', { class: 'fact soft' }, 'How many hearts did everybody else give?')), h('div', { class: 'bidrows' }, bidRow(0.4, ELF, 350), bidRow(0.48, RUDOLPH, 400), bidRow(0.55, ELF, 450), bidRow(0.62, RUDOLPH, 500)),
        at(0.8, h('p', { class: 'fact win' }, paddle(FROSTY.no), 'Frosty drew it, so Frosty gets the $500.')))), sound(0.4, S.fx.bid), sound(0.48, S.fx.bid), sound(0.55, S.fx.bid), sound(0.62, S.fx.bid), sound(0.7, bang), sound(0.82, S.fx.coins)],
      () => [h('div', { class: 'lot demo' }, framed(cat(), 'Sold for $500'), h('div', { class: 'side' }, step(4, 'name', 'Name it, then count'), h('div', { class: 'opts' }, EXAMPLE.options.map((o, i) => h('div', { class: o === EXAMPLE.title ? 'answer' : 'other' }, h('b', {}, 'ABCD'[i]), o))),
        at(0.5, h('p', { class: 'fact' }, 'The right title: $200')), at(0.66, h('p', { class: 'fact' }, hearts(4), ' $800')), at(0.84, h('p', { class: 'fact win' }, paddle(RUDOLPH.no), 'Paid $500, gets $1,000. Rudolph is $500 ahead!')))), sound(0.42, () => { S.fx.right(); burst({ x: 0.75, y: 0.5, n: 70 }); }), sound(0.66, S.fx.bid), sound(0.86, S.fx.coins)],
      () => [h('div', { class: 'ways' }, h('h2', {}, 'Three ways to get rich'), h('div', {}, at(0.18, h('div', { class: 'way' }, sign('draw'), h('h3', {}, 'Sell your drawing'), h('p', {}, 'You keep the whole price.')), 'rise'),
        at(0.4, h('div', { class: 'way' }, sign('love'), h('h3', {}, 'Buy what they love'), h('p', {}, 'Pay less than its hearts are worth.')), 'rise'),
        at(0.72, h('div', { class: 'way' }, sign('name'), h('h3', {}, 'Name the others'), h('p', {}, 'Every right title pays $50.')), 'rise'))), sound(0.18, S.fx.bid), sound(0.4, S.fx.bid), sound(0.72, S.fx.bid)],
    ];
    const tell = (n) => send('slide', { step: v.step, n }).catch(() => {});
    const keys = ['intro1', 'intro2', 'introh', 'intro3', 'intro4', 'intro5'];
    for (let i = 0; i < slides.length && ok(); i++) {
      const secs = (await S.clip(keys[i]).catch(() => null))?.duration ?? 11; if (!ok()) return;
      const [el, ...sounds] = slides[i](); el.style.setProperty('--t', secs + 's'); put(el); tell(i); sounds.forEach((f) => f(secs));
      await line(keys[i], ok); await wait(900);
    }
    if (!ok()) return;
    // The practice bid. It shows that every phone works, and it waits for people to find the button.
    const crowd = h('div', { class: 'crowd' }), count = h('p', { class: 'fact' }); let seen = '', had = 0;
    put(h('div', { class: 'center' }, h('h1', {}, 'Your turn!'), h('h2', { class: 'goal' }, 'Tap the gold button on your phone'), crowd, count));
    const raised = () => v.tried?.length ?? 0;
    live = () => {
      if (!ok()) return; const k = JSON.stringify([v.tried, v.players.length]); if (k === seen) return; seen = k;
      crowd.replaceChildren(...v.players.map((p) => badge(p, v.tried?.includes(p.id) ? 'up' : 'down'))); count.textContent = `${raised()} of ${v.players.length} paddles are up`;
      if (raised() > had) S.fx.bid(); had = raised();
    }; await tell(slides.length); live();
    line('intro6', ok); let waited = 0, nudged = false; const all = () => raised() >= v.players.length;
    while (ok() && !all() && waited < 45000) { await wait(200); if (!v.paused) waited += 200; if (waited > 20000 && !nudged) { nudged = true; line('nudge', ok); } }
    if (!ok()) return; await wait(500); S.fx.right(); burst({ y: 0.45, n: 130 }); await line('ready', ok); if (ok()) next(ok);
  },
  async draw(ok) {
    if (deep()) gal.go(v.past?.length ? 'roam' : 'lobby', (v.past?.length || 1) - 1);
    if (Math.random() < 0.6) setTimeout(() => { if (ok() && !v.paused) eggs.elf(); }, 25000 + Math.random() * 25000);
    art = { id: null, strokes: [] };
    const clock = h('p', { class: 'clock' }), dial = h('div', { class: 'dial' }, clock), names = h('div', { class: 'crowd' });
    put(h('div', { class: 'drawing' }, dial, h('div', { class: 'side' }, h('p', { class: 'lotno' }, `Round ${v.round} of ${v.rounds}`), h('h1', {}, 'Draw!'), h('p', { class: 'fact' }, 'Pick an idea on your phone, then draw it.'), h('p', { class: 'fact' }, 'No letters. No numbers. No telling.')), names));
    let seen = '';
    live = () => { const k = JSON.stringify(v.drawn); if (!ok() || k === seen) return; seen = k; names.replaceChildren(...v.drawn.map((d) => badge({ no: noOf(d.name), name: d.name }, d.done ? 'up' : 'down'))); }; live();
    const secs = () => Math.ceil(left() / 1000);
    const timer = setInterval(() => { if (!ok()) return clearInterval(timer); clock.textContent = Math.min(secs(), v.drawSecs); dial.style.setProperty('--p', Math.min(1, left() / 1000 / v.drawSecs)); dial.classList.toggle('hot', secs() <= 10); }, 100);
    const all = () => v.drawn.every((d) => d.done);
    await line(pick(v.round === 1 ? 'first' : v.round === v.rounds ? 'last' : 'again'), ok); if (!ok()) return; S.music('draw'); say('Shh. Artists at work.'); let half = false;
    while (ok() && secs() > 11 && !all()) {
      if (!half && !v.paused && secs() <= v.drawSecs / 2 && secs() > 20) { half = true; await line(pick('mid'), ok); if (ok()) say('Shh. Artists at work.'); }
      await wait(150);
    }
    if (ok() && !all()) await line(pick('ten'), ok);
    while (ok() && secs() > 0 && !all()) await wait(100);
    if (!ok()) return; S.music(false); bang(); await line(pick(all() && secs() > 3 ? 'early' : 'pencils'), ok); if (ok()) next(ok);
  },
  async show(ok) {
    live = null; S.music(false); say('');
    const f = await work(5200, true); if (!ok()) return; S.fx.whoosh();
    put(h('div', { class: 'lot' }, f, h('div', { class: 'side fade' }, lotno(), h('h2', {}, 'Title unknown'), h('p', { style: 'color:var(--dim)' }, 'By an artist in this very room'), tip('Does it make you smile? Give it hearts on your phone.'))));
    const painted = deep() ? gal.show(v.lot.i, art.strokes, v.lot.n) : null;
    await wait(2600); if (!ok()) return; await line(art.strokes.length ? v.lot.patter : pick('blank'), ok); if (painted) await Promise.race([painted, wait(6000)]); await chat(f, art.strokes.length ? 'plea' : 'blank', ok);
    if (ok() && v.lot.voice) { if (firstLot()) await line('talks1', ok); else if (Math.random() < 0.35) await line(pick('hush'), ok); }
    if (ok()) next(ok);
  },
  // Everybody gives the painting one to five hearts. Many have done it already, while the painting was talking.
  async love(ok) {
    const f = await work(); if (!ok()) return; const n = h('p', { class: 'lotno' }), b = bar(), row = hearts(0, 'big ask'), all = () => v.lot.voted >= v.lot.voters; let had = v.lot.voted;
    put(h('div', { class: 'lot' }, f, h('div', { class: 'side' }, lotno(), h('h2', {}, 'How much do you like it?'), row, h('p', { class: 'fact' }, 'Give it hearts on your phone.'), b, n, tip('It is secret. Every heart in the average pays the buyer $200.'))));
    if (deep()) gal.at(v.lot.i, art.strokes, v.lot.n); runBar(b, 15000, ok); live = () => { if (!ok()) return; n.textContent = `${v.lot.voted} of ${v.lot.voters} have voted`; if (v.lot.voted > had) { had = v.lot.voted; S.fx.bid(); } }; live();
    const t0 = Date.now(); if (!all()) line(pick('vote'), ok); else say('The hearts are in!');
    while (ok() && ((left() > 0 && !all()) || (S.speaking() && Date.now() - t0 < 7000))) await wait(120);
    if (ok()) { await line(pick('open'), ok); if (ok()) next(ok); }
  },
  async bid(ok) {
    const f = await work(); if (!ok()) return;
    const price = h('p', { class: 'price' }, '$50'), who = h('p', { class: 'who' }, 'Who will start?'), b = bar(), trail = h('div', { class: 'trail' }), call = h('p', { class: 'call' });
    put(h('div', { class: 'lot' }, f, h('div', { class: 'side' }, lotno(), price, who, b, call, trail, tip('Will the family love it? Every heart pays the buyer $200.'))));
    if (deep()) gal.at(v.lot.i, art.strokes, v.lot.n); say('Bid on your phones!'); runBar(b, 24000, ok);
    let bids = 0, quiet = 0, called = 0, asked = false, cost = 0; const seen = []; // `seen` lists who made the last few bids
    live = () => {
      if (!ok() || v.lot.bids === bids) return;
      const saved = called, leap = cost && v.lot.price - cost >= 200, four = [...seen.slice(-3), v.lot.high], duel = four.length === 4 && four[0] === four[2] && four[1] === four[3] && four[0] !== four[1];
      bids = v.lot.bids; called = 0; cost = v.lot.price; seen.push(v.lot.high); if (deep()) gal.heat(v.lot.price); call.textContent = ''; price.textContent = money(v.lot.price); who.replaceChildren(paddle(noOf(v.lot.high), 'raise'), h('span', {}, v.lot.high));
      again(price, 'pop'); S.fx.bid(); mood('keen'); trail.prepend(h('span', {}, paddle(noOf(v.lot.high)), money(v.lot.price))); while (trail.children.length > 4) trail.lastChild.remove(); say(`${v.lot.high} bids ${money(v.lot.price)}!`);
      // What the auctioneer says depends on the bid: a late rescue, a big jump, two rivals, a high price, or anything at all.
      const kind = saved ? 'save' : leap ? 'leap' : duel ? 'duel' : cost >= 600 ? 'high' : 'quip';
      if (saved ? left() > 6500 : left() > 8500 && Date.now() > quiet && !S.speaking() && (bids === 1 || Math.random() < (kind === 'quip' ? 0.5 : 0.75))) { quiet = Date.now() + 5000; line(pick(kind), () => ok() && left() > (saved ? 5500 : 7000)); }
    }; live();
    while (ok() && left() > 0) {
      if (!v.paused && !bids && !asked && left() < 13000 && left() > 6000 && !S.speaking()) { asked = true; line(pick('still'), () => ok() && !bids); }
      if (!v.paused && bids && left() < 4600 && called === 0) { called = 1; call.textContent = 'Going once...'; line(pick('once'), ok); }
      if (!v.paused && bids && left() < 2300 && called === 1) { called = 2; call.textContent = 'Going twice...'; line(pick('twice'), ok); }
      await wait(80);
    }
    if (ok()) next(ok);
  },
  async sold(ok) {
    const f = await work(); if (!ok()) return; bang();
    const got = v.lot.high; f.append(h('div', { class: 'stamp' }, got ? 'Sold' : 'No bids')); if (got) { S.fx.coins(); burst({ x: 0.33, y: 0.45, n: 60, kind: 'coin' }); } else mood('sad');
    put(h('div', { class: 'lot' }, f, h('div', { class: 'side fade' }, lotno(), h('h1', {}, got ? 'Sold!' : 'No bids'), got && h('p', { class: 'price' }, money(v.lot.price)), h('p', { class: 'who' }, got ? [paddle(noOf(got), 'raise'), h('span', {}, `to ${got}`)] : 'Straight to the gift shop'), got && tip('The money goes to the mystery artist.'))));
    if (deep()) { gal.at(v.lot.i, art.strokes, v.lot.n); gal.sold(v.lot.i, got ? v.lot.price : 0); }
    if (got) {
      const c = liveClip('sold'); await wait(350); await line(pick('sold'), ok); const b = await c; if (!ok()) return;
      say(v.lot.call ?? `To ${got}, for ${v.lot.price} dollars!`); if (b) await S.play(b); else await wait(1600);
    } else await line(pick('pass'), ok);
    if (ok() && got && v.lot.price >= 750 && !shredded) {
      shredded = true; S.fx.wrong(); mood('sad'); const fix = eggs.shred(f); if (deep()) gal.shred(true);
      await wait(900); await line('shred1', ok); await wait(1200); fix(); gal?.shred(false); mood(); if (ok()) { S.fx.wake(); await line('shred2', ok); }
    }
    // The painting always has something to say about a very high price, or none. Otherwise it speaks up about half the time.
    if (!ok()) return; const p = v.lot.price, feels = !got ? 'none' : p >= 600 ? 'dear' : p <= 200 ? 'cheap' : 'fine'; if (ok() && (feels === 'none' || feels === 'dear' || Math.random() < 0.5)) { await wait(250); await chat(f, feels, ok); }
    await wait(500); if (ok()) next(ok);
  },
  async guess(ok) {
    reveal = liveClip('reveal');
    const f = await work(); if (!ok()) return; const b = bar(), n = h('p', { class: 'lotno' });
    put(h('div', { class: 'lot ask' }, f, h('div', { class: 'side' }, h('h2', {}, v.lot.high ? `${v.lot.high}, what did you buy?` : 'What is it?'), h('div', { class: 'opts' }, v.lot.options.map((o, i) => h('div', {}, h('b', {}, 'ABCD'[i]), o))), b, n, tip(v.lot.high ? 'The right title pays the buyer $200, and everybody else $50.' : 'Nobody bought it, but the right title still pays $50.'))));
    hold(); runBar(b, 22000, ok); live = () => { if (ok()) n.textContent = `${v.lot.guessed} of ${v.lot.guessers} have guessed`; }; live();
    if (v.lot.high) await line(pick('guess'), ok); if (ok()) say('Choose the title on your phone.');
    const all = () => v.lot.guessed >= v.lot.guessers;
    while (ok() && left() > 0 && !all()) await wait(120);
    if (ok()) { await wait(all() ? 300 : 1100); next(ok); }
  },
  async reveal(ok) {
    joke = v.lot.tease ? liveClip('tease') : null;
    live = null; const c = await Promise.race([reveal ?? liveClip('reveal'), wait(3500).then(() => null)]); reveal = null;
    const f = await work(); if (!ok()) return; f.classList.add('spot'); S.fx.roll(1.6);
    const t = h('h2', { class: 'hide' }, v.lot.title), a = h('p', { class: 'who hide', style: 'margin-top:calc(1.2*var(--u))' }, v.lot.artist);
    put(h('div', { class: 'lot' }, f, h('div', { class: 'plaque' }, h('small', { style: 'margin:0 0 calc(.6*var(--u))' }, 'This work is called'), t, h('small', {}, 'And the artist is'), a))); hold();
    const maker = v.players.find((p) => p.name === v.lot.artist); if (maker) a.prepend(paddle(maker.no));
    const showIt = (e) => { if (ok()) { e.classList.remove('hide'); e.classList.add('fade'); } }, d = c ? c.duration * 1000 : 5000;
    say(`${v.lot.unveil ?? 'This work is called'}...`); setTimeout(() => { showIt(t); if (ok()) burst({ x: 0.75, y: 0.4, n: 50, power: 0.7 }); }, d * 0.3); setTimeout(() => { showIt(a); if (ok()) say(`${v.lot.title}, by ${v.lot.artist}.`); }, d * 0.82);
    if (c) await S.play(c); else await wait(d); await wait(500);
    if (ok() && v.lot.high) { if (!v.lot.buyerRight) { S.fx.wrong(); mood('sad'); await line(pick('wrong'), ok); } else if (Math.random() < 0.3) await line(pick('right'), ok); }
    if (ok()) next(ok);
  },
  // The hearts are counted out loud, one at a time, while the money climbs.
  async hearts(ok) {
    live = null; const f = await work(); if (!ok()) return; const L = v.lot, row = hearts(0, 'big'), sum = h('p', { class: 'price' }, '$0');
    put(h('div', { class: 'lot' }, f, h('div', { class: 'side fade' }, h('h2', {}, 'How much did you love it?'), row, sum, tip('The average of everybody\'s hearts. Each one pays $200.')))); hold(); say('Count the hearts!'); mood('keen'); S.fx.roll(1); await wait(1100);
    for (let n = 0; n < L.score && ok(); n++) { const now = Math.min(n + 1, L.score); row.children[n].replaceWith(heart(now - n)); again(row.children[n], 'beat'); sum.textContent = money(now * 200); again(sum, 'pop'); S.fx.heart(n); await wait(560 + 130 * n); }
    if (!ok()) return; if (L.score >= 3.5) { S.fx.clap(1.4); burst({ x: 0.72, y: 0.45, n: L.score * 22 }); } await wait(350);
    await line(pick(L.score >= 4.5 ? 'adored' : L.score >= 3.5 ? 'liked' : L.score >= 2.5 ? 'mild' : 'chilly'), ok); await wait(300); if (ok()) next(ok);
  },
  async result(ok) {
    live = null; const f = await work(); if (!ok()) return; const L = v.lot, side = L.wins.filter((w) => w.name !== L.high), sum = (a, n, x = '') => h('p', { class: x }, h('span', {}, a), h('b', {}, `${n < 0 ? '-' : '+'}${money(Math.abs(n))}`));
    put(h('div', { class: 'lot told' }, f, h('div', { class: 'side fade' }, h('div', {}, h('h2', {}, L.title), h('p', { style: 'color:var(--dim)' }, `by ${L.artist}`)),
      L.high ? h('p', { class: `who verdict ${L.gain > 0 ? 'yes' : L.gain < 0 ? 'no' : ''}` }, paddle(noOf(L.high)), h('span', {}, L.gain > 0 ? `${L.high} gains ${money(L.gain)}!` : L.gain ? `${L.high} loses ${money(-L.gain)}` : `${L.high} breaks even`)) : h('p', { class: 'who verdict' }, h('span', {}, `It was worth ${money(L.pay)}, and nobody bought it!`)),
      L.high ? h('div', { class: 'sums' }, sum(hearts(L.score), L.pay), sum(L.buyerRight ? 'The right title' : 'The wrong title', L.buyerRight ? 200 : 0), sum(`${L.high} paid`, -L.price)) : hearts(L.score),
      side.length ? h('div', {}, h('p', {}, `Named it, and ${side.length > 1 ? '$50 richer' : 'wins $50'}:`), h('div', { class: `crowd small ${side.length > 11 ? 'tiny' : ''}` }, side.map((w) => paddle(noOf(w.name))))) : h('p', {}, L.high ? 'Nobody else named it.' : 'Nobody named it.')))); hold(); if (deep()) { gal.label(L.i, L.title, `By ${L.artist}`, L.price); if (L.gain > 0) gal.cheer(L.i); }
    if (L.high) {
      if (L.gain > 0) { S.fx.right(); burst({ x: 0.72, y: 0.4, n: 70, power: 1.2 }); burst({ x: 0.72, y: 0.4, n: 24, kind: 'coin', power: 1.2 }); mood('keen'); } else if (L.gain) { S.fx.wrong(); mood('sad'); } await wait(L.gain > 0 ? 500 : 900);
      if (!L.tease || Math.abs(L.gain) >= 350 || Math.random() < 0.3) await line(pick(L.gain < 0 ? 'over' : !L.gain ? 'even' : L.gain >= 350 && Math.random() < 0.6 ? 'steal' : 'gain'), ok); // one comment is enough when a joke is coming
    } else await line(pick('house'), ok);
    if (ok() && L.tease) { // a joke about what just happened in the game
      const c = await Promise.race([joke ?? liveClip('tease'), wait(3000).then(() => null)]); joke = null; if (!ok()) return; await wait(350); if (!ok()) return;
      say(L.tease); mood('keen'); store.set('heard', [...(store.get('heard') ?? []).filter((x) => x !== L.teaseId), L.teaseId].slice(-400)); if (c) await S.play(c); else await wait(1500 + L.tease.length * 55);
      while (v.paused && ok()) await wait(300);
    }
    await wait(1800); if (ok()) next(ok);
  },
  async standings(ok) { live = null; if (deep()) gal.go('wall', v.past.length - 1); put(h('div', { class: 'split fade' }, h('h1', {}, 'The money so far'), board())); await line(pick('standings'), ok); await wait(6000); if (ok()) next(ok); },
  async finale(ok) {
    live = null; bang(); put(h('div', { class: 'center' }, sign('gavel', 'big'), h('h1', {}, 'The auction is closed'))); const c = liveClip('final');
    const trip = deep() ? gal.sweep(v.past.length - 1) : null; if (trip) setTimeout(() => { if (ok()) put(); }, 2600); // step aside while the camera passes every painting
    await Promise.all([line(pick('finale'), ok), trip && Promise.race([trip, wait(20000)])]); if (!ok()) return;
    const top = Math.max(...v.players.map((p) => p.cash)), w = v.players.filter((p) => p.cash === top).map((p) => p.name).join(' and ');
    const champs = v.players.filter((p) => p.cash === top); S.fx.roll(trip ? 3 : 1.5); await (trip && deep() ? Promise.all([Promise.race([gal.leave(), wait(7000)]), wait(3000)]) : wait(1500)); if (!ok()) return;
    put(h('div', { class: 'champ' }, h('div', { class: 'rays' }), h('div', { class: 'center' }, sign('crown', 'big'), h('h2', {}, champs.length > 1 ? 'Tonight\'s champions' : 'Tonight\'s champion'), h('h1', { style: `font-size:calc(${Math.min(11, 130 / w.length)}*var(--u))` }, w), h('p', { class: 'price' }, money(top))))); if (trip && deep()) { $('.champ').classList.add('sky'); gal.write(w, $('.champ h1')); }
    (async () => { for (let i = 0; i < 6 && ok(); i++) { burst({ x: [0.2, 0.8, 0.5][i % 3], y: 0.35, n: 90 }); if (i % 2) burst({ y: 0.3, n: 30, kind: 'coin' }); await wait(1300); } })(); say(`${w}, with ${money(top)}!`);
    S.fx.right(); const b = await c; if (b) await S.play(b); await wait(trip ? 4500 : 2500); if (!ok()) return; if (deep()) gal.unwrite();
    const awards = () => h('div', { class: 'end fade' }, board(), h('div', { class: 'awards' }, v.awards.map((a) => h('div', { class: 'plaque' }, h('b', {}, `${a.title}: ${a.name}`), h('span', {}, a.note))), v.guest && h('div', { class: 'plaque' }, h('b', {}, `${v.guest.name} earned ${money(v.guest.cash)}`), h('span', {}, 'Youngest artist in the house'))));
    put(awards()); await line(pick('bye'), ok); S.music('end'); say('The full gallery is on your phone.');
    const pics = []; for (const [n, g] of v.gallery.entries()) { // `n` is its place on the wall. The list itself is replaced each time the show is refreshed.
      try { pics.push([g, (await api({ op: 'drawing', id: g.id, ...me })).strokes, n]); } catch { /* skip one */ }
    }
    await wait(9000);
    for (let i = 0; ok(); i = (i + 1) % (pics.length + 1)) {
      if (i === pics.length) { put(awards()); if (deep()) gal.go('lobby'); }
      else { const [g, k, n] = pics[i]; put(h('div', { class: 'lot fade' }, framed(picture(k), null, false, true), h('div', { class: 'plaque' }, h('h2', {}, g.title), h('small', {}, `By ${g.artist}. ${g.buyer ? `Sold to ${g.buyer} for ${money(g.price)}.` : 'Not sold.'}`)))); if (deep()) { gal.at(n, k, n + 1, g.price); gal.label(n, g.title, `By ${g.artist}`, g.price); } }
      await wait(6000);
    }
  },
};
let reveal = null, joke = null;

async function open() {
  await S.unlock(); stayAwake(); document.documentElement.requestFullscreen?.().catch(() => {});
  script = await (await fetch('/voice/manifest.json')).json();
  begun = true; muteBtn.hidden = false; await send('state'); poll();
  const keys = Object.keys(script); for (let i = 0; i < keys.length; i += 6) await S.preload(keys.slice(i, i + 6));
}
function door() {
  const msg = h('p', { role: 'status' }), pw = h('input', { type: 'password', 'aria-label': 'Host password', placeholder: 'Host password', autocomplete: 'current-password' });
  const make = async (e) => { e?.preventDefault(); msg.textContent = 'Opening the doors...'; try { const r = await api({ op: 'create', passcode: pw.value, group: store.get('group'), heard: store.get('heard') ?? [] }); store.set('pass', pw.value); me = { code: r.code, host: r.host }; store.set('tv', me); await open(); } catch (x) { msg.textContent = x.message; } };
  pw.value = store.get('pass') ?? '';
  put(h('div', { class: 'center' }, title(), h('p', {}, 'This page is for the TV. Check that this Mac\'s sound is going to the TV before you start.'),
    me && h('button', { onclick: () => open().catch((x) => { store.del('tv'); me = null; door(); }) }, `Go back to auction ${me.code}`),
    h('form', { class: 'row', onsubmit: make }, pw, h('button', { class: me ? 'quiet' : '' }, 'Start a new auction')), msg));
}
addEventListener('keydown', (e) => {
  if (!begun || !v || /INPUT|TEXTAREA/.test(e.target.tagName) || document.querySelector('dialog[open]') || e.repeat) return;
  if (e.key === 'p') send('pause').then(() => { if (v.paused) S.hush(); }).catch(() => {});
  if (e.key === 'ArrowRight') send('skip', { step: v.step }).catch(() => {});
  if (e.key === 'm') flipMute();
  if (e.key === 'g') flipLook();
  if (e.key === 'n') startOver();
  if (e.key === 'b') flipBoard();
  if (e.key === 'j') S.nextTune();
  if (e.key === 'u') flipMusic();
  eggs.type(e.key, { holly: () => { for (let i = 0; i < 9; i++) setTimeout(() => burst({ x: Math.random(), y: 0.05 + 0.2 * Math.random(), n: 45 }), i * 260); } });
});
say(''); door(); if (look === '3d') setLook('3d');
