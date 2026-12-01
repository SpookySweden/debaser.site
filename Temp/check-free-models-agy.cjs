/*
 * FREE MODELS, `review` through Google's own tool (R1201-17 step B, scripts/free-models/agy.mjs): every reason to pass
 * it over, what it is run with when nothing is wrong, and that step A answers instead. No Google program and no network:
 * a made-up home folder, stand-ins for the program's fingerprint, signature, version and runs, and Node as the stand-in
 * for the runner itself. (That the real program obeys its locks is the canary, run by hand on SERVER.)
 *   node Temp/check-free-models-agy.cjs
 */
const { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { tmpdir } = require('node:os');
const { join, dirname } = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');

const ROOT = join(__dirname, '..');
const { env: ownVars, execPath } = process;
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};

const base = mkdtempSync(join(tmpdir(), 'fm-agy-'));
const put = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};
const drop = (path) => rmSync(path, { recursive: true, force: true });

(async () => {
  const agy = await load('agy.mjs');
  const { makeSwitchboard } = await load('switchboard.mjs');
  const { makeState } = await load('state.mjs');
  const { Skip } = await load('providers.mjs');

  const home = join(base, 'home');
  const geminiHome = join(home, '.gemini');
  const settingsFile = join(geminiHome, 'antigravity-cli', 'settings.json');
  const stateDir = join(base, 'state');
  const room = join(stateDir, 'agy-room');
  const exe = join(base, 'bin', 'agy.exe');
  put(exe, 'not a program');
  mkdirSync(room, { recursive: true });

  const locked = () => ({ toolPermission: 'strict', agentMode: '', useG1Credits: false, permissions: { allow: [], ask: [], deny: [...agy.DENY] } });
  const setSettings = (value) => put(settingsFile, typeof value === 'string' ? value : JSON.stringify(value, null, 2));
  setSettings(locked());

  const proved = { version: '9.9.9', sha256: 'AAAA', settingsSha256: null, model: 'gemini-stand-in' };
  let fingerprint = 'AAAA';
  let signature = { status: 'Valid', subject: 'CN=Google LLC, O=Google LLC, L=Mountain View, C=US' };
  let version = '9.9.9';
  const touched = [];
  let helpers = 0;
  let signedIn = true;
  const facts = {
    sidecar: () => helpers,
    signedIn: () => signedIn,
    sha256: () => fingerprint,
    signature: () => (touched.push('signature'), signature),
    version: () => (touched.push('version'), version),
  };
  const answerOf = (result, extra = []) => [JSON.stringify({ event: 'init' }), ...extra.map((e) => JSON.stringify(e)), JSON.stringify({ event: 'result', result })].join('\n');
  const runs = [];
  let reply = () => ({ code: 0, out: answerOf({ status: 'SUCCESS', response: 'nothing found', usage: { input_tokens: 5, output_tokens: 2 } }), err: '', timedOut: false });
  const run = async (spec) => (runs.push(spec), reply(spec));

  // Built at run time, so this file holds nothing a scanner would stop at.
  const madeUpKey = ['sk', 'ant', 'api03', 'Zq9'.repeat(12)].join('-');
  const envSecret = `v-${'k3y'.repeat(6)}`;
  // Every variable Google documents for billing through a key or a Cloud project, all set.
  const billing = ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GEMINI_BASE_URL', 'AGY_ADC_AUTH', 'GOOGLE_APPLICATION_CREDENTIALS', 'GOOGLE_CLOUD_PROJECT', 'GOOGLE_CLOUD_QUOTA_PROJECT', 'GOOGLE_CLOUD_LOCATION', 'GOOGLE_GENAI_USE_VERTEXAI'];
  const from = { ...Object.fromEntries(billing.map((name) => [name, 'x'])), SystemRoot: ownVars.SystemRoot, USERPROFILE: home, LOCALAPPDATA: join(home, 'local'), TEMP: tmpdir(), PATH: 'somewhere-else', SUPABASE_SERVICE_ROLE_KEY: envSecret, GEMINI_API_KEY: envSecret, DATABASE_URL: envSecret };
  const make = (more = {}) => agy.agyProvider({ stateDir, secrets: [envSecret], proved, host: 'SERVER', from, exe, geminiHome, facts, run, ...more });
  const request = { system: 'be a reviewer', prompt: 'diff --git a/app/x.ts', maxMs: 60_000 };
  /** Why the ask was passed over ('' when it answered), and whether the program was run. */
  const asked = async (more, req = request) => {
    runs.length = 0;
    touched.length = 0;
    try {
      await make(more).ask(req);
      return { why: '', ran: runs.length };
    } catch (error) {
      return { why: error instanceof Skip ? error.message : `not a Skip: ${error.stack}`, ran: runs.length };
    }
  };
  const refuses = async (label, pattern, more, req) => {
    const got = await asked(more, req);
    ok(`passed over, and not run: ${label}`, pattern.test(got.why) && got.ran === 0, JSON.stringify(got));
  };

  // Nothing wrong: it runs once, with only these.
  const fine = await make().ask(request);
  const spec = runs[0];
  const { env: given } = spec ?? {};
  ok('all as proved: it answers', fine.text === 'nothing found' && fine.model === 'gemini-stand-in' && fine.tokensIn === 5 && runs.length === 1, JSON.stringify(fine));
  ok('headless, the words on stdin only', spec.args.join(' ').includes('--input-format stream-json --output-format stream-json') && !spec.args.some((a) => a.includes('diff --git') || a === '-p' || a === '--print') && JSON.parse(spec.input).event === 'user' && JSON.parse(spec.input).message.content.includes('diff --git') && spec.input.endsWith('\n'), spec.args.join(' '));
  ok('a Gemini model by name, no slash commands, a time limit', spec.args.join(' ').includes('--model gemini-stand-in') && spec.args.includes('--disable-slash-commands') && spec.args[spec.args.indexOf('--print-timeout') + 1] === '60s', spec.args.join(' '));
  ok('never added folders, skipped permissions, remote control, microphone or one-off settings', !spec.args.some((a) => /add-dir|dangerously|remote|mic-serve|^--settings$|^--mode$|^-c$|^-r$|continue|resume|conversation/.test(a)), spec.args.join(' '));
  ok('run in the empty room', spec.cwd === room && spec.command === exe);
  ok('self-update held for the run', given.AGY_CLI_DISABLE_AUTO_UPDATE === 'true');
  ok('no way to bill reaches it: none of the key or Cloud project variables', billing.every((name) => !(name in given)), billing.filter((name) => name in given).join());
  ok('and no switch names a project', !spec.args.some((a) => /project|gcp|location|vertex|api-?key/i.test(a)), spec.args.join(' '));
  ok('no secret and no stray variable in its environment', !Object.values(given).includes(envSecret) && !('GEMINI_API_KEY' in given) && !('GOOGLE_APPLICATION_CREDENTIALS' in given) && !('DATABASE_URL' in given) && !given.PATH.includes('somewhere') && given.USERPROFILE === home, Object.keys(given).join());
  ok('the real fingerprint kept is a SHA256 and the version a number', /^[0-9A-F]{64}$/.test(agy.PROVED.sha256) && /^\d+\.\d+\.\d+$/.test(agy.PROVED.version) && /^gemini-/.test(agy.PROVED.model));
  ok('it is never switched on without proved settings', !agy.AGY_ROUTE || /^[0-9A-F]{64}$/.test(agy.PROVED.settingsSha256 ?? ''));

  // Where it runs.
  await refuses('on a worker or the phone', /only on SERVER/, { host: 'DESKTOP-PC' });
  await refuses('not installed', /not installed/, { exe: join(base, 'none.exe') });
  ok('"not available" there, with no error', /only on SERVER/.test(make({ host: 'laptop' }).available()) && make().available() === null);

  // The program.
  fingerprint = 'BBBB';
  await refuses('the file is not the proved one', /not the proved file/);
  ok('an unproved file is never run, even to ask its version', touched.length === 0, touched.join());
  fingerprint = 'AAAA';
  signature = { status: 'HashMismatch', subject: signature.subject };
  await refuses('a signature that does not hold', /signature/);
  signature = { status: 'Valid', subject: 'CN=Someone, O=Someone Else, C=US' };
  await refuses('signed by someone else', /signature/);
  signature = { status: 'Valid', subject: 'CN=x, O=Google LLC Impostors, C=US' };
  await refuses('a signer whose name only starts like Google', /signature/);
  signature = { status: 'Valid', subject: 'CN=Google LLC, O=Google LLC, C=US' };
  version = '9.9.10';
  await refuses('another version', /version is 9\.9\.10/);
  version = '9.9.9';

  // The locks.
  for (const rule of agy.DENY) {
    const value = locked();
    value.permissions.deny = value.permissions.deny.filter((r) => r !== rule);
    setSettings(value);
    await refuses(`the deny rule ${rule} is missing`, new RegExp(`no longer deny ${rule.replace(/[()*]/g, '\\$&')}`));
  }
  for (const [label, change, why] of [
    ['credits switched on', (s) => (s.useG1Credits = true), /credits/],
    ['not strict', (s) => (s.toolPermission = 'request-review'), /strict/],
    ['strict dropped', (s) => delete s.toolPermission, /strict/],
    ['auto mode', (s) => (s.agentMode = 'auto'), /mode "auto"/],
    ['an allow rule', (s) => s.permissions.allow.push('read_file(*)'), /allow/],
    ['a model provider', (s) => (s.modelProvider = 'gemini'), /bill/],
    ['a Google Cloud project sign-in', (s) => (s.gcp = { project: 'p', location: 'global' }), /Cloud project.*"gcp"/],
    ['models of its own', (s) => (s.customModelsConfig = {}), /Cloud project.*"customModelsConfig"/],
    ['another sign-in type', (s) => (s.auth = { type: 'gcp' }), /Cloud project.*"auth"/],
  ]) {
    const value = locked();
    change(value);
    setSettings(value);
    await refuses(label, why);
  }
  setSettings({});
  await refuses('the settings overwritten with the defaults', /no longer deny/);
  setSettings('{ broken');
  await refuses('settings that are not JSON', /not readable/);
  drop(settingsFile);
  await refuses('no settings file', /missing/);
  const rewritten = locked();
  delete rewritten.agentMode;
  delete rewritten.useG1Credits;
  delete rewritten.permissions.allow;
  delete rewritten.permissions.ask;
  setSettings(rewritten);
  ok('the file as the program rewrites it (defaults dropped), locks all there, is accepted', (await asked()).why === '');
  const hash = createHash('sha256').update(readFileSync(settingsFile)).digest('hex').toUpperCase();
  ok('with a proved hash, that file passes', (await asked({ proved: { ...proved, settingsSha256: hash } })).why === '');
  setSettings({ ...rewritten, colorScheme: 'dark' });
  await refuses('a file changed since it was proved', /not the proved one/, { proved: { ...proved, settingsSha256: hash } });
  setSettings(locked());

  // What it would load by itself.
  for (const place of ['GEMINI.md', 'AGENTS.md', 'config/GEMINI.md', 'config/AGENTS.md', 'config/hooks.json', 'config/rules/a.md', 'config/skills/x/SKILL.md', 'config/agents/a.md', 'config/plugins/p/plugin.json', 'skills/x/SKILL.md', 'antigravity-cli/skills/x/SKILL.md']) {
    put(join(geminiHome, place), 'x');
    await refuses(`.gemini/${place} appears`, /load .gemini/);
    drop(join(geminiHome, place.split('/')[0] === 'antigravity-cli' ? 'antigravity-cli/skills' : place.split('/')[0]));
  }
  mkdirSync(join(geminiHome, 'config', 'plugins'), { recursive: true });
  // As the program wrote them on its first start.
  put(join(geminiHome, 'config', 'mcp_config.json'), '');
  put(join(geminiHome, 'config', 'config.json'), JSON.stringify({ plugins: { swarm: { enabled: true } } }));
  put(join(geminiHome, 'config', 'projects', 'default-cli-project.json'), JSON.stringify({ id: 'default-cli-project', name: 'CLI Project', projectResources: {} }));
  put(join(geminiHome, 'antigravity-cli', 'builtin', 'skills', 'x', 'SKILL.md'), 'its own');
  ok('what it makes for itself is not a refusal', (await asked()).why === '', (await asked()).why);
  put(join(geminiHome, 'config', 'mcp_config.json'), '{ "mcpServers": {} }');
  ok('an empty list of MCP servers is none', (await asked()).why === '');
  for (const [label, file, content, why] of [
    ['an MCP server appears', 'mcp_config.json', { mcpServers: { x: { command: 'node' } } }, /MCP servers/],
    ['its config gains another plugin', 'config.json', { plugins: { swarm: { enabled: true }, other: { enabled: true } } }, /holds more/],
    ['its config gains permissions', 'config.json', { permissions: { allow: ['command(*)'] } }, /holds more/],
    ["its config turns on Google Cloud's own sign-in", 'config.json', { enableAdc: true }, /holds more/],
    ['the project is given a folder', 'projects/default-cli-project.json', { id: 'x', projectResources: { folders: ['somewhere'] } }, /gives the project/],
    ['the project gains grants', 'projects/other.json', { id: 'x', permissionGrants: {} }, /gives the project/],
  ]) {
    const path = join(geminiHome, 'config', file);
    const was = (() => {
      try {
        return readFileSync(path);
      } catch {
        return null;
      }
    })();
    put(path, JSON.stringify(content));
    await refuses(label, why);
    if (was === null) drop(path);
    else put(path, was);
  }

  // Its helper, "restart always".
  helpers = 1;
  await refuses("its 'swarm' helper is running", /helper is running/);
  helpers = null;
  await refuses('the processes could not be listed', /could not be checked/);
  helpers = 0;
  reply = () => {
    helpers = 1;
    return { code: 0, out: answerOf({ status: 'SUCCESS', response: 'x' }), err: '', timedOut: false };
  };
  const after = await asked();
  ok('the helper started during the run: the answer is thrown away', /thrown away.*helper/.test(after.why), after.why);
  helpers = 0;
  reply = () => ({ code: 0, out: answerOf({ status: 'SUCCESS', response: 'nothing found' }), err: '', timedOut: false });

  // The real look at the processes, with Node standing in for the helper.
  const realEnv = agy.strippedEnv(ownVars);
  const helperHome = join(base, 'helper');
  put(join(helperHome, 'main.mjs'), 'setTimeout(() => {}, 90_000);');
  const quiet = agy.exeFacts.sidecar(realEnv);
  ok('the processes can be listed with the stripped environment', Number.isInteger(quiet), String(quiet));
  const stand1 = spawn(execPath, ['main.mjs'], { cwd: helperHome, stdio: 'ignore' });
  const stand2 = spawn(execPath, [join(helperHome, 'main.mjs')], { cwd: helperHome, stdio: 'ignore' });
  try {
    await new Promise((done) => setTimeout(done, 1500));
    const seenNow = agy.exeFacts.sidecar(realEnv);
    ok('a bare "node main.mjs" is seen, another program\'s main.mjs by its full path is not', seenNow === quiet + 1, `${quiet} then ${seenNow}`);
  } finally {
    stand1.kill();
    stand2.kill();
  }

  // Signed out: never run at all (a run would start a sign-in).
  signedIn = false;
  await refuses('no sign-in kept in Windows', /^not signed in$/);
  signedIn = true;
  ok('the real look finds no entry under a name nothing uses', agy.exeFacts.signedIn(realEnv, 'debaser-check:no-such-entry') === false);

  // A folder it was told to trust: the room and nothing else, as its first screen wrote it.
  setSettings({ ...locked(), trustedWorkspaces: [room.toUpperCase().replace(/\\/g, '/')] });
  ok('trusting the room is accepted, however the path is written', (await asked()).why === '', (await asked()).why);
  for (const [label, trusted] of [['another folder', [room, home]], ['the folder above the room', [stateDir]], ['not a list', 'all']]) {
    setSettings({ ...locked(), trustedWorkspaces: trusted });
    await refuses(`it trusts ${label}`, /trust a folder besides its room/);
  }
  setSettings(locked());

  // The lists of plugins it fetched when signed in are only lists.
  put(join(geminiHome, 'antigravity-cli', 'cache', 'marketplaces', 'official', 'marketplace.json'), '{ "plugins": [] }');
  ok('a fetched list of plugins is not a refusal', (await asked()).why === '', (await asked()).why);

  // Where it looks for the program: a real folder beside its room, never AppData.
  const bare = { stateDir: join(base, 'elsewhere'), host: 'SERVER', from, geminiHome, facts, run };
  ok('with nothing in its folder it is not installed, whatever AppData holds', /not installed/.test(agy.agyProvider(bare).available() ?? ''));
  put(join(base, 'elsewhere', 'agy', 'bin', 'agy.exe'), 'x');
  ok('the program is looked for under the free models\' own folder', agy.agyProvider(bare).available() === null);

  // The room.
  put(join(room, 'AGENTS.md'), 'x');
  await refuses('the room is not empty', /not empty/);
  drop(join(room, 'AGENTS.md'));
  put(join(room, '.agents', 'hooks.json'), '{}');
  await refuses('a hidden folder in the room', /not empty/);
  drop(join(room, '.agents'));
  mkdirSync(join(stateDir, '.git'));
  await refuses('the room is inside a repository', /inside a repository/);
  drop(join(stateDir, '.git'));
  drop(room);
  await refuses('the room is gone', /missing/);
  mkdirSync(room);

  // The input, a second time, behind the gate.
  await refuses('a key-shaped string in the input', /holds .*key/i, undefined, { ...request, prompt: `const k = '${madeUpKey}'` });
  await refuses('an env file value in the input', /env file/, undefined, { ...request, prompt: `const k = '${envSecret}'` });

  // What comes back.
  const failsWith = async (label, result, why) => {
    reply = () => result;
    const got = await asked();
    ok(label, why.test(got.why), JSON.stringify(got));
  };
  // Its own words, as it printed them on SERVER signed out: a link, then a wait for a code.
  await failsWith('not signed in is just "not signed in"', { code: 1, out: '', err: 'Authentication required. Please visit the URL to log in:\n  link\n\nWaiting for authentication (timeout 60s)...\n', timedOut: false }, /^not signed in$/);
  ok('the runner is told to stop it as soon as it asks for a sign-in', runs[0].stopOn?.test('Authentication required. Please visit'));
  const signedOut = await make().ask(request).catch((error) => error);
  ok('and it is then left alone for hours', signedOut.forSeconds >= 3600, String(signedOut.forSeconds));
  await failsWith('an answer that only talks about authentication is still an answer', { code: 0, out: answerOf({ status: 'SUCCESS', response: 'line 3: authentication required is never checked' }), err: '', timedOut: false }, /^$/);
  await failsWith('not signed in, said in the result', { code: 1, out: answerOf({ status: 'ERROR', error: 'authentication required' }), err: '', timedOut: false }, /^not signed in$/);
  await failsWith('an error result is not an answer', { code: 1, out: answerOf({ status: 'ERROR', error: 'something broke', response: 'half' }), err: '', timedOut: false }, /it failed \(ERROR\)/);
  // Fleet rules, 2026-12-01 (the coordinator): any quota or limit reply from it is held until the next day: the free key, then the PC, take over.
  await failsWith('a quota reply in the result is held', { code: 1, out: answerOf({ status: 'ERROR', error: 'RESOURCE_EXHAUSTED: quota exceeded for this account' }), err: '', timedOut: false }, /quota or limit/);
  const quota = await make().ask(request).catch((error) => error);
  ok('held until the next UTC day, an hour at least', quota.forSeconds >= 3600 && quota.forSeconds <= 86_400, String(quota.forSeconds));
  await failsWith('a rate limit said on its error stream is held too', { code: 1, out: '', err: 'Error 429: Too Many Requests, rate limit reached', timedOut: false }, /quota or limit/);
  await failsWith('an answer that only talks about a quota is still an answer', { code: 0, out: answerOf({ status: 'SUCCESS', response: 'the quota check on line 4 is wrong' }), err: '', timedOut: false }, /^$/);
  await failsWith('no result line is not an answer', { code: 0, out: 'words\n', err: '', timedOut: false }, /it failed/);
  await failsWith('an empty answer is not an answer', { code: 0, out: answerOf({ status: 'SUCCESS', response: ' ' }), err: '', timedOut: false }, /nothing/);
  await failsWith("its filter's refusal is not a review", { code: 0, out: answerOf({ status: 'SUCCESS', response: "This request was blocked by Gemini's filters. They can occasionally trigger by mistake." }), err: '', timedOut: false }, /filter blocked/);
  await failsWith('too slow',{ code: null, out: '', err: '', timedOut: true }, /no answer in 60 s/);
  reply = () => ({ code: 0, out: answerOf({ status: 'SUCCESS', response: 'fine' }, [{ event: 'step_update', step_update: { step_type: 'tool', tool_name: 'view_file' } }]), err: '', timedOut: false });
  const reached = await make().ask(request);
  ok('a tool it reached for is said beside the answer', /reached for a tool.*view_file/.test(reached.text), reached.text);
  const good = () => ({ code: 0, out: answerOf({ status: 'SUCCESS', response: 'agy says' }), err: '', timedOut: false });
  reply = () => {
    setSettings({ toolPermission: 'always-proceed' });
    return good();
  };
  let got = await asked();
  ok('locks lost during the run: the answer is thrown away', /thrown away/.test(got.why), got.why);
  setSettings(locked());
  reply = () => {
    put(join(room, 'left.txt'), 'x');
    return good();
  };
  got = await asked();
  ok('something left in the room: the answer is thrown away', /thrown away.*not empty/.test(got.why), got.why);
  drop(join(room, 'left.txt'));
  reply = good;

  // The runner itself, with Node standing in for the program.
  const script = join(base, 'stand-in.cjs');
  put(script, "let all=''; process.stdin.on('data',(c)=>all+=c).on('end',()=>{ if (all.includes('sleep')) return setTimeout(()=>{}, 60000); const { env } = process; console.log(JSON.stringify({ all, names: Object.keys(env), cwd: process.cwd() })); });");
  const env = agy.strippedEnv({ ...from, SystemRoot: ownVars.SystemRoot });
  const real = await agy.runAgy({ command: execPath, args: [script], input: 'hello\n', env, cwd: room, maxMs: 30_000 });
  const seen = JSON.parse(real.out || '{}');
  ok('the runner gives the words on stdin, in the room, with the stripped environment only', real.code === 0 && seen.all === 'hello\n' && seen.cwd.toLowerCase().endsWith('agy-room') && !seen.names.some((n) => /SUPABASE|GEMINI|DATABASE|ANTHROPIC|CLAUDE|TOKEN|KEY/i.test(n)), JSON.stringify(seen.names));
  const asking = join(base, 'asking.cjs');
  put(asking, "process.stderr.write('Authentication required. Please visit the URL'); setTimeout(()=>{}, 60000);");
  const began = Date.now();
  const asks = await agy.runAgy({ command: execPath, args: [asking], input: '', env, cwd: room, maxMs: 30_000, stopOn: /authentication required/i });
  ok('the runner stops a sign-in request at once', asks.stopped && !asks.timedOut && Date.now() - began < 15_000, JSON.stringify({ ...asks, ms: Date.now() - began }));
  const before = Date.now();
  const slow = await agy.runAgy({ command: execPath, args: [script], input: 'sleep\n', env, cwd: room, maxMs: 1500 });
  ok('the runner stops it at the limit', slow.timedOut && Date.now() - before < 20_000, JSON.stringify({ ...slow, ms: Date.now() - before }));

  // The switchboard: step A answers whenever Google's tool does not.
  const calls = [];
  let agyAnswers = true;
  const stand = (name) => ({
    name,
    outside: true,
    available: () => null,
    async ask() {
      calls.push(name);
      if (name === 'agy' && !agyAnswers) throw new Skip('not used: its room folder is not empty');
      return { text: `${name} says`, model: `${name}-model`, tokensIn: 1, tokensOut: 1 };
    },
  });
  const state = makeState(join(base, 'ledger'));
  const board = (more) => makeSwitchboard({ root: ROOT, state, secrets: [], providers: [stand('agy'), stand('gemini')], ...more });
  const review = (b, text = 'a diff') => b.ask('review', { text, privacy: 'outside-ok' });
  let answer = await review(board({ agyRoute: false }));
  ok('switched off, only the free key is asked', answer.ok && calls.join() === 'gemini', calls.join());
  calls.length = 0;
  answer = await review(board({}));
  ok('left alone, the switchboard follows the switch in agy.mjs', answer.ok && calls.join() === (agy.AGY_ROUTE ? 'agy' : 'gemini'), calls.join());
  calls.length = 0;
  answer = await review(board({ agyRoute: true }), 'a long diff line\n'.repeat(4000));
  ok('switched on, Google\'s tool is asked first, a long diff too', answer.ok && answer.provider === 'agy' && calls.join() === 'agy', calls.join());
  calls.length = 0;
  agyAnswers = false;
  answer = await review(board({ agyRoute: true }));
  ok('passed over: step A answers at once, and why is said', answer.ok && answer.provider === 'gemini' && calls.join() === 'agy,gemini' && /not empty/.test(answer.tried?.[0]?.why ?? ''), JSON.stringify(answer));
  ok('and the ledger has the line', state.ledger().some((l) => l.kind === 'review' && l.provider === 'agy' && l.ok === false && /not empty/.test(l.why)));
  const signedOutState = makeState(join(base, 'signed-out'));
  let tries = 0;
  const out = { name: 'agy', outside: true, available: () => null, async ask() { tries += 1; throw new Skip('not signed in', 12 * 3600); } };
  const signedOutBoard = makeSwitchboard({ root: ROOT, state: signedOutState, secrets: [], providers: [out, stand('gemini')], agyRoute: true });
  await review(signedOutBoard);
  answer = await review(signedOutBoard);
  ok('signed out: tried once, then left alone, step A still answering', tries === 1 && answer.ok && answer.provider === 'gemini' && /skipped until/.test(answer.tried[0]?.why ?? '') && !signedOutState.blocked('gemini'), JSON.stringify({ tries, tried: answer.tried }));
  agyAnswers = true;
  for (let i = 0; i < 10; i += 1) state.record({ kind: 'review', provider: 'agy', ok: true });
  calls.length = 0;
  answer = await review(board({ agyRoute: true }));
  ok('its own day\'s share, after which step A answers', answer.ok && calls.join() === 'gemini', calls.join());
  calls.length = 0;
  answer = await board({ agyRoute: true }).ask('explain', { text: 'words', privacy: 'outside-ok' });
  // Luke, 2026-12-01: his Gemini for extra: a reading job that may leave goes to it first; drafting and local-only work never do.
  ok('a reading job that may leave is given to it first', calls.join() === 'agy', calls.join());
  calls.length = 0;
  await board({ agyRoute: true }).ask('explain', { text: 'words' });
  await board({ agyRoute: true }).ask('code', { text: 'words', privacy: 'outside-ok' });
  ok('drafting and local-only work are never given to it', !calls.includes('agy'), calls.join());

  drop(base);
  console.log(`free models agy: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.stack}`);
  console.log(`free models agy: ${passed} passed, ${failed + 1} failed`);
  process.exit(1);
});
