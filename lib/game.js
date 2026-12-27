// All the rules of the Bad Art Auction. Pure functions: no network, no clock, no storage.
import { randomInt, randomBytes } from 'node:crypto';
import { LOTS, GUEST_LOT, WISHES } from './lots.js';
import { tease } from './tease.js';
import { CAST } from './cast.js';

export const START_CASH = 1000, GRANT = 200, SIDE_PRIZE = 50, OPENING = 50;
// What the museum pays a buyer who names a painting: for the first wish, for the second wish, and for anything else.
export const WISH_PAY = [800, 500], PLAIN_PAY = 200;
export const MAX_PLAYERS = 16;
const BID_MS = 24000, BID_EXTEND_MS = 9000, GUESS_MS = 22000, DRAW_GRACE_MS = 3000;
const CHOICES = 3, PICK_MS = 12000; // time to read three ideas, before the drawing time starts to run

export class GameError extends Error {}
const fail = (m) => { throw new GameError(m); };
const id = () => randomBytes(12).toString('base64url');
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// `heard` lists the jokes this TV has played before, so a new show starts with fresh ones.
export function newRoom(heard) {
  const letters = 'BCDFGHJKLMNPQRSTVWXZ';
  const code = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('');
  return {
    code, host: id(), phase: 'lobby', step: 0, deadline: null, pausedAt: null,
    rounds: 2, drawSecs: 90, round: 0, players: [], guest: null, used: [], lots: [], cur: -1, seen: 0, slide: 0, tried: [], teasing: true, talking: true, told: [], heard: (Array.isArray(heard) ? heard : []).filter((x) => /^[a-z]{1,12}\d{1,2}$/.test(x)).slice(-400),
  };
}

const cleanName = (n) => String(n ?? '').normalize('NFC').replace(/[^\p{L}\p{M}' .-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
// A saved group: a name, and the guests who can tap their own name to join. Takes names split by commas or lines.
export function cleanGroup(name, guests) {
  const title = String(name ?? '').replace(/[<>\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30), seen = new Set();
  const list = String(guests ?? '').slice(0, 4000).split(/[,;\n]/).map(cleanName).filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).slice(0, 40);
  if (!title) throw new GameError('Give the group a name.');
  if (!list.length) throw new GameError('Type at least one guest.');
  return { name: title, guests: list };
}
const go = (s, phase, deadline = null) => { s.phase = phase; s.step++; s.deadline = deadline; };
export const lot = (s) => s.lots[s.cur] ?? null;
const player = (s, pid) => s.players.find((p) => p.id === pid);
const lotInfo = (l) => (l.phrase === 'guest' ? GUEST_LOT : LOTS[l.phrase]);
const labels = (l) => [...lotInfo(l).w];
const insider = (l, pid) => l.artist === pid || l.insider === pid;

export function join(s, rawName, reclaim, now) {
  const name = cleanName(rawName);
  if (!name) fail('Please type your name.');
  const same = s.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (!reclaim) fail('NAME_TAKEN');
    return same;
  }
  if (s.phase === 'finale') fail('This auction has finished.');
  if (s.players.length >= MAX_PLAYERS) fail('The gallery is full.');
  const p = seat(s, name); s.players.push(p);
  if (['orders', 'show', 'bid', 'sold', 'guess', 'reveal', 'result'].includes(s.phase)) deal(s, p.id, s.lots.slice(s.cur + (['orders', 'show', 'bid'].includes(s.phase) ? 0 : 1)));
  if (s.solo && s.phase === 'lobby' && s.players.filter((x) => !x.bot).length === 1) start(s, now);
  return p;
}
function seat(s, name) {
  let no = 1; while (s.players.some((p) => p.no === no)) no++; // the number on this player's paddle
  return { id: id().slice(0, 8), token: id(), no, name, cash: START_CASH, right: 0, from: Math.max(0, s.cur) };
}

export function remove(s, pid) {
  if (s.phase !== 'lobby') fail('Players can only be removed before the show starts.');
  s.players = s.players.filter((p) => p.id !== pid);
}

export function setGuest(s, pid, rawName) {
  if (s.phase !== 'lobby') fail('The show has already started.');
  const name = cleanName(rawName);
  if (!name) fail('Please type the little artist\'s name.');
  s.guest = { name, cash: 0, by: pid };
}

// Tapping your own paddle while you wait makes it wave on the TV.
export function wave(s, pid) { if (s.phase === 'lobby') player(s, pid).waves = ((player(s, pid).waves ?? 0) + 1) % 1000; }

// Pretend guests, so one person can try the whole show. They bid on what is on their own lists, stop early, and guess badly on purpose.
// Practice starts by itself as soon as that one person has joined.
const BOTS = ['Vincent', 'Frida', 'Pablo'];
export function addBots(s, now) {
  if (s.phase !== 'lobby') fail('Pretend guests can only join before the show starts.');
  for (const n of BOTS) if (!s.players.some((p) => p.name === n)) s.players.push({ ...seat(s, n), bot: true });
  s.rounds = 1; const real = s.players.filter((p) => !p.bot).length; s.solo = real < 2; if (real === 1) start(s, now);
}
export const leader = (s) => s.players.find((p) => !p.bot) ?? null;
export const botDrawings = (s) => (s.phase === 'draw' ? roundLots(s).filter((l) => !l.done && l.artist && player(s, l.artist).bot) : []);
// Called each time the TV checks in. At most one pretend guest acts per call.
export function botTurn(s, now, rand = Math.random) {
  if (s.pausedAt || !['intro', 'bid', 'guess'].includes(s.phase)) return;
  if (s.phase === 'intro') { const p = s.players.find((x) => x.bot && !s.tried?.includes(x.id)); if (p && s.slide === PRACTICE && rand() < 0.5) practiceBid(s, p.id); return; }
  const l = lot(s), bots = s.players.filter((p) => p.bot && !insider(l, p.id));
  if (s.phase === 'bid') {
    const next = l.price + 50, able = bots.filter((p) => p.id !== l.buyer && next <= Math.min(p.cash, worth(s, p.id, l).pay * 0.6));
    if (able.length && s.deadline - now > 6000 && s.deadline - now < BID_MS - 3000 && rand() < 0.14) bid(s, able[Math.floor(rand() * able.length)].id, next, now);
  } else {
    const p = bots.find((x) => !(x.id in l.guesses));
    if (p && now < s.deadline && s.deadline - now < GUESS_MS - 4000 && rand() < 0.35) guess(s, p.id, Math.floor(rand() * 4), now);
  }
}

export function options(s, { rounds, drawSecs, teasing, talking, rules }) {
  if (s.phase !== 'lobby') return;
  if ([1, 2, 3].includes(rounds)) s.rounds = rounds;
  if ([75, 90, 120].includes(drawSecs)) s.drawSecs = drawSecs;
  if (typeof teasing === 'boolean') s.teasing = teasing;
  if (typeof talking === 'boolean') s.talking = talking;
  if (typeof rules === 'boolean') s.rules = rules;
}

// After the first show everyone knows the rules, so `rules` is switched off by `restart`, and drawing starts at once.
export function start(s, now) {
  if (s.phase !== 'lobby') return;
  if (s.players.length < 2) fail('You need at least two players.');
  s.slide = 0; s.tried = [];
  if (s.rules === false && now !== undefined) startRound(s, now); else go(s, 'intro');
}

// The rules are shown as numbered slides, so phones can match the TV. The last slide is a practice bid.
export const PRACTICE = 6;
export function setSlide(s, step, n) {
  if (s.phase === 'intro' && s.step === step && Number.isInteger(n) && n >= 0 && n <= PRACTICE) s.slide = n;
}
export function practiceBid(s, pid) {
  if (s.phase !== 'intro' || s.slide !== PRACTICE || s.pausedAt) fail('Practice is over.');
  s.tried ??= []; if (!s.tried.includes(pid)) s.tried.push(pid);
}

// Selling late in a round brings less, because many wishes are filled by then. So in the second round the artists who came
// late go early. Each half is shuffled, or everybody could work out who drew what.
function lineUp(s) {
  const before = s.lots.filter((l) => l.round === s.round - 1 && l.artist).map((l) => l.artist), half = Math.ceil(before.length / 2);
  if (s.round % 2 || !before.length) return shuffle(s.players);
  const order = [...shuffle(before.slice(half)), ...shuffle(before.slice(0, half))].map((k) => player(s, k));
  for (const p of s.players) if (!order.includes(p)) order.splice(randomInt(order.length + 1), 0, p);
  return order;
}
// Secret orders. Each guest gets two wishes, and only wishes that a painting by somebody else can fill.
// The first wish is one that several paintings fit, and that one other guest shares, so there is somebody to bid against.
function deal(s, pid, lots, before = []) {
  const seen = lots.filter((l) => l.artist && !insider(l, pid)), fits = (w) => seen.filter((l) => labels(l).includes(w)).length, firsts = Object.entries(s.orders ??= {}).filter(([k]) => k !== pid).map(([, o]) => o[0]?.w);
  const crowd = (w) => [1, 0][firsts.filter((x) => x === w).length] ?? 2, old = (w) => before.some((o) => o.w === w), any = shuffle(Object.keys(WISHES)).filter(fits).sort((a, b) => old(a) - old(b)), good = any.filter((w) => fits(w) >= 2);
  const first = (good.length ? good : any).sort((a, b) => old(a) - old(b) || crowd(a) - crowd(b))[0], second = any.find((w) => w !== first);
  s.orders[pid] = [first, second].filter(Boolean).map((w, i) => ({ w, pay: WISH_PAY[i], done: false }));
}
function dealAll(s) { const before = s.orders ?? {}; s.orders = {}; for (const p of shuffle(s.players)) deal(s, p.id, roundLots(s), before[p.id]); }
// What the museum would pay this guest for this painting, if they name it. The better wish counts, and only that one is used up.
export function worth(s, pid, l) {
  const wish = (s.orders?.[pid] ?? []).find((o) => !o.done && labels(l).includes(o.w)) ?? null;
  return { pay: wish?.pay ?? PLAIN_PAY, wish };
}

function startRound(s, now) {
  s.round++;
  for (const p of s.players) if (p.cash < GRANT) p.cash = GRANT;
  // Everyone is offered three ideas nobody else has. Ideas already drawn never come back.
  // Ideas that were offered but not picked can return, after all the fresh ones.
  s.offered ??= [];
  const all = LOTS.map((_, i) => i).filter((i) => !s.used.includes(i)), pool = [...shuffle(all.filter((i) => !s.offered.includes(i))), ...shuffle(all.filter((i) => s.offered.includes(i)))];
  const make = (artist, phrase, extra) => {
    const info = phrase === 'guest' ? GUEST_LOT : LOTS[phrase];
    return { id: extra?.id ?? id(), round: s.round, artist, phrase, options: shuffle([info.t, ...info.d]), done: false, price: 0, buyer: null, bids: 0, guesses: {}, ...extra };
  };
  const lots = lineUp(s).map((p) => { const choices = pool.splice(0, CHOICES); s.offered.push(...choices); const l = make(p.id, choices[0], { choices, picked: false }); if (p.bot) take(s, l, choices[randomInt(choices.length)]); return l; });
  if (s.round === 1 && s.guest) lots.push(make(null, 'guest', { id: 'guest', insider: s.guest.by, done: true }));
  // Each painting gets a voice. All the voices are used before one comes back.
  for (const l of lots) { if (!s.cast?.length) s.cast = shuffle(CAST.map((_, i) => i)); l.cast = s.cast.pop(); }
  s.cur = s.lots.length;
  s.lots.push(...lots);
  go(s, 'draw', now + s.drawSecs * 1000 + PICK_MS);
}
function take(s, l, phrase) {
  l.phrase = phrase; l.picked = true; l.options = shuffle([LOTS[phrase].t, ...LOTS[phrase].d]); s.used.push(phrase);
}
export function choose(s, pid, n) {
  const l = roundLots(s).find((x) => x.artist === pid);
  if (s.phase !== 'draw' || !l) fail('Drawing time is over.');
  if (l.picked !== false) return; // a second tap changes nothing
  if (!Number.isInteger(n) || l.choices[n] === undefined) fail('Please pick one of the three.');
  take(s, l, l.choices[n]);
}

export const roundLots = (s) => s.lots.filter((l) => l.round === s.round);

export function drawTarget(s, pid) {
  const l = roundLots(s).find((x) => x.artist === pid);
  if (!l || l.picked === false) return null;
  const open = ['draw', 'orders'].includes(s.phase) || (s.phase === 'show' && s.lots.indexOf(l) > s.cur);
  return open ? l : null;
}
export function drawingDone(s, pid) {
  const l = drawTarget(s, pid);
  if (l) l.done = true;
}

export function bid(s, pid, amount, now) {
  const p = player(s, pid), l = lot(s);
  if (s.phase !== 'bid' || s.pausedAt) fail('Bidding is closed.');
  if (now > s.deadline) fail('Too late. The hammer has fallen.');
  if (insider(l, pid)) fail('You know this one, so you can\'t bid.');
  if (l.buyer === pid) fail('You already have the top bid.');
  if (!Number.isInteger(amount) || amount % 50 || amount < OPENING) fail('That is not a valid bid.');
  if (amount <= l.price) fail('Someone beat you to it.');
  if (amount > p.cash) fail('You don\'t have that much money.');
  // Remembered for the auctioneer's jokes: who bid, the biggest leap, and whether the last bid came at the last moment.
  if (l.price && amount - l.price > (l.jump ?? 0)) { l.jump = amount - l.price; l.jumper = pid; }
  (l.log ??= []).push(pid); l.late = l.bids > 0 && s.deadline - now < 2000;
  l.price = amount; l.buyer = pid; l.bids++;
  s.deadline = Math.max(s.deadline, now + BID_EXTEND_MS);
}

export function guess(s, pid, choice, now) {
  const l = lot(s);
  if (s.phase !== 'guess' || s.pausedAt) fail('Guessing is closed.');
  if (now > s.deadline + 1500) fail('Too late, sorry.');
  if (insider(l, pid)) fail('You know this one, so you can\'t guess.');
  if (!Number.isInteger(choice) || !l.options[choice]) fail('Please pick one of the four.');
  l.guesses[pid] = choice;
}

const guessers = (s) => s.players.filter((p) => !insider(lot(s), p.id));
const guessedAll = (s) => guessers(s).every((p) => p.id in lot(s).guesses);

function settle(s) {
  const l = lot(s), answer = l.options.indexOf(lotInfo(l).t);
  l.answer = answer; l.wins = {}; l.wish = null;
  for (const p of s.players) {
    if (l.guesses[p.id] !== answer) continue;
    let prize = SIDE_PRIZE;
    if (p.id === l.buyer) { const { pay, wish } = worth(s, p.id, l); prize = pay; if (wish) { wish.done = true; l.wish = wish.w; } }
    p.cash += prize; p.right++; l.wins[p.id] = prize;
  }
  if (l.buyer) l.gain = (l.wins[l.buyer] ?? 0) - l.price;
  l.tease = tease(s);
}

// Move to the next scene. `step` must match, so a repeated or late call does nothing.
export function advance(s, step, now, force = false) {
  if (s.step !== step || s.pausedAt) return false;
  const l = lot(s);
  switch (s.phase) {
    case 'intro': startRound(s, now); return true;
    case 'draw':
      if (!force && now < s.deadline + DRAW_GRACE_MS && !roundLots(s).every((x) => x.done)) return false;
      for (const x of roundLots(s)) if (x.picked === false) take(s, x, x.phrase);
      dealAll(s); go(s, 'orders'); return true;
    case 'orders': go(s, 'show'); return true;
    case 'show': go(s, 'bid', now + BID_MS); return true;
    case 'bid':
      if (!force && now < s.deadline) return false;
      if (l.buyer) {
        player(s, l.buyer).cash -= l.price;
        const artist = l.artist ? player(s, l.artist) : s.guest;
        artist.cash += l.price;
      }
      go(s, 'sold'); return true;
    case 'sold': go(s, 'guess', now + GUESS_MS); return true;
    case 'guess':
      if (!force && now < s.deadline + 1000 && !guessedAll(s)) return false;
      settle(s); go(s, 'reveal'); return true;
    case 'reveal': go(s, 'result'); return true;
    case 'result':
      if (s.cur + 1 < s.lots.length) { s.cur++; go(s, 'show'); } else go(s, s.round < s.rounds ? 'standings' : 'finale');
      return true;
    case 'standings': startRound(s, now); return true;
    default: return false;
  }
}

export function pause(s, now) {
  if (s.pausedAt) { if (s.deadline) s.deadline += now - s.pausedAt; s.pausedAt = null; }
  else if (!['lobby', 'finale'].includes(s.phase)) s.pausedAt = now;
}

// Back to the start screen with the same code and the same guests, so nobody has to join again.
// `step` must match, so a second tap does nothing. Pretend guests leave.
export function restart(s, step) {
  if (s.step !== step || s.phase === 'lobby') return;
  const need = s.players.length * CHOICES * 3; // enough fresh ideas for the longest show, or else start the list over
  Object.assign(s, {
    round: 0, lots: [], orders: {}, cur: -1, slide: 0, tried: [], guest: null, solo: false, rules: false, pausedAt: null, offered: [], used: LOTS.length - s.used.length < need ? [] : s.used,
    heard: [...(s.heard ?? []), ...(s.told ?? []).map((t) => t.kind + t.way)].slice(-400), told: [], shows: (s.shows ?? 1) + 1,
    players: s.players.filter((p) => !p.bot).map(({ id, token, no, name }) => ({ id, token, no, name, cash: START_CASH, right: 0, from: 0 })),
  });
  go(s, 'lobby');
}

// Silences the TV. The show carries on, with captions.
export function mute(s, on) { s.muted = on === true; }

const ranked = (s) => [...s.players].sort((a, b) => b.cash - a.cash);
const artistName = (s, l) => (l.artist ? player(s, l.artist).name : s.guest.name);

export function awards(s) {
  const out = [], names = (ps) => ps.map((p) => p.name).join(' and ');
  const sold = s.lots.filter((l) => l.buyer).sort((a, b) => b.price - a.price)[0];
  if (sold) out.push({ title: 'Most expensive work', name: artistName(s, sold), note: `${lotInfo(sold).t}, $${sold.price.toLocaleString('en-US')}` });
  const deal = s.lots.filter((l) => l.gain > 0).sort((a, b) => b.gain - a.gain)[0];
  if (deal) out.push({ title: 'Best bargain', name: player(s, deal.buyer).name, note: `${lotInfo(deal).t}, $${deal.gain} ahead` });
  const best = Math.max(0, ...s.players.map((p) => p.right));
  if (best && s.players.filter((p) => p.right === best).length <= 2) out.push({ title: 'Sharpest eye', name: names(s.players.filter((p) => p.right === best)), note: `${best} right ${best === 1 ? 'guess' : 'guesses'}` });
  const fooled = s.lots.filter((l) => l.wins && l.artist && Object.keys(l.guesses).length)
    .map((l) => ({ l, r: Object.keys(l.wins).length / Object.keys(l.guesses).length })).sort((a, b) => a.r - b.r)[0];
  if (fooled && fooled.r < 1) out.push({ title: 'Most misunderstood', name: artistName(s, fooled.l), note: lotInfo(fooled.l).t });
  return out.slice(0, s.guest ? 3 : 4); // as many as fit on the TV
}

const join2 = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
// The set phrases around a name or a price. They take turns, so two paintings in a row never get the same words.
const SOLD_TO = [(n, d) => `To ${n}, for ${d}!`, (n, d) => `${n} takes it home, for ${d}!`, (n, d) => `It belongs to ${n} now, for ${d}!`, (n, d) => `For ${d}, it is all yours, ${n}!`, (n, d) => `The winner is ${n}, at ${d}!`,
  (n, d) => `Wrap it up for ${n}! That will be ${d}!`, (n, d) => `${n} wins it, for ${d}!`, (n, d) => `Congratulations, ${n}. Or possibly, my sympathies. ${d[0].toUpperCase() + d.slice(1)}!`];
// The TV shows the title and the artist in time with these, so every pair is about the same length and ends with the artist.
const UNVEIL = [['This work is called', 'And the artist is'], ['Behold! It is', 'Brought to you by'], ['The real title is', 'And we can blame'], ['What you see here is', 'From the hand of'], ['The museum label says', 'Painted by'], ['It was always meant to be', 'And the guilty finger belongs to'], ['Believe it or not, this is', 'Please look now at']];
const CROWN = [(d, is, w) => `With ${d}, our ${is}... ${w}! [laughs] Richly deserved. Well... richly, at least.`, (d, is, w) => `The money is counted, twice. With ${d}, our ${is}... ${w}! Do be kind to the rest of us.`,
  (d, is, w) => `With ${d}, and not one bit of shame, our ${is}... ${w}! [laughs] Bravo!`, (d, is, w) => `Paddles down, please. With ${d}, our ${is}... ${w}! The museum demands a recount.`];
const turn = (s, list) => list[([...s.code].reduce((n, c) => n + c.charCodeAt(0), 0) + (s.shows ?? 1) * 3 + Math.max(0, s.cur)) % list.length];
// The lines that use names and prices. Built here, so nobody can make the voice say anything else.
export function voiceText(s, kind) {
  const l = lot(s);
  if (kind === 'sold' && s.phase === 'sold' && l.buyer) return turn(s, SOLD_TO)(player(s, l.buyer).name, `${l.price} dollars`);
  if (kind === 'reveal' && ['guess', 'reveal'].includes(s.phase)) { const [a, b] = turn(s, UNVEIL); return `${a}... ${lotInfo(l).t}! ${b}... ${artistName(s, l)}!`; }
  if (kind === 'tease' && ['reveal', 'result'].includes(s.phase)) return l.tease?.text ?? null;
  if (kind === 'final' && s.phase === 'finale') {
    const top = ranked(s), w = top.filter((p) => p.cash === top[0].cash).map((p) => p.name);
    return turn(s, CROWN)(`${top[0].cash} dollars`, w.length > 1 ? 'champions are' : 'champion is', join2(w));
  }
  return null;
}

const base = (s, now) => ({
  code: s.code, phase: s.phase, step: s.step, deadline: s.deadline, paused: !!s.pausedAt, muted: !!s.muted, now: s.pausedAt ?? now,
  round: s.round, rounds: s.rounds,
  players: s.players.map((p, i) => ({ id: p.id, no: p.no ?? i + 1, name: p.name, cash: p.cash })),
  ...(s.phase === 'intro' && { slide: s.slide ?? 0, tried: s.tried ?? [] }),
});
const lotNumber = (s) => { const r = roundLots(s); return { n: r.indexOf(lot(s)) + 1, of: r.length }; };

export function playerView(s, pid, now) {
  const p = player(s, pid);
  if (!p) return null;
  const v = { ...base(s, now), me: { id: p.id, no: p.no ?? s.players.indexOf(p) + 1, name: p.name, cash: p.cash, lead: leader(s)?.id === pid }, guest: s.guest?.name ?? null };
  if (s.phase === 'draw') {
    const l = roundLots(s).find((x) => x.artist === pid);
    v.draw = !l ? null : l.picked === false ? { id: l.id, choices: l.choices.map((i) => LOTS[i].t), done: false } : { id: l.id, phrase: lotInfo(l).t, guide: lotInfo(l).g, parts: lotInfo(l).k, done: l.done };
  }
  // The secret order. It is left out during the reveal, when a wish that is newly crossed off would give the answer away.
  if (['orders', 'show', 'bid', 'sold', 'guess', 'result'].includes(s.phase)) v.order = (s.orders?.[pid] ?? []).map((o) => ({ name: WISHES[o.w], pay: o.pay, done: o.done }));
  const l = lot(s);
  if (l && ['show', 'bid', 'sold', 'guess', 'reveal', 'result'].includes(s.phase)) {
    v.lot = { id: l.id, ...lotNumber(s), price: l.price, high: l.buyer ? player(s, l.buyer).name : null, iHigh: l.buyer === pid, mine: l.artist === pid, insider: insider(l, pid) };
    if (['guess', 'reveal', 'result'].includes(s.phase)) { v.lot.options = l.options; v.lot.myGuess = l.guesses[pid] ?? null; }
    if (s.phase === 'result') { v.lot.answer = l.answer; v.lot.win = l.wins[pid] ?? 0; v.lot.artist = artistName(s, l); if (l.buyer === pid) Object.assign(v.lot, { gain: l.gain, wish: WISHES[l.wish] ?? null }); }
  }
  if (s.phase === 'finale') { v.rank = ranked(s).findIndex((x) => x.cash === p.cash) + 1; v.gallery = gallery(s); }
  return v;
}
const gallery = (s, lots = s.lots) => lots.map((l) => ({ id: l.id, title: lotInfo(l).t, artist: artistName(s, l), price: l.price, buyer: l.buyer ? player(s, l.buyer).name : null }));

export function hostView(s, now) {
  const v = { ...base(s, now), solo: !!s.solo, rules: s.rules !== false, drawSecs: s.drawSecs, teasing: s.teasing !== false, talking: s.talking !== false, guest: s.guest && { name: s.guest.name, cash: s.guest.cash } };
  if (s.phase === 'lobby') v.group = s.group?.name;
  if (s.phase === 'lobby') v.waves = Object.fromEntries(s.players.filter((p) => p.waves).map((p) => [p.id, p.waves]));
  if (s.phase === 'draw') v.drawn = roundLots(s).filter((l) => l.artist).map((l) => ({ name: player(s, l.artist).name, done: l.done }));
  // Paintings whose turn is over stay on the gallery wall. Later ones in this round are still a secret.
  if (s.cur >= 0) v.past = gallery(s, s.phase === 'finale' ? s.lots : s.lots.slice(0, s.phase === 'standings' ? undefined : s.cur)).map(({ id, title, artist, price }, i) => ({ i, id, title, artist, price }));
  const l = lot(s);
  if (l && ['show', 'bid', 'sold', 'guess', 'reveal', 'result'].includes(s.phase)) {
    v.lot = { id: l.id, i: s.cur, ...lotNumber(s), patter: 'lot' + l.phrase, price: l.price, high: l.buyer ? player(s, l.buyer).name : null, bids: l.bids, ...(s.talking !== false && CAST[l.cast] && { voice: CAST[l.cast].id, rate: CAST[l.cast].rate }) };
    if (s.phase === 'sold') v.lot.call = voiceText(s, 'sold');
    if (s.phase === 'reveal') v.lot.unveil = turn(s, UNVEIL)[0];
    if (['guess', 'reveal', 'result'].includes(s.phase)) { v.lot.options = l.options; v.lot.guessed = Object.keys(l.guesses).length; v.lot.guessers = guessers(s).length; }
    if (['reveal', 'result'].includes(s.phase)) {
      Object.assign(v.lot, { answer: l.answer, title: lotInfo(l).t, artist: artistName(s, l), tease: l.tease?.text ?? null, teaseId: l.tease?.id ?? null, buyerRight: l.buyer ? l.buyer in l.wins : null, gain: l.gain ?? null, paid: l.wins[l.buyer] ?? 0, wish: WISHES[l.wish] ?? null, labels: l.phrase === 'guest' ? ['Anything you like'] : labels(l).map((w) => WISHES[w]),
        wins: Object.entries(l.wins).map(([k, x]) => ({ name: player(s, k).name, prize: x })) });
    }
  }
  if (s.phase === 'finale') { v.awards = awards(s); v.gallery = gallery(s); }
  return v;
}

export function checkStrokes(raw) {
  if (!Array.isArray(raw) || raw.length > 600) fail('That drawing is too large.');
  let n = 0;
  // Stickers may hang over the edge of the sheet, so points can fall a little outside it.
  const line = (p) => { if (!Array.isArray(p) || p.length < 2 || p.length % 2 || (n += p.length) > 24000) fail('That drawing is too large.'); return p.map((x) => { if (!Number.isFinite(x)) fail('That drawing could not be read.'); return Math.max(-500, Math.min(1500, Math.round(x))); }); };
  return raw.map((k) => {
    if (!k || !/^#[0-9a-f]{6}$/.test(k.c) || !(k.w >= 2 && k.w <= 60)) fail('That drawing could not be read.');
    return { c: k.c, w: Math.round(k.w), p: line(k.p), ...([1, 2].includes(k.f) && { f: k.f, ...(Array.isArray(k.h) && { h: k.h.map(line) }) }) };
  });
}
