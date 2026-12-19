// The saved rows a visitor may read, once, for the local proof's stand-in database (Temp/mediapics/saved.json, not committed).
import { readFileSync, writeFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.env.production', 'utf8').split(/\r?\n/).filter((l) => /^NEXT_PUBLIC_SUPABASE/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const cols = /WEB_ITEM_COLUMNS =\s*\n?\s*['"`]([^'"`]+)/.exec(readFileSync('app/lib/web/rows.ts', 'utf8'))?.[1];
console.log('columns', cols);
const r = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/web_items?select=${encodeURIComponent(cols ?? '*')}&order=published_at.desc&limit=1000`, { headers: { apikey: key } });
const rows = await r.json();
console.log(r.status, Array.isArray(rows) ? rows.length : rows);
writeFileSync('Temp/mediapics/saved.json', JSON.stringify(rows));
