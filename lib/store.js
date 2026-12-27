import { readFileSync, writeFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

// Two people can act at the same instant, so every save checks that nobody saved first, and retries.
async function retrying(attempt) {
  for (let i = 0; i < 14; i++) {
    const r = await attempt();
    if (r) return r;
    await new Promise((ok) => setTimeout(ok, 10 + Math.random() * 40 * (i + 1)));
  }
  throw new Error('Too busy. Please try again.');
}

export function neonStore(url) {
  const sql = neon(url);
  let ready;
  const init = () => (ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS rooms (code text PRIMARY KEY, state jsonb NOT NULL, version int NOT NULL DEFAULT 0, voices int NOT NULL DEFAULT 0, created timestamptz NOT NULL DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS drawings (code text NOT NULL REFERENCES rooms(code) ON DELETE CASCADE, id text NOT NULL, strokes jsonb NOT NULL, PRIMARY KEY (code, id))`;
    await sql`CREATE TABLE IF NOT EXISTS guest_groups (id text PRIMARY KEY, name text NOT NULL, guests jsonb NOT NULL)`;
  })().catch((e) => { ready = null; throw e; }));
  return {
    async create(make) {
      await init();
      await sql`DELETE FROM rooms WHERE created < now() - interval '60 days'`;
      return retrying(async () => {
        const s = make();
        const r = await sql`INSERT INTO rooms (code, state) VALUES (${s.code}, ${JSON.stringify(s)}::jsonb) ON CONFLICT DO NOTHING RETURNING code`;
        return r.length ? s : null;
      });
    },
    async get(code) { return (await sql`SELECT state FROM rooms WHERE code = ${code}`)[0]?.state ?? null; },
    update(code, fn) {
      return retrying(async () => {
        const row = (await sql`SELECT state, version FROM rooms WHERE code = ${code}`)[0];
        if (!row) return { state: null };
        const before = JSON.stringify(row.state), result = fn(row.state), after = JSON.stringify(row.state);
        if (before === after) return { state: row.state, result };
        const ok = await sql`UPDATE rooms SET state = ${after}::jsonb, version = version + 1 WHERE code = ${code} AND version = ${row.version} RETURNING version`;
        return ok.length ? { state: row.state, result } : null;
      });
    },
    async saveDrawing(code, id, strokes) {
      await sql`INSERT INTO drawings (code, id, strokes) VALUES (${code}, ${id}, ${JSON.stringify(strokes)}::jsonb) ON CONFLICT (code, id) DO UPDATE SET strokes = excluded.strokes`;
    },
    async drawing(code, id) { return (await sql`SELECT strokes FROM drawings WHERE code = ${code} AND id = ${id}`)[0]?.strokes ?? []; },
    async countVoice(code) { return (await sql`UPDATE rooms SET voices = voices + 1 WHERE code = ${code} RETURNING voices`)[0]?.voices ?? 1e9; },
    // Saved groups of guests. They belong to the host, not to one auction, so they outlive it.
    async groups() { await init(); return sql`SELECT id, name, guests FROM guest_groups ORDER BY lower(name)`; },
    async saveGroup(g) { await init(); await sql`INSERT INTO guest_groups (id, name, guests) VALUES (${g.id}, ${g.name}, ${JSON.stringify(g.guests)}::jsonb) ON CONFLICT (id) DO UPDATE SET name = excluded.name, guests = excluded.guests`; },
    async dropGroup(id) { await init(); await sql`DELETE FROM guest_groups WHERE id = ${id}`; },
  };
}

// Everything is forgotten when the program stops, except saved groups if `file` names a place to keep them.
export function memoryStore(file) {
  let groups = []; try { if (file) groups = JSON.parse(readFileSync(file, 'utf8')); } catch { /* none saved yet */ }
  const keep = () => { if (file) writeFileSync(file, JSON.stringify(groups, null, 1), { mode: 0o600 }); };
  const rooms = new Map(), pics = new Map(), copy = (x) => JSON.parse(JSON.stringify(x));
  return {
    async create(make) { const s = make(); rooms.set(s.code, { state: copy(s), voices: 0 }); return s; },
    async get(code) { const r = rooms.get(code); return r ? copy(r.state) : null; },
    async update(code, fn) { const r = rooms.get(code); if (!r) return { state: null }; const s = copy(r.state), result = fn(s); r.state = copy(s); return { state: s, result }; },
    async saveDrawing(code, id, k) { pics.set(code + id, copy(k)); },
    async drawing(code, id) { return pics.get(code + id) ?? []; },
    async countVoice(code) { return ++rooms.get(code).voices; },
    async groups() { return copy(groups).sort((a, b) => a.name.localeCompare(b.name)); },
    async saveGroup(g) { groups = [...groups.filter((x) => x.id !== g.id), copy(g)]; keep(); },
    async dropGroup(id) { groups = groups.filter((x) => x.id !== id); keep(); },
  };
}
