// Takes a helper's last words out of its transcript and files them: node save-notes.cjs <transcript> <out.md> "<title>"
const { readFileSync, writeFileSync } = require('node:fs');
const [, , from, to, title] = process.argv;
let last = '';
for (const line of readFileSync(from, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  let row; try { row = JSON.parse(line); } catch { continue; }
  const m = row.message;
  if (!m || m.role !== 'assistant' || !Array.isArray(m.content)) continue;
  const text = m.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  if (text.length > 1500) last = text;
}
if (!last) { console.error('nothing found'); process.exit(1); }
writeFileSync(to, `# ${title}\n\nGathered by a research helper for the thinker PLANET HAND, 2026-12-23. Its own marks of doubt are kept.\n\n${last}\n`);
console.log(`${to}: ${last.length} letters`);
