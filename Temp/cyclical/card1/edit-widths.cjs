// Card 1: the bar's changing words keep fixed widths, so the strip's keys never jump rows as the numbers change.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..', '..');
const edit = (rel, pairs) => {
  const f = path.join(root, rel);
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`anchor in ${rel}: ${a.slice(0, 60)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s.replace(/\n/g, nl));
  console.log('ok', rel);
};
edit('app/components/backdrops/SandboxStrip.tsx', [
  ['<span className="text-ink-bar" data-sandbox-speed="">', '<span className="sandbox-word sandbox-asked text-ink-bar" data-sandbox-speed="">'],
  ["<span className={short ? 'sandbox-short' : 'text-ink-bar'} data-sandbox-running=\"\"", "<span className={`sandbox-word sandbox-running ${short ? 'sandbox-short' : 'text-ink-bar'}`} data-sandbox-running=\"\""],
  ['<span className="text-ink-bar" data-sandbox-behind="">', '<span className="sandbox-word sandbox-behind text-ink-bar" data-sandbox-behind="">'],
]);
edit('app/globals.css', [
  ['.sandbox-short {\n', '/* Card 1: the changing words hold their room (13, 21 and 29 letters), so nothing on the strip moves as they change. */\n.sandbox-word {\n  display: inline-block;\n  white-space: nowrap;\n}\n\n.sandbox-asked {\n  min-width: calc(var(--spacing) * 26);\n}\n\n.sandbox-running {\n  min-width: calc(var(--spacing) * 42);\n}\n\n.sandbox-behind {\n  min-width: calc(var(--spacing) * 58);\n}\n\n.sandbox-short {\n'],
]);
