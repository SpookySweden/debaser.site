/*
 * Moderation (SPEC-moderation.md), read from the files, with no database: the migrations name no address, and the board
 * asks the moderator list who moderates. What the rules let through is asked of the live database, at home, by
 * check-moderation.cjs.
 *   node Temp/check-moderation-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('moderation, from the files');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const MIGRATION = ['supabase/migrations/20261120090000_moderation.sql', 'supabase/migrations/20261120034700_moderation_report_alerts.sql'].map(read).join('\n');

claim('the migration names no address (the first moderator is a write by account id, outside the repository)', () => assert.doesNotMatch(MIGRATION, /@[a-z0-9.-]+\.[a-z]+/i));
claim('the board asks the moderator list, not the house account', () => {
  const admin = read('app/components/ForumModerationControls.tsx');
  const hook = admin.slice(admin.indexOf('export function useAdmin'), admin.indexOf('function failure'));
  assert.ok(hook.length > 0, 'useAdmin was found');
  assert.doesNotMatch(hook, /isSiteAccount/, 'who moderates is the moderator list, not the house account');
});

done();
