/*
 * THE SITE WALK's runner: many browser drives against one mock server, one after the other, going on after a red one.
 *   node Temp/run-mock-drive.cjs Temp/site-walk/many.cjs room-link room-fit own-room ...
 * A drive that starts its own server is simply run. Each one's words go to Temp/shots/walk/<name>.log; at the end one line each:
 *   WALK <name> ok|RED|LONG <seconds> <the last thing it said, or the fault>
 * It ends well whatever the drives say: the lines are the answer.
 * (run-mock-drive.cjs reads these two from a drive's text, and switches the parts on that need it:
 *  NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock'  NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE = 'mock')
 */
const { spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const at = args.indexOf('--base');
const base = args[at + 1];
const names = args.filter((each, i) => i !== at && i !== at + 1);
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'shots', 'walk');
mkdirSync(OUT, { recursive: true });
const lines = [];
for (const name of names) {
  const file = path.join(ROOT, 'scripts', `drive-${name}.cjs`);
  if (!existsSync(file)) {
    lines.push(`WALK ${name} RED 0 no such drive`);
    continue;
  }
  const source = readFileSync(file, 'utf8');
  const began = Date.now();
  const ran = spawnSync(process.execPath, [file, ...(source.includes('--base') ? ['--base', base] : [])], { cwd: ROOT, encoding: 'utf8', timeout: 8 * 60_000, maxBuffer: 1 << 27, killSignal: 'SIGKILL' });
  const said = `${ran.stdout ?? ''}\n${ran.stderr ?? ''}`;
  writeFileSync(path.join(OUT, `${name}.log`), said);
  const words = said.split('\n').map((line) => line.trim()).filter(Boolean);
  const fault = words.find((line) => /^(?:FAIL|\[?RED|not ok|✗|NO )|AssertionError|TimeoutError|Timeout \d+ms|Error:/.test(line));
  const state = ran.error?.code === 'ETIMEDOUT' || ran.signal === 'SIGKILL' ? 'LONG' : ran.status === 0 ? 'ok' : 'RED';
  const line = `WALK ${name} ${state} ${Math.round((Date.now() - began) / 1000)} ${(state === 'ok' ? words.at(-1) : (fault ?? words.at(-1)) ?? '').slice(0, 260)}`;
  lines.push(line);
  console.log(line);
}
console.log(`\n${lines.length} drives: ${lines.filter((line) => / ok \d/.test(line)).length} ok`);
console.log(lines.join('\n'));
writeFileSync(path.join(OUT, 'answers.txt'), lines.join('\n'));
