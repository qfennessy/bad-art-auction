// Records every fixed line to public/voice. Skips lines whose words have not changed.
import { readFile, writeFile, access } from 'node:fs/promises';
import { LINES, caption } from '../lib/script.js';
import { speak } from '../lib/voice.js';
import { VOICE_OF } from '../lib/cast.js';
const dir = new URL('../public/voice/', import.meta.url);
const srcFile = new URL('./voice-source.json', import.meta.url);
const old = JSON.parse(await readFile(srcFile, 'utf8').catch(() => '{}'));
const todo = [];
for (const [k, t] of Object.entries(LINES)) {
  const there = await access(new URL(k + '.mp3', dir)).then(() => true, () => false);
  if (!there || old[k] !== t) todo.push(k);
}
let failed = 0, chars = 0;
await Promise.all([0, 1].map(async () => {
  for (let k; (k = todo.shift());) {
    for (let tries = 0; ; tries++) {
      try { await writeFile(new URL(k + '.mp3', dir), await speak(LINES[k], VOICE_OF[k])); old[k] = LINES[k]; chars += LINES[k].length; break; }
      catch (e) { if (tries >= 3) { failed++; console.error(k, e.message); break; } await new Promise((r) => setTimeout(r, 1500 * (tries + 1))); }
    }
  }
}));
await writeFile(srcFile, JSON.stringify(old, null, 1));
await writeFile(new URL('manifest.json', dir), JSON.stringify(Object.fromEntries(Object.entries(LINES).map(([k, t]) => [k, caption(t)]))));
console.log({ lines: Object.keys(LINES).length, chars, failed });
process.exitCode = failed ? 1 : 0;
