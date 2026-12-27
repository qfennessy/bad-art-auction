// The whole game on this computer. Uses memory instead of the database unless DB=1. Saved groups go in groups.local.json, which git ignores.
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { makeHandler } from '../lib/handler.js';
import { memoryStore, neonStore } from '../lib/store.js';
process.env.HOST_PASSCODE ??= 'test';
const handle = makeHandler(process.env.DB ? neonStore(process.env.DATABASE_URL) : memoryStore(process.env.GROUPS_FILE ?? fileURLToPath(new URL('../groups.local.json', import.meta.url))));
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', mp3: 'audio/mpeg', svg: 'image/svg+xml' };
const port = Number(process.env.PORT ?? 4310);
http.createServer(async (q, r) => {
  const url = new URL(q.url, 'http://x');
  if (url.pathname === '/api/game') {
    const chunks = []; for await (const c of q) chunks.push(c);
    const a = await handle(new Request('http://x/api/game', { method: 'POST', body: Buffer.concat(chunks) }));
    r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(Buffer.from(await a.arrayBuffer()));
  }
  let p = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!p.includes('.')) p += '.html';
  if (p.includes('..')) { r.writeHead(400); return r.end(); }
  try { const f = await readFile(new URL('../public' + p, import.meta.url)); r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' }); r.end(f); }
  catch { r.writeHead(404); r.end('Not found'); }
}).listen(port, () => {
  const lan = Object.values(networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal).map((a) => a.address).find((a) => /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a));
  console.log(`On this computer:  http://localhost:${port}/tv`); if (lan) console.log(`With real phones:  http://${lan}:${port}/tv  (open this one, on the same wifi)`);
});
