import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../lib/game.js';
import { LOTS, GUEST_LOT, WISHES } from '../lib/lots.js';
import { fillAt, STICKERS, bake } from '../public/pen.js';
import { tidy, neaten } from '../public/neat.js';
import { guide, GUIDES } from '../public/guides.js';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { CAST, CAST_LINES, ASIDES } from '../lib/cast.js';
import { LINES, caption } from '../lib/script.js';
import { LOOKS } from '../public/alive.js';
import { makeHandler } from '../lib/handler.js';
import { memoryStore } from '../lib/store.js';

const recorded = readdirSync(new URL('../public/voice/', import.meta.url)).some((f) => f.endsWith('.mp3')); // a fresh copy of the game comes without recordings
const show = (n = 4, opt = {}) => {
  const s = G.newRoom(); const ps = Array.from({ length: n }, (_, i) => G.join(s, 'P' + 'abcdefghijklmnop'[i]));
  if (opt.guest) G.setGuest(s, ps[0].id, 'Tiny');
  G.options(s, { rounds: opt.rounds ?? 1 }); G.start(s); G.advance(s, s.step, 0); return { s, ps };
};
const toBid = (s, now = 0) => { if (s.phase === 'draw') G.advance(s, s.step, now, true); if (s.phase === 'orders') G.advance(s, s.step, now); G.advance(s, s.step, now); assert.equal(s.phase, 'bid'); };
const bidder = (s, ps, not = []) => ps.find((p) => p.id !== G.lot(s).artist && p.id !== G.lot(s).insider && !not.includes(p));

test('every phrase has three different decoys and patter that does not give the title away', () => {
  for (const l of [...LOTS, GUEST_LOT]) {
    assert.equal(new Set([l.t, ...l.d]).size, 4, l.t);
    const said = l.p.toLowerCase().match(/[a-z]+/g), dull = new Set(['the', 'a', 'in', 'on', 'of', 'for', 'to', 'at', 'with', 'who', 'too', 'up', 'as', 'from', 'by', 'artist', 'most', 'made']);
    for (const w of l.t.toLowerCase().match(/[a-z]+/g)) if (!dull.has(w)) assert.ok(!said.includes(w), `${l.t}: patter says "${w}"`);
  }
  assert.equal(LOTS.length, 93); const titles = LOTS.map((l) => l.t.toLowerCase()); assert.equal(new Set(titles).size, 93);
  for (const l of LOTS) { assert.ok(l.t.length <= 30, l.t); for (const d of l.d) assert.ok(!titles.includes(d.toLowerCase()), `${d} is a real title too`); }
});
test('names: cleaned, no duplicates, reclaim returns the same player', () => {
  const s = G.newRoom(); const a = G.join(s, '  Holly <b> ');
  assert.equal(a.name, 'Holly b'); assert.throws(() => G.join(s, 'holly B'), /NAME_TAKEN/);
  assert.equal(G.join(s, 'holly b', true), a); assert.throws(() => G.join(s, '!!!'), /type your name/);
});
test('each artist gets a different phrase, and phrases do not repeat between rounds', () => {
  const { s } = show(10, { rounds: 3 });
  for (let i = 0; i < 900 && s.phase !== 'finale'; i++) G.advance(s, s.step, 0, true);
  assert.equal(s.phase, 'finale'); assert.equal(s.lots.length, 30); assert.equal(new Set(s.lots.map((l) => l.phrase)).size, 30);
});
test('drawing waits for everyone or the clock', () => {
  const { s, ps } = show(3); const t = s.deadline;
  assert.equal(G.advance(s, s.step, t), false);
  ps.forEach((p) => { G.choose(s, p.id, 0); G.drawingDone(s, p.id); }); assert.equal(G.advance(s, s.step, 1), true); assert.equal(s.phase, 'orders');
});
test('a repeated advance does nothing', () => {
  const { s } = show(3); const step = s.step; assert.ok(G.advance(s, step, 1e9)); assert.equal(G.advance(s, step, 1e9), false);
});
test('bidding rules and the late-bid extension', () => {
  const { s, ps } = show(4); toBid(s); const l = G.lot(s), end = s.deadline;
  const art = ps.find((p) => p.id === l.artist), x = bidder(s, ps), y = bidder(s, ps, [x]);
  assert.throws(() => G.bid(s, art.id, 50, 1), /know this one/);
  assert.throws(() => G.bid(s, x.id, 75, 1), /valid/); assert.throws(() => G.bid(s, x.id, -50, 1), /valid/); assert.throws(() => G.bid(s, x.id, '50', 1), /valid/);
  G.bid(s, x.id, 100, 1); assert.equal(s.deadline, end);
  assert.throws(() => G.bid(s, x.id, 150, 1), /already/); assert.throws(() => G.bid(s, y.id, 100, 1), /beat you/);
  y.cash = 120; assert.throws(() => G.bid(s, y.id, 150, 1), /that much money/); y.cash = 1000;
  G.bid(s, y.id, 150, end - 100); assert.equal(s.deadline, end - 100 + 9000);
  assert.throws(() => G.bid(s, x.id, 200, s.deadline + 1), /Too late/);
});
test('money: buyer pays artist, the museum pays for the wish, others win 50', () => {
  const { s, ps } = show(4); toBid(s); const l = G.lot(s), art = ps.find((p) => p.id === l.artist), x = bidder(s, ps), y = bidder(s, ps, [x]), z = bidder(s, ps, [x, y]); s.orders[x.id] = [{ w: LOTS[l.phrase].w[0], pay: 800, done: false }];
  G.bid(s, x.id, 300, 1); G.advance(s, s.step, 1e6);
  assert.equal(x.cash, 700); assert.equal(art.cash, 1300);
  G.advance(s, s.step, 1e6); const right = l.options.indexOf(LOTS[l.phrase].t);
  G.guess(s, x.id, right, 1e6); G.guess(s, y.id, right, 1e6); G.guess(s, z.id, (right + 1) % 4, 1e6);
  assert.throws(() => G.guess(s, art.id, 0, 1e6), /know this one/);
  assert.ok(G.advance(s, s.step, 1e6)); assert.equal(x.cash, 1500); assert.equal(y.cash, 1050); assert.equal(z.cash, 1000);
});
test('phones never see the answer, the artist or the phrase early', () => {
  const { s, ps } = show(4); const other = (l) => ps.find((p) => p.id !== l.artist);
  for (let i = 0; i < 9; i++) {
    const l = G.lot(s), v = JSON.stringify(G.playerView(s, other(l).id, 0));
    if (['show', 'bid', 'sold'].includes(s.phase)) assert.ok(!v.includes(LOTS[l.phrase].t));
    if (['show', 'bid', 'sold', 'guess', 'reveal'].includes(s.phase)) { assert.ok(!v.includes('"answer"')); assert.ok(!v.includes('"artist"')); assert.ok(!v.includes(l.artist + '","artist')); }
    assert.ok(!v.includes(s.host)); assert.ok(ps.every((p) => !v.includes(p.token)));
    G.advance(s, s.step, 0, true);
  }
});
test('toddler lot comes last in round one, and the helper cannot bid on it', () => {
  const { s, ps } = show(3, { guest: true }); assert.equal(s.lots.length, 4); assert.equal(s.lots[3].phrase, 'guest');
  while (s.cur < 3 || s.phase !== 'bid') G.advance(s, s.step, 0, true);
  assert.throws(() => G.bid(s, ps[0].id, 50, 1), /know this one/); G.bid(s, ps[1].id, 50, 1); G.advance(s, s.step, 1, true); assert.equal(s.guest.cash, 50);
});
test('pause freezes the clock', () => {
  const { s, ps } = show(3); toBid(s, 0); const end = s.deadline; G.pause(s, 1000);
  assert.throws(() => G.bid(s, bidder(s, ps).id, 50, 1500), /closed/); assert.equal(G.advance(s, s.step, 1e9), false);
  G.pause(s, 61000); assert.equal(s.deadline, end + 60000);
});
test('late joiner can bid at once and draws in the next round', () => {
  const { s } = show(3, { rounds: 2 }); toBid(s); const n = G.join(s, 'Latecomer'); assert.equal(G.playerView(s, n.id, 0).phase, 'bid'); G.bid(s, n.id, 50, 1);
  while (s.round === 1) G.advance(s, s.step, 1, true); assert.equal(G.roundLots(s).length, 4);
});
test('voice lines only exist at the right moment', () => {
  const { s, ps } = show(3); assert.equal(G.voiceText(s, 'final'), null); toBid(s); assert.equal(G.voiceText(s, 'reveal'), null);
  G.bid(s, bidder(s, ps).id, 100, 1); G.advance(s, s.step, 1, true); assert.match(G.voiceText(s, 'sold'), /P\w\b.*100 dollars!$|100 dollars.*P\w!$/); assert.equal(G.hostView(s, 0).lot.call, G.voiceText(s, 'sold'));
  while (s.phase !== 'finale') G.advance(s, s.step, 1, true); assert.match(G.voiceText(s, 'final'), /champion/); assert.ok(G.awards(s).length);
});
test('drawings are checked', () => {
  assert.throws(() => G.checkStrokes([{ c: 'url(x)', w: 5, p: [1, 2] }])); assert.throws(() => G.checkStrokes([{ c: '#000000', w: 5, p: [1, null] }]));
  assert.deepEqual(G.checkStrokes([{ c: '#000000', w: 5, p: [-4, 2000] }]), [{ c: '#000000', w: 5, p: [-4, 1500] }]);
  assert.deepEqual(G.checkStrokes([{ c: '#000000', w: 5, p: [1, 2, 3, 4], f: 1, h: [[5, 6]], evil: 1 }]), [{ c: '#000000', w: 5, p: [1, 2, 3, 4], f: 1, h: [[5, 6]] }]);
  assert.throws(() => G.checkStrokes([{ c: '#000000', w: 5, p: [1, 2], f: 1, h: ['x'] }])); assert.throws(() => G.checkStrokes([{ c: '#000000', w: 5 }])); assert.throws(() => G.checkStrokes([null]));
});
test('eleven players over three rounds never run out of phrases, and money only comes from prizes and grants', () => {
  const { s, ps } = show(11, { rounds: 3, guest: true });
  for (let i = 0; i < 2000 && s.phase !== 'finale'; i++) {
    if (s.phase === 'bid') { const x = bidder(s, ps.filter((p) => p.cash >= 50)); if (x) G.bid(s, x.id, 50, 1); }
    if (s.phase === 'guess') for (const p of ps) if (p.id !== G.lot(s).artist && p.id !== G.lot(s).insider) G.guess(s, p.id, 0, 1);
    G.advance(s, s.step, 1, true); assert.ok(ps.every((p) => p.cash >= 0));
  }
  assert.equal(s.lots.length, 34); assert.equal(new Set(s.lots.map((l) => l.phrase)).size, 34); assert.equal(G.hostView(s, 1).gallery.length, 34);
});
test('one person can play a whole show with pretend guests', () => {
  const s = G.newRoom(); G.addBots(s); G.addBots(s); const me = G.join(s, 'Solo'); assert.equal(s.players.length, 4); assert.equal(s.rounds, 1);
  assert.equal(G.playerView(s, me.id, 0).me.lead, true); G.start(s); G.advance(s, s.step, 0); assert.equal(G.botDrawings(s).length, 3);
  let now = 0, bids = 0, waits = 0;
  while (s.phase !== 'finale' && waits++ < 5000) {
    now += 400; G.botDrawings(s).forEach((l) => G.drawingDone(s, l.artist)); G.drawingDone(s, me.id);
    const l = G.lot(s), before = l?.bids; G.botTurn(s, now); if (l) bids += l.bids - before;
    if (s.phase === 'guess' && l.artist !== me.id && !(me.id in l.guesses)) G.guess(s, me.id, 0, now);
    G.advance(s, s.step, now);
  }
  assert.equal(s.phase, 'finale'); assert.ok(bids > 0); assert.ok(s.lots.every((l) => l.price <= 450)); assert.ok(s.players.every((p) => p.cash >= 0));
});
test('the rules: phones follow the slides, and everyone gets one practice bid', () => {
  const s = G.newRoom(), a = G.join(s, 'Ann'), b = G.join(s, 'Bob'); assert.deepEqual([a.no, b.no], [1, 2]);
  G.remove(s, a.id); assert.equal(G.join(s, 'Cat').no, 1); G.start(s); assert.throws(() => G.practiceBid(s, b.id), /over/);
  G.setSlide(s, s.step - 1, 5); assert.equal(s.slide, 0); G.setSlide(s, s.step, 9); assert.equal(s.slide, 0);
  G.setSlide(s, s.step, G.PRACTICE); G.practiceBid(s, b.id); G.practiceBid(s, b.id);
  assert.deepEqual(G.playerView(s, b.id, 0).tried, [b.id]); assert.equal(b.cash, 1000);
  G.advance(s, s.step, 0); assert.equal(s.phase, 'draw'); assert.throws(() => G.practiceBid(s, b.id), /over/); assert.equal(G.hostView(s, 0).tried, undefined);
});
test('drawing help: neat shapes, fills and stickers', () => {
  const wob = (i) => 6 * Math.sin(i * 2.1), round = Array.from({ length: 60 }, (_, i) => [500 + (150 + wob(i)) * Math.cos(i / 9.6), 400 + (150 + wob(i)) * Math.sin(i / 9.6)]).flat();
  const c = tidy(round), r = Array.from({ length: 41 }, (_, i) => Math.hypot(c[2 * i] - (c[0] + c[40]) / 2, c[2 * i + 1] - (c[1] + c[41]) / 2)); assert.equal(c.length, 82); assert.ok(Math.max(...r) - Math.min(...r) < 4);
  assert.equal(tidy(Array.from({ length: 40 }, (_, i) => [100 + i * 12, 200 + wob(i)]).flat()).length, 4); assert.ok(tidy(round, false).length !== 82);
  const box = { c: '#000000', w: 9, p: [200, 200, 600, 200, 600, 500, 200, 500, 200, 225] }, f = fillAt([box], 400, 350, '#c62b35');
  assert.ok(Math.max(...f.p) <= 612 && Math.min(...f.p) >= 188); assert.deepEqual(G.checkStrokes([f])[0].p, f.p); assert.equal(fillAt([box], 200, 350, '#c62b35'), null);
  STICKERS.forEach((_, s) => assert.ok(G.checkStrokes(bake({ s, x: 900, y: 700, k: 2, r: 1, m: true, c: '#2f6fc4' })).length));
});
test('teasing: only about the game, spread around, never repeated, and easy to turn off', () => {
  let said = 0, lots = 0; const words = new Set();
  for (let g = 0; g < 40; g++) {
    const { s, ps } = show(11, { rounds: 3, guest: true }), told = []; if (g === 39) s.teasing = false;
    for (let i = 0; i < 3000 && s.phase !== 'finale'; i++) {
      const l = G.lot(s);
      if (s.phase === 'bid') for (let k = 0; k < 7; k++) { const p = ps[(i * 7 + k * 3 + g) % (k > 4 ? 4 : 11)], a = l.price + 50 * (1 + ((i + k) % 5)); try { G.bid(s, p.id, a, s.deadline - (k * 900 + 100)); } catch (e) { assert.ok(e instanceof G.GameError, e.message); } }
      if (s.phase === 'guess') for (const p of ps) if (p.id !== l.artist && p.id !== l.insider) G.guess(s, p.id, (ps.indexOf(p) * g + i) % 4, 1);
      G.advance(s, s.step, 1, true);
      if (s.phase === 'reveal') { lots++; const t = G.voiceText(s, 'tease'); assert.equal(G.hostView(s, 0).lot.tease, t); if (t) { assert.equal(t, G.voiceText(s, 'tease')); told.push(t); } for (const p of ps) assert.ok(!('tease' in G.playerView(s, p.id, 0).lot)); }
      else if (s.phase !== 'result') assert.equal(G.voiceText(s, 'tease'), null);
    }
    if (g === 39) { assert.equal(told.length, 0); continue; }
    said += told.length; told.forEach((t) => words.add(t)); assert.equal(new Set(told).size, told.length);
    for (const t of told) { assert.ok(!/undefined|null|NaN|Tiny/.test(t), t); assert.ok(t.length < 190, t); }
    const per = ps.map((p) => s.told.filter((x) => x.who === p.id).length); assert.ok(Math.max(...per) - Math.min(...per) <= 5, per.join());
  }
  assert.ok(words.size > 300); assert.ok(said / lots > 0.35 && said / lots < 0.95, `${said} of ${lots}`); if (process.env.SHOW) console.log(said, lots, [...words].slice(0, 400).join('\n'));
});
test('three ideas each: nobody shares one, picks stick, and drawn ideas never come back', () => {
  const { s, ps } = show(16, { rounds: 3 }), drawn = [];
  for (let r = 1; r <= 3; r++) {
    const offers = ps.map((p) => G.playerView(s, p.id, 0).draw); assert.ok(offers.every((d) => d.choices.length === 3 && !d.phrase)); assert.equal(new Set(offers.flatMap((d) => d.choices)).size, 48);
    for (const t of drawn) assert.ok(!offers.some((d) => d.choices.includes(t)), t);
    assert.equal(G.drawTarget(s, ps[0].id), null); G.drawingDone(s, ps[0].id); assert.throws(() => G.choose(s, ps[0].id, 3), /one of the three/); assert.throws(() => G.choose(s, ps[0].id, '1'), /one of the three/);
    ps.slice(1).forEach((p, i) => G.choose(s, p.id, i % 3)); G.choose(s, ps[1].id, 2);
    ps.slice(1).forEach((p, i) => { const d = G.playerView(s, p.id, 0).draw, l = G.drawTarget(s, p.id); assert.equal(d.phrase, offers[i + 1].choices[i % 3]); assert.deepEqual([...l.options].sort(), [LOTS[l.phrase].t, ...LOTS[l.phrase].d].sort()); });
    G.advance(s, s.step, 0, true); assert.throws(() => G.choose(s, ps[0].id, 0), /over/); // the first player never picked
    drawn.push(...G.roundLots(s).map((l) => LOTS[l.phrase].t)); assert.equal(new Set(drawn).size, 16 * r);
    for (let i = 0; i < 200 && s.phase !== 'draw' && s.phase !== 'finale'; i++) G.advance(s, s.step, 0, true);
  }
});
test('a TV that has heard some jokes gets the others first', () => {
  const s = G.newRoom(['nobody0', 'nobody1', 'nobody2', 'nobody3', 'bad id!', 7]), ps = ['A', 'B', 'C', 'D'].map((n) => G.join(s, n)); assert.equal(s.heard.length, 4); assert.deepEqual(G.newRoom('x').heard, []);
  G.start(s); G.advance(s, s.step, 0); toBid(s); G.advance(s, s.step, 1e6, true); G.advance(s, s.step, 1e6); const l = G.lot(s), answer = l.options.indexOf(LOTS[l.phrase].t);
  let k = 0; for (const p of ps) if (p.id !== l.artist) { while (k === answer) k++; G.guess(s, p.id, k++ % 4 === answer ? (answer + 1) % 4 : (k - 1) % 4, 1e6); } G.advance(s, s.step, 1e6, true);
  const v = G.hostView(s, 0).lot; if (v.teaseId?.startsWith('nobody')) assert.ok(!/^nobody[0-3]$/.test(v.teaseId), v.teaseId); assert.ok(v.tease);
});
test('every idea has an outline to trace and stickers that exist, and only its artist gets them', () => {
  const names = STICKERS.map((q) => q[0]); assert.equal(new Set(names).size, names.length);
  for (const l of LOTS) { assert.ok(GUIDES.includes(l.g), l.t); assert.ok(l.k.length >= 3 && new Set(l.k).size === l.k.length, l.t); for (const k of l.k) assert.ok(names.includes(k), `${l.t}: ${k}`); }
  for (const g of GUIDES) { const ps = guide(g); assert.ok(ps.length && LOTS.some((l) => l.g === g), g); for (const p of ps) p.forEach((n, i) => assert.ok(Number.isFinite(n) && n >= 0 && n <= (i % 2 ? 750 : 1000), `${g} ${n}`)); }
  const { s, ps } = show(3), p = ps[0]; assert.equal(s.phase, 'draw');
  const before = G.playerView(s, p.id, 0).draw; assert.equal(before.guide, undefined); G.choose(s, p.id, 1); const d = G.playerView(s, p.id, 0).draw, l = LOTS.find((q) => q.t === d.phrase); assert.equal(d.guide, l.g); assert.deepEqual(d.parts, l.k);
  assert.ok(!JSON.stringify(G.hostView(s, 0)).includes('"guide"'));
});
test('mute is remembered for the whole room and does not stop the show', () => {
  const { s, ps } = show(3); assert.equal(G.hostView(s, 0).muted, false); const step = s.step; G.mute(s, true);
  assert.equal(G.hostView(s, 0).muted, true); assert.equal(G.playerView(s, ps[0].id, 0).muted, true); assert.equal(s.step, step); assert.equal(G.hostView(s, 0).paused, false);
  G.mute(s, 'yes'); assert.equal(G.hostView(s, 0).muted, false);
});
test('talking paintings: voices take turns, only the TV hears of them, and they are easy to turn off', () => {
  const { s, ps } = show(11, { rounds: 2, guest: true }); assert.equal(G.hostView(s, 0).talking, true); const casts = []; let last = null;
  for (let i = 0; i < 900 && s.phase !== 'finale'; i++) {
    G.advance(s, s.step, 0, true); if (s.phase !== 'show') continue;
    const v = G.hostView(s, 0).lot; assert.ok(CAST.some((c) => c.id === v.voice && c.rate === v.rate)); assert.notEqual(v.id, last); last = v.id; casts.push(v.voice);
    for (const p of ps) assert.ok(!('voice' in G.playerView(s, p.id, 0).lot));
  }
  assert.equal(casts.length, 23); const per = CAST.map((c) => casts.filter((x) => x === c.id).length); assert.ok(Math.max(...per) - Math.min(...per) <= 1, per.join());
  const q = G.newRoom(); G.join(q, 'A'); G.join(q, 'B'); G.options(q, { talking: false }); G.options(q, { talking: 'yes', teasing: true }); assert.equal(G.hostView(q, 0).talking, false);
  G.start(q); G.advance(q, q.step, 0); G.advance(q, q.step, 0, true); G.advance(q, q.step, 0); assert.equal(q.phase, 'show'); assert.ok(!('voice' in G.hostView(q, 0).lot));
  delete q.talking; for (const l of q.lots) delete l.cast; assert.ok(!('voice' in G.hostView(q, 0).lot)); // a show that began before this was added
});
test('what paintings say never hints at a title, and every line has been recorded', () => {
  const dull = new Set(['the', 'a', 'in', 'on', 'of', 'for', 'to', 'at', 'with', 'who', 'too', 'up', 'as', 'from', 'by', 'artist', 'most', 'made', 'and', 'an', 'is', 'it', 'its', 'not', 'very', 'one', 'my', 'no', 'has', 'that', 'down', 'big', 'playing']);
  const secret = new Set([...LOTS, GUEST_LOT].flatMap((l) => [l.t, ...l.d]).flatMap((t) => t.toLowerCase().match(/[a-z]+/g)).filter((w) => !dull.has(w))), bad = [];
  for (const [k, t] of Object.entries({ ...CAST_LINES, ...ASIDES })) { for (const w of caption(t).toLowerCase().match(/[a-z]+/g)) if (secret.has(w)) bad.push(`${k}: ${w}`); assert.ok(caption(t).length <= 105, k); }
  assert.deepEqual(bad, []);
  const shown = JSON.parse(readFileSync(new URL('../public/voice/manifest.json', import.meta.url))); for (const k of Object.keys(LINES)) { assert.equal(shown[k], caption(LINES[k]), k); if (recorded) assert.ok(existsSync(new URL(`../public/voice/${k}.mp3`, import.meta.url)), k); }
});
test('every painting character has its own eyes', () => { for (const c of CAST) assert.ok(LOOKS[c.id], c.who); });
test('the gallery wall shows only paintings whose turn is over, and only the TV may fetch them early', async () => {
  const { s } = show(4, { rounds: 2 }); assert.equal(s.phase, 'draw'); assert.deepEqual(G.hostView(s, 0).past, []);
  for (let i = 0; i < 300 && s.phase !== 'finale'; i++) {
    const v = G.hostView(s, 0), n = s.phase === 'finale' || s.phase === 'standings' ? s.lots.length : s.cur; assert.equal(v.past.length, n, s.phase); v.past.forEach((p, k) => { assert.equal(p.i, k); assert.equal(p.id, s.lots[k].id); assert.ok('wins' in s.lots[k]); });
    if (v.lot) { assert.equal(v.lot.i, s.cur); if (!['reveal', 'result'].includes(s.phase)) assert.ok(!('title' in v.lot)); } assert.ok(!('past' in G.playerView(s, s.players[0].id, 0))); G.advance(s, s.step, 0, true);
  }
  assert.equal(G.hostView(s, 0).past.length, 8);
  const store = memoryStore(), handle = makeHandler(store), call = async (b) => (await handle(new Request('http://x/api/game', { method: 'POST', body: JSON.stringify(b) }))).json(); process.env.HOST_PASSCODE ??= 'test';
  const { s: q, ps } = show(3); await store.create(() => q); const H = { code: q.code, host: q.host }, ask = (id, who = H) => call({ op: 'drawing', id, ...who }); for (const l of q.lots) await store.saveDrawing(q.code, l.id, []);
  assert.equal((await ask(q.lots[0].id)).error, 'Not yet.'); // still being drawn
  const go = () => store.update(q.code, (x) => { G.advance(x, x.step, 0, true); }); for (let i = 0; i < 40; i++) { const x = await store.get(q.code); if (x.cur === 1 && x.phase === 'show') break; await go(); }
  assert.ok((await ask(q.lots[0].id)).strokes); assert.ok((await ask(q.lots[1].id)).strokes); assert.equal((await ask(q.lots[2].id)).error, 'Not yet.'); assert.equal((await ask('nope')).error, 'Not yet.'); assert.equal((await ask(q.lots[0].id, { code: q.code, token: ps[0].token })).error, 'Not yet.');
});
test('starting over keeps the guests and forgets the show', async () => {
  const { s, ps } = show(4, { rounds: 1, guest: true }); const before = s.players.map((p) => [p.id, p.token, p.name, p.no]); G.restart(s, s.step + 1); assert.equal(s.phase, 'draw');
  for (let i = 0; i < 80 && s.phase !== 'finale'; i++) { if (s.phase === 'bid') { const p = bidder(s, ps); if (p) G.bid(s, p.id, 100, 0); } G.advance(s, s.step, 0, true); }
  assert.equal(s.phase, 'finale'); const step = s.step, used = [...s.used], told = s.told.map((t) => t.kind + t.way); G.restart(s, step);
  assert.equal(s.phase, 'lobby'); assert.ok(s.step > step); assert.deepEqual(s.players.map((p) => [p.id, p.token, p.name, p.no]), before); assert.ok(s.players.every((p) => p.cash === 1000 && p.right === 0));
  assert.deepEqual([s.lots, s.guest, s.round, s.told], [[], null, 0, []]); for (const t of told) assert.ok(s.heard.includes(t)); assert.deepEqual(G.hostView(s, 0).past, undefined); assert.equal(G.playerView(s, ps[0].id, 0).phase, 'lobby');
  G.restart(s, s.step); assert.equal(s.step, step + 1); G.start(s); G.advance(s, s.step, 0); assert.ok(s.lots.every((l) => l.artist && !used.includes(l.phrase))); // new ideas the second time
  G.pause(s, 5); G.restart(s, s.step); assert.equal(s.pausedAt, null); assert.equal(s.deadline, null); G.addBots(s); G.start(s); G.restart(s, s.step); assert.equal(s.players.length, 4);
  const full = show(16, { rounds: 3 }).s; for (let k = 0; k < 4; k++) { for (let i = 0; i < 700 && full.phase !== 'finale'; i++) { G.advance(full, full.step, 0, true); if (full.phase === 'draw') assert.ok(full.lots.every((l) => l.artist == null || l.choices.length === 3)); } assert.equal(full.phase, 'finale'); G.restart(full, full.step); G.options(full, { rounds: 3 }); G.start(full); }
  const store = memoryStore(), handle = makeHandler(store), { s: q, ps: qs } = show(3); await store.create(() => q); const ask = async (who) => (await handle(new Request('http://x/api/game', { method: 'POST', body: JSON.stringify({ op: 'restart', code: q.code, step: q.step, ...who }) }))).json();
  assert.equal((await ask({ token: qs[1].token })).error, 'You can\'t do that.'); assert.equal((await ask({ token: qs[0].token })).phase, 'lobby');
});
test('neat shapes: rough drawings become what they were meant to be, and fit their neighbors', () => {
  const walk = (...P) => P.slice(1).flatMap((b, i) => Array.from({ length: 24 }, (_, t) => [P[i][0] + (b[0] - P[i][0]) * t / 24 + 4 * Math.sin(t * 0.7 + i), P[i][1] + (b[1] - P[i][1]) * t / 24 + 4 * Math.cos(t * 0.6 + i)])).flat(), ring = (x, y, r, a = 6.7) => Array.from({ length: 80 }, (_, i) => [x + (r + 5 * Math.sin(i / 5)) * Math.cos(a * i / 79), y + (r + 5 * Math.sin(i / 5)) * Math.sin(a * i / 79)]).flat();
  const kind = (p) => neaten(p).kind, tip = (n, k) => [300 + (n % 2 ? 62 : 150) * Math.sin(n * Math.PI / 5 * k), 300 - (n % 2 ? 62 : 150) * Math.cos(n * Math.PI / 5 * k)];
  assert.equal(kind(ring(300, 300, 120)), 'circle'); assert.equal(kind(ring(300, 300, 120, 5.7)), 'circle'); // running past the start, or stopping short of it
  assert.equal(kind(walk([200, 200], [500, 212], [492, 420], [205, 410], [203, 190])), 'box'); assert.equal(kind(walk([300, 100], [450, 340], [155, 330], [296, 108])), 'triangle'); assert.equal(kind(walk([300, 100], [400, 250], [304, 400], [196, 246], [300, 100])), 'diamond');
  assert.equal(kind(walk(...Array.from({ length: 11 }, (_, n) => tip(n, 1)))), 'star'); assert.equal(kind(walk([100, 300], [200, 180], [300, 300], [400, 185], [500, 300])), 'bends'); assert.equal(kind(ring(300, 300, 130, 2.6)), 'arc');
  assert.equal(kind(Array.from({ length: 160 }, (_, i) => [300 + i * Math.cos(i / 10), 300 + i * Math.sin(i / 10)]).flat()), ''); // a spiral stays a spiral
  assert.equal(neaten(ring(300, 300, 120), false).kind, '');
  const size = (p) => [0, 1].map((o) => { const a = p.filter((_, i) => i % 2 === o); return [Math.min(...a), Math.max(...a)]; }), first = neaten(ring(250, 500, 60)), second = neaten(ring(600, 508, 54), true, [{ w: 9, p: first.p, n: first.kind }]), [[l, r], [t, b]] = size(first.p), [[L, R2], [T, B]] = size(second.p);
  assert.ok(Math.abs((r - l) - (R2 - L)) <= 1 && Math.abs(t - T) <= 1 && Math.abs(b - B) <= 1); // the second wheel matches the first
  const wall = { w: 9, n: 'line', p: [500, 100, 500, 600] }, arm = neaten(walk([200, 300], [498, 306]), true, [wall]).p; assert.equal(arm.at(-2), 500); assert.equal(arm[1], arm.at(-1)); // and a loose end reaches the wall
  for (const p of [[], [5, 5], Array(400).fill(300), walk([0, 0], [1000, 750], [0, 0]), walk([1000, 0], [990, 750], [1000, 0])]) assert.ok(neaten(p, true, [wall]).p.every(Number.isFinite));
});
test('after the first show the rules are skipped, and practice starts by itself', () => {
  const { s } = show(3); G.restart(s, s.step); assert.equal(G.hostView(s, 0).rules, false); G.start(s, 1000); assert.equal(s.phase, 'draw'); assert.ok(s.deadline > 1000); G.restart(s, s.step); G.options(s, { rules: true }); G.start(s, 1000); assert.equal(s.phase, 'intro');
  const a = G.newRoom(); G.addBots(a, 5); assert.equal(a.phase, 'lobby'); assert.equal(a.solo, true); G.join(a, 'Solo', false, 5); assert.equal(a.phase, 'intro');
  const b = G.newRoom(); G.join(b, 'Solo'); G.addBots(b, 5); assert.equal(b.phase, 'intro'); const c = G.newRoom(); G.join(c, 'One'); G.join(c, 'Two'); G.addBots(c, 5); assert.equal(c.phase, 'lobby'); assert.equal(c.solo, false);
});
test('surprises: paddles wave only on the start screen, and no money changes', () => {
  const s = G.newRoom(), a = G.join(s, 'Ann'); G.join(s, 'Bob'); G.wave(s, a.id); G.wave(s, a.id); assert.deepEqual(G.hostView(s, 0).waves, { [a.id]: 2 }); G.start(s); G.wave(s, a.id); assert.equal(a.waves, 2); assert.equal(a.cash, 1000); assert.equal(G.hostView(s, 0).waves, undefined);
});
test('a phone can give up its own name before the show, and only then', async () => {
  const store = memoryStore(), handle = makeHandler(store), s = G.newRoom(), a = G.join(s, 'Ann'), b = G.join(s, 'Bob'); G.join(s, 'Cat'); await store.create(() => s);
  const ask = async (op, who) => (await handle(new Request('http://x/api/game', { method: 'POST', body: JSON.stringify({ op, code: s.code, ...who }) }))).json(), names = async () => (await store.get(s.code)).players.map((p) => p.name).join();
  assert.ok((await ask('leave', { token: 'nobody' })).error); assert.equal((await ask('leave', { token: a.token })).ok, true); assert.equal(await names(), 'Bob,Cat'); assert.ok((await ask('state', { token: a.token })).error);
  await store.update(s.code, (x) => { G.start(x); }); assert.ok((await ask('leave', { token: b.token })).error); assert.equal(await names(), 'Bob,Cat');
});
test('secret orders: two wishes that the wall can fill, new ones each round, and nobody else can see them', () => {
  for (let g = 0; g < 60; g++) for (const n of [4, 8, 16]) {
    const { s, ps } = show(n, { rounds: 2 }); let before = null;
    for (const r of [1, 2]) {
      assert.equal(G.playerView(s, ps[0].id, 0).order, undefined); G.advance(s, s.step, 0, true); assert.equal(s.phase, 'orders');
      for (const p of ps) {
        const o = s.orders[p.id], wall = G.roundLots(s).filter((l) => l.artist !== p.id).map((l) => LOTS[l.phrase].w); assert.equal(o.length, 2); assert.notEqual(o[0].w, o[1].w); assert.deepEqual(o.map((x) => x.pay), [800, 500]);
        for (const x of o) assert.ok(wall.some((w) => w.includes(x.w)) && !x.done); if (n >= 8) assert.ok(wall.filter((w) => w.includes(o[0].w)).length >= 2); if (before && n === 16) assert.ok(!before[p.id].some((x) => x.w === o[0].w));
        assert.deepEqual(G.playerView(s, p.id, 0).order, o.map((x) => ({ name: WISHES[x.w], pay: x.pay, done: false })));
      }
      const tv = JSON.stringify(G.hostView(s, 0)); assert.ok(!Object.values(WISHES).some((x) => tv.includes(x)) && !tv.includes('"pay"')); before = s.orders; if (r === 1) for (let i = 0; i < 300 && s.phase !== 'draw'; i++) G.advance(s, s.step, 0, true);
    }
  }
});
test('the museum pays for the best open wish, crosses off only that one, and only for the right title', () => {
  const play = (tags, order, price, right = true) => {
    const { s, ps } = show(4); toBid(s); const l = G.lot(s), p = bidder(s, ps); l.phrase = LOTS.findIndex((x) => x.w === tags); l.options = [LOTS[l.phrase].t, ...LOTS[l.phrase].d]; s.orders[p.id] = [{ w: order[0], pay: 800, done: !!order[2] }, { w: order[1], pay: 500, done: false }];
    G.bid(s, p.id, price, 1); G.advance(s, s.step, 2, true); G.advance(s, s.step, 2, true); G.guess(s, p.id, right ? 0 : 1, 2); G.advance(s, s.step, 2, true); assert.equal(s.phase, 'reveal'); assert.equal(G.playerView(s, p.id, 2).order, undefined);
    const tv = G.hostView(s, 2).lot; G.advance(s, s.step, 2); const v = G.playerView(s, p.id, 2); assert.equal(tv.gain, v.lot.gain); assert.equal(v.me.cash, 1000 + v.lot.gain); return [v.lot.gain, tv.paid, tv.wish, s.orders[p.id].map((o) => o.done)];
  };
  assert.deepEqual(play('FM', ['F', 'M'], 550), [250, 800, 'Animals with fur', [true, false]]); assert.deepEqual(play('FM', ['F', 'M', 1], 550), [-50, 500, 'On the move', [true, true]]);
  assert.deepEqual(play('FM', ['X', 'E'], 150), [50, 200, null, [false, false]]); assert.deepEqual(play('FM', ['F', 'M'], 550, false), [-550, 0, null, [false, false]]); assert.deepEqual(play('FM', ['F', 'E'], 1000), [-200, 800, 'Animals with fur', [true, false]]);
});
test('no bid limit except your own money, and no bid ends the sale early', () => {
  const { s, ps } = show(4); toBid(s); const x = bidder(s, ps), y = bidder(s, ps, [x]); x.cash = 2300; G.bid(s, y.id, 1000, 1); assert.ok(s.deadline > 9000); G.bid(s, x.id, 2300, 1); assert.equal(G.lot(s).price, 2300); assert.equal(G.advance(s, s.step, 2), false); assert.throws(() => G.bid(s, y.id, 2350, 2), /that much money/);
});
test('artists who sold late in round one sell early in round two, and nobody can tell exactly when', () => {
  const orders = new Set(); for (let g = 0; g < 40; g++) { const { s } = show(8, { rounds: 2 }), one = s.lots.map((l) => l.artist); while (s.round === 1) G.advance(s, s.step, 0, true); const two = G.roundLots(s).map((l) => l.artist); assert.deepEqual([...two].sort(), [...one].sort()); assert.deepEqual(two.slice(0, 4).sort(), one.slice(4).sort()); orders.add(two.map((a) => one.indexOf(a)).join()); }
  assert.ok(orders.size > 20); const { s } = show(3, { rounds: 2 }); toBid(s); const n = G.join(s, 'Latecomer'); assert.ok(G.playerView(s, n.id, 0).order.length >= 1); while (s.round === 1) G.advance(s, s.step, 0, true); assert.equal(new Set(G.roundLots(s).map((l) => l.artist)).size, 4);
});
test('every idea fits at least two wishes, and a small child\'s drawing fits them all', () => {
  for (const l of LOTS) { assert.ok(l.w.length >= 2 && new Set(l.w).size === l.w.length, l.t); for (const w of l.w) assert.ok(WISHES[w], l.t); } for (const w of Object.keys(WISHES)) assert.ok(LOTS.filter((l) => l.w.includes(w)).length >= 12, w);
  const { s, ps } = show(3, { guest: true }); G.advance(s, s.step, 0, true); assert.ok(ps.every((p) => G.worth(s, p.id, s.lots.at(-1)).pay === 800));
});
test('the auctioneer has plenty to say, and "going once" is over before "going twice"', () => {
  const count = (k) => Object.keys(LINES).filter((x) => x.startsWith(k) && /^\d*$/.test(x.slice(k.length))); assert.equal(new Set(Object.values(LINES)).size, Object.keys(LINES).length);
  for (const k of ['once', 'twice', 'first', 'again', 'last', 'mid', 'early', 'still', 'high', 'leap', 'duel', 'save', 'open', 'quip', 'sold', 'pass', 'guess', 'right', 'wrong', 'house', 'ten', 'pencils', 'blank', 'standings', 'finale', 'bye', 'hush', 'list', 'over', 'steal']) assert.ok(count(k).length >= 5, k);
  if (recorded) for (const k of [...count('once'), ...count('twice'), ...count('save')]) assert.ok(statSync(new URL(`../public/voice/${k}.mp3`, import.meta.url)).size < 2.45 * 16000, k); // 16,000 bytes last one second
  const { s } = show(4), calls = []; while (s.phase !== 'finale') { if (s.phase === 'bid') { const l = G.lot(s); G.bid(s, s.players.find((p) => p.id !== l.artist && p.cash >= 50).id, 50, 0); } if (s.phase === 'reveal') { const t = G.voiceText(s, 'reveal'), v = G.hostView(s, 0).lot; assert.ok(t.startsWith(v.unveil + '... ' + v.title) && t.endsWith(v.artist + '!')); calls.push(v.unveil); } G.advance(s, s.step, 0, true); }
  calls.forEach((c, i) => assert.notEqual(c, calls[i - 1]));
});
test('saved groups: only the TV can see or change them, and phones get just the names of the group in use', async () => {
  process.env.HOST_PASSCODE = 'pw'; process.env.GUEST_LIST = 'Ann, Bob'; const store = memoryStore(), handle = makeHandler(store), ask = async (b) => (await handle(new Request('http://x/api/game', { method: 'POST', body: JSON.stringify(b) }))).json();
  const H = await ask({ op: 'create', passcode: 'pw' }), P = { code: H.code, token: (await ask({ op: 'join', code: H.code, name: 'Ann' })).token }, names = async (code) => (await ask({ op: 'guests', code })).guests.map((g) => g.name).join();
  assert.equal(await names(H.code), 'Ann,Bob'); const v = await ask({ op: 'group-save', ...H, name: ' Ski <b>trip ', guests: 'Cat, dee\nCAT\n\n Eve;Fay' }); assert.equal(v.group, 'Ski btrip'); assert.equal(await names(H.code), 'Cat,dee,Eve,Fay');
  const { groups, using, usual } = await ask({ op: 'groups', ...H }), id = groups[0].id; assert.equal(using, id); assert.equal(usual, 2);
  for (const op of ['groups', 'group-save', 'group-use', 'group-delete']) assert.ok((await ask({ op, ...P, id, name: 'x', guests: 'y' })).error, op); assert.ok(!JSON.stringify(await ask({ op: 'state', ...P })).includes('Ski')); assert.ok(!JSON.stringify(await ask({ op: 'state', ...H })).includes('Eve'));
  assert.ok((await ask({ op: 'group-save', ...H, name: '', guests: 'Ann' })).error); assert.ok((await ask({ op: 'group-save', ...H, name: 'Empty', guests: ' , ' })).error); assert.ok((await ask({ op: 'group-use', ...H, id: 'nope' })).error);
  const N = await ask({ op: 'create', passcode: 'pw', group: id }); assert.equal(await names(N.code), 'Cat,dee,Eve,Fay'); await ask({ op: 'group-save', ...N, id, name: 'Ski', guests: 'Gus' }); assert.equal((await ask({ op: 'groups', ...N })).groups.length, 1); assert.equal(await names(N.code), 'Gus');
  await ask({ op: 'group-use', ...N, id: null }); assert.equal(await names(N.code), 'Ann,Bob'); await ask({ op: 'group-delete', ...H, id }); assert.equal(await names(H.code), 'Ann,Bob'); const M = await ask({ op: 'create', passcode: 'pw', group: id }); assert.equal(await names(M.code), 'Ann,Bob'); delete process.env.GUEST_LIST;
});
