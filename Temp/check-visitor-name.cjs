/*
 * MY NAME TO VISITORS (app/lib/profile/visitor-name.ts), offline: the key is not shown until its switch is turned, and no other switch ever writes the setting.
 *   npx tsc app/components/PrivacySwitches.tsx app/lib/profile/visibility.ts --rootDir app --outDir Temp/visitor-name-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-visitor-name.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DEFAULT_VISIBILITY, withVisibilityDefaults } = require('./visitor-name-out/lib/profile/visibility.js');
const { VISITOR_NAME_KEY } = require('./visitor-name-out/lib/profile/visitor-name.js');
const SWITCHES = './visitor-name-out/components/PrivacySwitches.js';
const shown = () => {
  delete require.cache[require.resolve(SWITCHES)];
  return require(SWITCHES).PRIVACY_SWITCHES.map((row) => row.key);
};

assert.equal(VISITOR_NAME_KEY.on, false, 'off until the owner says yes: this line changes with his word');
assert.ok(!shown().includes('showNameToVisitors'), 'and while it is off nobody sees the key');
VISITOR_NAME_KEY.on = true;
assert.equal(shown().at(-1), 'showNameToVisitors', 'on: it stands last on the PRIVACY tab');
assert.match(require(SWITCHES).PRIVACY_SWITCHES.at(-1).note, /THE BOARD SHOWS IT EITHER WAY/, 'and it promises nothing the site does not do');
VISITOR_NAME_KEY.on = false;
assert.equal(DEFAULT_VISIBILITY.showNameToVisitors, false, 'a new account: off');
assert.equal(withVisibilityDefaults({}).showNameToVisitors, false, 'an old profile without it: off');
const store = fs.readFileSync(path.join(__dirname, '..', 'app/lib/profile/supabase-profile-repository.ts'), 'utf8');
assert.match(store, /if \(patch\.visibility\.showNameToVisitors !== undefined\) update\.show_name_to_visitors = /, 'another switch pressed never writes this one');
assert.equal(store.split('update.show_name_to_visitors').length, 2, 'and nothing else does');
console.log('check-visitor-name: the key waits, and nothing else turns it');
