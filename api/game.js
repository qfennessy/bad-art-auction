import { neonStore } from '../lib/store.js';
import { makeHandler } from '../lib/handler.js';
export const POST = makeHandler(neonStore(process.env.DATABASE_URL));
