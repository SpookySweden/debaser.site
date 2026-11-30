/*
 * FREE MODELS: the model bake-off (SPEC decision 9: "Yes, test and keep best"). The same 20 code questions to each model
 * on the gaming PC's card, answers checked by pattern, none of them run. Needs the guard (or any Ollama) serving there.
 *   node scripts/free-models/bakeoff.mjs <model> [<model>...]     downloads a missing one, asks, scores
 *   node scripts/free-models/bakeoff.mjs --keep <model>          the switchboard and filler use this one from now on
 *   node scripts/free-models/bakeoff.mjs --remove <model>        take a loser off the PC
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gamingPc } from './pc.mjs';
import { takeGpu } from './providers.mjs';
import { makeState } from './state.mjs';

const code = (...lines) => `\n\`\`\`js\n${lines.join('\n')}\n\`\`\``;
/** `[question, pattern the answer must match]`. Each is answered with one short line, so a pattern can judge it. */
export const QUESTIONS = [
  [`What does this print?${code('console.log([1, 2, 3, 4].filter((n) => n % 2).map((n) => n * 10));')}`, /\[\s*10\s*,\s*30\s*\]/],
  [`What does this print?${code('const a = [10, 1, 2];', 'console.log(a.sort());')}`, /\[?\s*1\s*,\s*10\s*,\s*2\s*\]?/],
  [`What does this print?${code('for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));')}`, /3\D+3\D+3|3\b[^0-9]*(three times|thrice|3 times)/i],
  [`What is printed, in order?${code('console.log(1);', 'setTimeout(() => console.log(2));', 'Promise.resolve().then(() => console.log(3));', 'console.log(4);')}`, /1\D+4\D+3\D+2/],
  [`This should return the last item. Which expression replaces the wrong one?${code('const last = (xs) => xs[xs.length];')}`, /xs\.length\s*-\s*1|at\(\s*-1\s*\)/],
  [`What does this print?${code("console.log(typeof null, typeof [], typeof undefined);")}`, /object\W+object\W+undefined/],
  [`What does this print?${code('const o = { a: { b: 1 } };', 'const c = { ...o };', 'c.a.b = 2;', 'console.log(o.a.b);')}`, /\b2\b/],
  [`What is missing here so errors are caught? Answer with the one keyword.${code('async function f() {', '  try { return fetch(url); } catch (e) { return null; }', '}')}`, /\bawait\b/i],
  [`What does this print?${code('console.log("5" + 3 - 2);')}`, /\b51\b/],
  [`Which one of "ab12", "12ab", "ab" matches /^[a-z]+\\d+$/? Answer with that string only.`, /^(?![\s\S]*12ab)[\s\S]*ab12/],
  [`What is the time complexity of binary search? Answer in big-O notation.`, /O\(\s*log\s*\(?\s*n/i],
  [`In SQL, which clause filters groups after GROUP BY? One word.`, /\bhaving\b/i],
  [`In Postgres Row Level Security, which clause of CREATE POLICY checks the NEW row on insert?`, /with\s+check/i],
  [`In React, which hook keeps a value between renders without causing a re-render? Its name only.`, /useRef/],
  [`In TypeScript, what is the type of x?${code('const x = ["a", "b"] as const;')}`, /readonly\s*\[\s*["']a["']\s*,\s*["']b["']\s*\]/],
  [`This debounce never fires while calls keep coming. Is that the expected behaviour of a debounce? yes or no.`, /\byes\b/i],
  [`What does this print?${code('const m = new Map([["a", 1]]);', 'console.log(m["a"], m.get("a"));')}`, /undefined\W+1/],
  [`What does git command "git rebase origin/main" do to your local commits, in one sentence?`, /replay|re-?appl|on top|moves/i],
  [`Name the bug in one line.${code('let total = 0;', '[1, 2, 3].forEach(async (n) => { await save(n); total += n; });', 'console.log(total);')}`, /forEach|await|before|async/i],
  [`What does this return for n = 5?${code('const f = (n) => n <= 1 ? 1 : n * f(n - 1);')}`, /\b120\b/],
];

const SYSTEM = 'Answer in one short line. No explanation unless asked.';
const think = (model) => (/^(qwen3|gemma4|deepseek|nemotron)/.test(model) ? { think: false } : /^gpt-oss/.test(model) ? { think: 'low' } : {});

async function api(url, path, body, ms) {
  const response = await fetch(`${url}${path}`, { method: path === '/api/delete' ? 'DELETE' : body ? 'POST' : 'GET', signal: AbortSignal.timeout(ms), headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw new Error(`ollama ${response.status} on ${path}`);
  return path === '/api/delete' ? null : response.json();
}

export const score = (index, answer) => QUESTIONS[index][1].test(answer);

async function main() {
  const args = process.argv.slice(2);
  const state = makeState();
  if (args[0] === '--keep') {
    writeFileSync(join(state.dir, 'local-model.json'), JSON.stringify({ model: args[1], at: new Date().toISOString() }));
    return console.log(`The local model is now ${args[1]}.`);
  }
  const tunnel = await gamingPc.tunnel();
  if (!tunnel) throw new Error('Ollama on the PC did not answer');
  const release = takeGpu(state.dir);
  try {
    if (args[0] === '--remove') {
      await api(tunnel.url, '/api/delete', { model: args[1] }, 60_000);
      return console.log(`Removed ${args[1]}.`);
    }
    if (!release) throw new Error('the graphics card is on another job');
    for (const model of args) {
      const have = (await api(tunnel.url, '/api/tags', null, 10_000)).models.some((m) => m.name === model);
      if (!have) {
        console.log(`downloading ${model}...`);
        const pulled = await api(tunnel.url, '/api/pull', { model, stream: false }, 3 * 60 * 60_000);
        console.log(`  ${pulled.status}`);
      }
      // Load it first, so the first question is not charged with the loading.
      await api(tunnel.url, '/api/chat', { model, stream: false, ...think(model), options: { num_ctx: 12288, num_predict: 5 }, messages: [{ role: 'user', content: 'hi' }] }, 180_000);
      let right = 0;
      let tokens = 0;
      let ns = 0;
      const started = Date.now();
      const wrong = [];
      for (let i = 0; i < QUESTIONS.length; i += 1) {
        let answer = '';
        try {
          const body = await api(tunnel.url, '/api/chat', { model, stream: false, ...think(model), options: { temperature: 0, num_ctx: 12288, num_predict: 300 }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: QUESTIONS[i][0] }] }, 120_000);
          answer = String(body.message?.content ?? '');
          tokens += body.eval_count ?? 0;
          ns += body.eval_duration ?? 0;
        } catch (error) {
          answer = `(no answer: ${error.name})`;
        }
        if (score(i, answer)) right += 1;
        else wrong.push(`${i + 1}: ${answer.replace(/\s+/g, ' ').slice(0, 90)}`);
      }
      const running = (await api(tunnel.url, '/api/ps', null, 10_000)).models?.find((m) => m.name === model);
      const onGpu = running ? Math.round((running.size_vram / running.size) * 100) : 0;
      const row = { model, right, of: QUESTIONS.length, seconds: Math.round((Date.now() - started) / 1000), tokensPerSecond: ns ? Math.round(tokens / (ns / 1e9)) : 0, onGpuPercent: onGpu };
      console.log(JSON.stringify(row));
      for (const line of wrong) console.log(`   missed ${line}`);
      state.record({ kind: 'bakeoff', provider: 'local', ok: true, ...row });
    }
  } finally {
    release?.();
    tunnel.close();
  }
}

if (process.argv[1]?.endsWith('bakeoff.mjs')) main().catch((error) => {
  console.log(`Failed: ${error.message}`);
  process.exitCode = 1;
});
