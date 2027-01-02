/*
 * Check that nobody is asked for under an address that is no person's (app/lib/profile/account-id.ts), run from the root:
 *   npx tsc app/components/PublicProfileWindow.tsx --outDir Temp/nobody-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-profile-nobody.cjs
 *
 * On the database, /profile/sol (made up) and /profile/me asked six things of it that it answered with 400. Here the older profile page is
 * drawn as on the live site: for such an address it says that nobody is there and never comes to its parts that read; for a real id it does.
 * Planted fault (must turn it red): node Temp/check-profile-nobody.cjs --plant
 */
process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE = 'supabase';
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:9';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'none';
const assert = require('node:assert/strict');
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const load = Module._load;
Module._load = function (request, ...rest) { return request.endsWith('.css') ? {} : load.call(this, request, ...rest); };
const find = (dir, name) => { for (const each of readdirSync(dir, { withFileTypes: true })) { const at = join(dir, each.name); if (each.isDirectory()) { const in_ = find(at, name); if (in_) return in_; } else if (each.name === name) return at; } return null; };
const OUT = join(__dirname, 'nobody-render');
const ids = require(find(OUT, 'account-id.js'));
if (process.argv.includes('--plant')) Object.defineProperty(ids, 'canBeAccount', { value: () => true });
const Window = require(find(OUT, 'PublicProfileWindow.js')).default;
const { usePublicProfile } = require(find(OUT, 'use-public-profile.js'));

let failures = 0;
const test = (name, run) => { try { run(); console.log(`ok   ${name}`); } catch (error) { failures += 1; console.log(`FAIL ${name}\n     ${String(error.message).replace(/\s+/g, ' ').slice(0, 300)}`); } };
const NOT = ['sol', 'me', 'visitor:00000000-0000-4000-8000-000000000001', '', '1234', "x' or 1"];
const REAL = '0b5b1f0e-3c1d-4f5a-9a51-1f2e3d4c5b6a';
const asked = (id) => { let said; renderToStaticMarkup(React.createElement(() => { said = usePublicProfile(id); return null; })); return said; };

test('an address that is no person’s says so, and none of the page’s reading parts is drawn', () => { for (const id of NOT) assert.match(renderToStaticMarkup(React.createElement(Window, { userId: id })), /data-profile-nobody/, id); });
test('a person’s own id goes on to the page (which then wants the site round it)', () => assert.throws(() => renderToStaticMarkup(React.createElement(Window, { userId: REAL })), /inside|Provider/));
test('a profile is not waited for where there can be none, and is for a real id', () => {
  for (const id of NOT) { const said = asked(id); assert.deepEqual([said.ready, said.read], [true, false], id); }
  assert.equal(asked(REAL).ready, false);
});
console.log(failures === 0 ? 'check-profile-nobody: passed' : `check-profile-nobody: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
