/*
 * The end-of-turn typecheck hook (.claude/hooks/guard.cjs) when tsc is cut off at its time limit (Luke, 2026-12-02: "Yes,
 * reword it (Recommended)"): it says "cut off at the time limit, not judged" and lets the turn end, instead of sending the
 * session back with an empty "Fix these". A real error still sends it back with its lines.
 * A pretend project folder with a pretend tsc: one that never finishes, one that prints an error and exits 2.
 *   node Temp/check-guard-cutoff.cjs            (GUARD_FILE=<path> tests another copy of the hook)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const GUARD = process.env.GUARD_FILE || path.join(__dirname, '..', '.claude', 'hooks', 'guard.cjs');
const made = [];

function project(tscBody) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-cutoff-'));
  made.push(dir);
  fs.mkdirSync(path.join(dir, 'node_modules', 'typescript', 'bin'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'node_modules', 'typescript', 'bin', 'tsc'), tscBody);
  fs.mkdirSync(path.join(dir, 'app'));
  fs.writeFileSync(path.join(dir, 'app', 'x.ts'), 'export const x = 1;\n');
  fs.writeFileSync(path.join(dir, 'tsconfig.json'), '{}\n');
  // A turn: Luke's prompt, then an Edit of a .ts file, so the hook runs the typecheck.
  const transcript = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(
    transcript,
    [
      { type: 'user', message: { role: 'user', content: 'change x' } },
      { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'Edit', input: { file_path: 'app/x.ts', old_string: '1', new_string: '2' } }] } },
    ]
      .map((line) => JSON.stringify(line))
      .join('\n') + '\n',
  );
  return { dir, transcript };
}

function stopHook({ dir, transcript }) {
  const run = spawnSync(process.execPath, [GUARD, 'stop'], {
    input: JSON.stringify({ transcript_path: transcript, stop_hook_active: false }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, GUARD_TSC_TIMEOUT_MS: '2000' },
    encoding: 'utf8',
    timeout: 240000,
  });
  const text = (run.stdout || '').trim();
  return text === '' ? {} : JSON.parse(text);
}

let failed = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (failure) {
    failed += 1;
    console.log(`  FAIL ${name}: ${failure.message.split('\n').slice(0, 3).join(' ').slice(0, 300)}`);
  }
}

try {
  const slow = stopHook(project('setTimeout(() => {}, 600000);\n'));
  check('cut off: says "cut off at the time limit, not judged"', () => assert.match(String(slow.systemMessage), /cut off at the time limit, not judged/));
  check('cut off: the session is not sent back', () => assert.notEqual(slow.decision, 'block'));
  check('cut off: no empty "Fix these"', () => assert.doesNotMatch(JSON.stringify(slow), /Fix these/));

  const broken = stopHook(project("process.stdout.write('app/x.ts(1,1): error TS2307: Cannot find module \\'y\\'.\\n'); process.exit(2);\n"));
  check('a real error: the session is sent back', () => assert.equal(broken.decision, 'block'));
  check('a real error: its line is listed', () => assert.match(String(broken.reason), /app\/x\.ts\(1,1\): error TS2307/));
} finally {
  for (const dir of made) {
    fs.rmSync(dir, { recursive: true, force: true });
    const key = crypto.createHash('sha1').update(dir).digest('hex');
    for (const ext of ['json', 'tsbuildinfo']) fs.rmSync(path.join(os.tmpdir(), 'debaser-typecheck', `${key}.${ext}`), { force: true });
  }
}
if (failed > 0) process.exitCode = 1;
else console.log('guard cut-off: ok');
