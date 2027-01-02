// Eight turns end at once: ONE typecheck runs, and all eight have its answer. With a stand-in tsc in a folder of its own; nothing of the repo is read or run but guard.cjs.
//   node Temp/check-guard-turn.cjs [guard.cjs]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { spawn, execFileSync } = require('child_process');
const GUARD = path.resolve(process.argv[2] || path.join(__dirname, '..', '.claude', 'hooks', 'guard.cjs'));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-turn-')), count = path.join(root, 'count.txt');
const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
const kept = path.join(os.tmpdir(), 'debaser-typecheck', crypto.createHash('sha1').update(root).digest('hex'));
// The stand-in: says it ran, takes its time, and fails when `bad.txt` is there.
put('node_modules/typescript/bin/tsc', `const fs=require('fs');fs.appendFileSync(${JSON.stringify(count)},'x');const was=fs.existsSync(${JSON.stringify(path.join(root, 'bad.txt'))});setTimeout(()=>{if(was&&fs.existsSync(${JSON.stringify(path.join(root, 'bad.txt'))})){console.log("app/a.ts(1,1): error TS1: no");process.exit(2)}},Number(process.env.TAKES||1500));`);
put('app/a.ts', 'export const a = 1;\n');
put('app/b.ts', 'export const b = 1;\n');
const talk = (name, file) => put(name, `${JSON.stringify({ type: 'user', message: { content: 'go' } })}\n${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Edit', input: { file_path: file } }] } })}\n`);
talk('talk.jsonl', 'app/a.ts'); talk('other.jsonl', 'app/b.ts');
const turn = (env = {}, words = 'talk.jsonl') => new Promise((done) => {
  const p = spawn(process.execPath, [GUARD, 'stop'], { env: { ...process.env, CLAUDE_PROJECT_DIR: root, ...env }, windowsHide: true });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.on('close', (code) => done({ code, out }));
  p.stdin.end(JSON.stringify({ transcript_path: path.join(root, words) }));
});
const ran = () => { const n = fs.existsSync(count) ? fs.readFileSync(count, 'utf8').length : 0; fs.rmSync(count, { force: true }); return n; };
const many = (n, env) => Promise.all(Array.from({ length: n }, () => turn(env)));
const touch = () => { const t = new Date(Date.now() + 1000 * (touch.n = (touch.n || 0) + 5)); fs.utimesSync(path.join(root, 'app/a.ts'), t, t); };
let bad = 0;
const claim = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? ` (${more})` : ''}`); if (!ok) bad += 1; };
(async () => {
  try {
    let all = await many(8), n = ran();
    claim('eight at once: one check', n === 1, `${n} ran`);
    claim('all eight pass by it', all.every((r) => r.code === 0 && r.out === ''));
    await turn(); n = ran();
    claim('nothing changed: none runs', n === 0, `${n} ran`);
    touch(); put('bad.txt', 'x');
    all = await many(8); n = ran();
    claim('a broken file: one check, and all eight are sent back', n === 1 && all.every((r) => /"decision":"block"/.test(r.out)), `${n} ran`);
    // Whose mistake it is, with git's word for what is half written: a.ts has an error and is not committed.
    const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...a], { cwd: root, stdio: 'ignore' });
    git('init', '-q'); git('add', 'app'); git('commit', '-q', '-m', 'x'); put('app/a.ts', 'export const a = 2;\n'); touch();
    const two = await Promise.all([turn({}, 'other.jsonl'), turn({}, 'talk.jsonl'), turn({}, 'talk.jsonl')]); n = ran();
    claim('one check; whoever touched the broken file is sent back, by another\'s answer too; who did not, is not', n === 1 && two[0].out === '' && two.slice(1).every((r) => /"decision":"block"/.test(r.out)), `${n} ran`);
    fs.rmSync(path.join(root, 'bad.txt')); touch();
    // An edit while a check runs: its answer is not for the later files.
    const early = turn({ TAKES: '6000' });
    for (let k = 0; k < 200 && !fs.existsSync(count); k += 1) await new Promise((r) => setTimeout(r, 100));
    touch(); put('bad.txt', 'x');
    const after = await turn(); await early; n = ran();
    claim('an answer worked out before this turn\'s last edit is not taken', n === 2 && /"decision":"block"/.test(after.out), `${n} ran`);
    fs.rmSync(path.join(root, 'bad.txt')); touch();
    fs.writeFileSync(`${kept}.lock`, '999999');
    await turn(); n = ran();
    claim('a holder that is gone is passed over', n === 1, `${n} ran`);
    touch();
    fs.writeFileSync(`${kept}.lock`, String(process.pid));
    const late = await turn({ GUARD_TSC_TIMEOUT_MS: '8000' }); n = ran();
    claim('a wait that runs out says "not judged", and never passes in silence', n === 0 && /not judged/.test(late.out), late.out.slice(0, 60));
    fs.rmSync(`${kept}.lock`, { force: true });
    claim('no lock is left behind', !fs.existsSync(`${kept}.lock`));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    for (const end of ['.json', '.lock', '.tsbuildinfo']) fs.rmSync(kept + end, { force: true });
  }
  process.exit(bad ? 1 : 0);
})();
