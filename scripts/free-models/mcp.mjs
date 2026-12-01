/*
 * FREE MODELS: the ask tool for Claude sessions, a small MCP server (stdio, one JSON message a line), listed in
 * `.mcp.json`. Four tools: fm_map, fm_find, fm_explain, fm_summarise. Answers are short and are drafts. `npm run ask`
 * is the same switchboard for agents without MCP.
 */
import { createInterface } from 'node:readline';
import { describe, find } from './code-map.mjs';
import { makeSwitchboard, Refused, ROOT } from './switchboard.mjs';

const string = (description) => ({ type: 'string', description });
export const TOOLS = [
  {
    name: 'fm_map',
    description: 'The code map entry for one repository file: what it is for, what it touches, what it imports and what imports it. Free and instant. Use it before reading a file.',
    inputSchema: { type: 'object', properties: { path: string("Path from the repository root, or absolute. From a worktree give the absolute path: a path from the root reads the main checkout's copy") }, required: ['path'] },
  },
  {
    name: 'fm_find',
    description: 'Which repository files are about something, from the code map. Free and instant. Use it before searching widely.',
    inputSchema: { type: 'object', properties: { question: string('A few words about what you are looking for') }, required: ['question'] },
  },
  {
    name: 'fm_explain',
    description: 'A free model reads files and answers a question about them, so you need not read them whole. Good for long files and failed logs. The answer is a draft: check what matters. May say no free model is available; then carry on without it.',
    inputSchema: { type: 'object', properties: { paths: { type: 'array', items: { type: 'string' }, description: "Files, absolute or from the repository root. From a session's own worktree give absolute paths: a path from the root reads the main checkout's copy" }, question: string('What you want to know') }, required: ['paths', 'question'] },
  },
  {
    name: 'fm_summarise',
    description: 'A free model summarises text you pass in. Set outside_ok only for repository code or docs; anything from the database, logs or notes stays on the house graphics card.',
    inputSchema: { type: 'object', properties: { text: string('The text'), question: string('What the summary is for'), outside_ok: { type: 'boolean' } }, required: ['text'] },
  },
];

export async function callTool(board, name, args = {}) {
  if (name === 'fm_map') return describe(board.state, String(args.path ?? ''));
  if (name === 'fm_find') return find(board.state, String(args.question ?? ''));
  const kind = name === 'fm_explain' ? 'explain' : name === 'fm_summarise' ? 'summarise' : null;
  if (!kind) throw new Error(`no tool called ${name}`);
  const answer = await board.ask(kind, {
    question: String(args.question || (kind === 'explain' ? 'Explain this.' : 'Summarise this.')),
    files: kind === 'explain' ? (args.paths ?? []).map(String) : [],
    text: kind === 'summarise' ? String(args.text ?? '') : '',
    privacy: args.outside_ok ? 'outside-ok' : undefined,
    cwd: ROOT,
    totalMs: 150_000,
    // A session waits on fm_explain: the first two free models that may take it are asked at once (R1130-75 step 4).
    race: kind === 'explain',
  });
  if (answer.ok) return `${answer.text}\n\n[${answer.model} (${answer.provider}), ${answer.seconds} s. A draft: check before relying on it.]`;
  return `No free model available; carry on without it. ${answer.tried.map((t) => `${t.provider}: ${t.why}`).join('; ')}`;
}

/** One JSON-RPC message in, the reply out (or null for a notification). */
export async function handle(board, message) {
  const { id, method, params } = message;
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  if (id === undefined || id === null) return null;
  if (method === 'initialize') return reply({ protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'free-models', version: '1.0.0' } });
  if (method === 'ping') return reply({});
  if (method === 'tools/list') return reply({ tools: TOOLS });
  if (method === 'tools/call') {
    try {
      return reply({ content: [{ type: 'text', text: await callTool(board, params?.name, params?.arguments) }] });
    } catch (error) {
      const why = error instanceof Refused ? `Refused: ${error.message}` : `Failed: ${error.message}`;
      return reply({ content: [{ type: 'text', text: why }], isError: true });
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `unknown method ${method}` } };
}

function serve() {
  process.env.FM_CALLER ||= 'mcp';
  const board = makeSwitchboard();
  const lines = createInterface({ input: process.stdin });
  lines.on('line', async (line) => {
    if (!line.trim()) return;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    const answer = await handle(board, message);
    if (answer) process.stdout.write(`${JSON.stringify(answer)}\n`);
  });
}

if (process.argv[1]?.endsWith('mcp.mjs')) serve();
