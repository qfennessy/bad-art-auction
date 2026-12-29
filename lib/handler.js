import { timingSafeEqual, createHash, randomUUID } from 'node:crypto';
import * as G from './game.js';
import { speak } from './voice.js';
import { DOODLES } from './doodles.js';

const hash = (x) => createHash('sha256').update(String(x)).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const MAX_VOICES = 200; // per show, so a stuck page can't run up a voice bill

const usual = () => (process.env.GUEST_LIST ?? '').split(',').map((n) => n.trim()).filter(Boolean);

export function makeHandler(store) {
  return async function handle(req) {
    try {
      const raw = await req.text();
      if (raw.length > 400_000) return json({ error: 'That drawing is too large.' }, 413);
      let b; try { b = JSON.parse(raw); } catch { return json({ error: 'Bad request.' }, 400); }
      const now = Date.now();

      if (b.op === 'create') {
        const want = process.env.HOST_PASSCODE;
        if (!want || !same(String(b.passcode ?? '').trim().toLowerCase(), want.toLowerCase())) return json({ error: 'That is not the host password.' }, 403);
        // The group this Mac used last time is ready again, unless it was deleted.
        const last = b.group ? (await store.groups()).find((g) => g.id === b.group) : null;
        const s = await store.create(() => ({ ...G.newRoom(b.heard), ...(last && { group: last }) }));
        return json({ code: s.code, host: s.host });
      }

      const code = String(b.code ?? '').toUpperCase();
      if (!/^[A-Z]{4}$/.test(code)) return json({ error: 'The code is four letters.' }, 400);
      const s = await store.get(code);
      if (!s) return json({ error: 'No auction has that code. Check the TV.' }, 404);

      // Names to tap on the join page: the group the host picked, or else the private setting. Shown only to someone with a live code.
      if (b.op === 'guests') {
        const taken = new Set(s.players.map((p) => p.name.toLowerCase()));
        const names = s.group?.guests ?? usual();
        return json({ guests: names.map((name) => ({ name, taken: taken.has(name.toLowerCase()) })) });
      }

      if (b.op === 'join') {
        const { state, result: p } = await store.update(code, (x) => G.join(x, b.name, b.reclaim === true, now));
        return json({ code, token: p.token, view: G.playerView(state, p.id, now) });
      }

      const isHost = typeof b.host === 'string' && same(b.host, s.host);
      const me = typeof b.token === 'string' ? s.players.find((p) => same(p.token, b.token)) : null;
      if (!isHost && !me) return json({ error: 'GONE' }, 401);
      const view = (x) => json(isHost ? G.hostView(x, Date.now()) : G.playerView(x, me.id, Date.now()) ?? { error: 'GONE' });
      const change = async (fn) => view((await store.update(code, fn)).state);
      const lead = isHost || (me && G.leader(s)?.id === me.id);

      switch (b.op) {
        case 'state': {
          if (!isHost || s.pausedAt || !s.players.some((p) => p.bot)) return view(s);
          const works = G.botDrawings(s);
          if (works.length) {
            await Promise.all(works.map((l) => store.saveDrawing(code, l.id, DOODLES[l.phrase % DOODLES.length])));
            return await change((x) => works.forEach((l) => G.drawingDone(x, l.artist)));
          }
          return ['intro', 'show', 'love', 'bid', 'guess'].includes(s.phase) ? await change((x) => G.botTurn(x, Date.now())) : view(s);
        }
        // Saved groups of guests. Only the TV page can see or change them, and it needed the host password to start.
        case 'groups': if (!isHost) break; return json({ groups: await store.groups(), usual: usual().length, using: s.group?.id ?? null });
        case 'group-save': {
          if (!isHost) break;
          const all = await store.groups(), old = all.find((g) => g.id === b.id), g = { id: old?.id ?? randomUUID(), ...G.cleanGroup(b.name, b.guests) };
          if (!old && all.length >= 50) return json({ error: 'That is 50 groups. Delete one first.' }, 409);
          await store.saveGroup(g); return await change((x) => { x.group = g; });
        }
        case 'group-use': {
          if (!isHost) break;
          const g = b.id && (await store.groups()).find((x) => x.id === b.id);
          if (b.id && !g) return json({ error: 'That group is gone.' }, 409);
          return await change((x) => { if (g) x.group = g; else delete x.group; });
        }
        case 'group-delete': if (!isHost) break; await store.dropGroup(String(b.id)); return await change((x) => { if (x.group?.id === b.id) delete x.group; });
        case 'practice': if (!isHost) break; return await change((x) => G.addBots(x, now));
        case 'drawing': {
          // The TV may fetch the work on show, and those already sold. Everyone may fetch any work once the show is over.
          const at = s.lots.findIndex((l) => l.id === b.id);
          if (!(s.phase === 'finale' || (isHost && at >= 0 && (at < s.cur || (at === s.cur && s.phase !== 'draw'))))) return json({ error: 'Not yet.' }, 403);
          return json({ strokes: await store.drawing(code, String(b.id)) });
        }
        case 'voice': {
          const text = isHost ? G.voiceText(s, b.kind) : null;
          if (!text || !process.env.ELEVENLABS_API_KEY) return json({ error: 'Nothing to say.' }, 409);
          if (await store.countVoice(code) > MAX_VOICES * Math.min(s.shows ?? 1, 5)) return json({ error: 'Voice limit reached.' }, 429);
          return new Response(await speak(text), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
        }
        case 'draw': {
          const l = me && G.drawTarget(s, me.id);
          if (!l) return json({ error: 'Drawing time is over.' }, 409);
          await store.saveDrawing(code, l.id, G.checkStrokes(b.strokes));
          return b.done ? change((x) => G.drawingDone(x, me.id)) : json({ ok: true });
        }
        case 'leave': if (!me) break; await store.update(code, (x) => G.remove(x, me.id)); return json({ ok: true });
        case 'wave': if (!me) break; return await change((x) => G.wave(x, me.id));
        case 'pick': if (!me) break; return await change((x) => G.choose(x, me.id, b.choice));
        case 'guest': {
          if (!me) return json({ error: 'Use a phone for this.' }, 400);
          const strokes = G.checkStrokes(b.strokes);
          const { state } = await store.update(code, (x) => G.setGuest(x, me.id, b.name));
          await store.saveDrawing(code, 'guest', strokes);
          return view(state);
        }
        case 'love': if (!me) break; return await change((x) => G.love(x, me.id, b.n));
        case 'bid': if (!me) break; return await change((x) => G.bid(x, me.id, b.amount, Date.now()));
        case 'guess': if (!me) break; return await change((x) => G.guess(x, me.id, b.choice, Date.now()));
        case 'slide': if (!isHost) break; return await change((x) => G.setSlide(x, b.step, b.n));
        case 'try': if (!me) break; return await change((x) => G.practiceBid(x, me.id));
        case 'advance': if (!isHost) break; return await change((x) => { G.advance(x, b.step, Date.now()); });
        case 'start': if (!lead) break; return await change((x) => G.start(x, now));
        case 'options': if (!isHost) break; return await change((x) => G.options(x, b));
        case 'skip': if (!lead) break; return await change((x) => { G.advance(x, b.step, Date.now(), true); });
        case 'pause': if (!lead) break; return await change((x) => G.pause(x, Date.now()));
        case 'restart': if (!lead) break; return await change((x) => G.restart(x, b.step));
        case 'mute': if (!lead) break; return await change((x) => G.mute(x, b.on));
        case 'remove': if (!isHost) break; return await change((x) => G.remove(x, b.id));
      }
      return json({ error: 'You can\'t do that.' }, 403);
    } catch (e) {
      if (e instanceof G.GameError) return json({ error: e.message }, 409);
      console.error(e);
      return json({ error: 'Something went wrong. Trying again usually helps.' }, 500);
    }
  };
}
