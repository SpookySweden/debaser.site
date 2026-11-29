/**
 * /privacy says where the site really is (since 2026-11-22: SERVER, the author's own computer, behind a Cloudflare
 * tunnel; SPEC-self-hosting.md), and says the old hosting still holds a copy. Reads the page's words; runs nothing.
 *   node Temp/check-privacy-hosting.cjs
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const page = readFileSync(path.join(__dirname, '..', 'app', 'privacy', 'page.tsx'), 'utf8');
const services = page.slice(page.indexOf("heading: 'OTHER SERVICES THE SITE USES'"), page.indexOf("heading: 'DELETING YOUR THINGS"));
assert.ok(services.length > 0, 'the section is there');

assert.doesNotMatch(page, /Vercel hosts|Supabase stores the database/, 'the old hosting is not claimed as today’s');
console.log('  ok    no claim that Vercel or Supabase hold the site today');
assert.match(services, /own computer/);
assert.match(services, /Cloudflare/);
console.log('  ok    the author’s own computer, reached through Cloudflare');
assert.match(services, /Vercel[^']*Supabase[^']*kept/);
console.log('  ok    the old hosting, kept as the way back, is said too');
console.log('privacy hosting checks passed');
