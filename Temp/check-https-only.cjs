// HTTPS ONLY (R1219-01): http://debaser.site/<page> moves to https://debaser.site/<page>, only on Cloudflare's positive proof.
// Usage: node Temp/check-https-only.cjs   (starts its own `next dev` on a free port >= 3400, stops it by its own pid)
const http = require('node:http');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const only = process.argv.slice(2); // optional step numbers

function freePort(from) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(freePort(from + 1)));
    s.listen(from, '127.0.0.1', () => s.close(() => resolve(from)));
  });
}
function get(port, p, headers) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method: 'GET', headers }, (res) => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location || '' }));
    });
    req.on('error', reject);
    req.setTimeout(180000, () => req.destroy(new Error('timeout')));
    req.end();
  });
}

(async () => {
  // A worktree's node_modules is a junction out of the worktree, which Turbopack refuses: widen its root for this run
  // only (the config file is put back on exit).
  const cfgPath = path.join(root, 'next.config.ts');
  const cfgOriginal = fs.readFileSync(cfgPath, 'utf8');
  const restore = () => { try { fs.writeFileSync(cfgPath, cfgOriginal); } catch {} };
  const target = fs.realpathSync(path.join(root, 'node_modules'));
  if (!target.toLowerCase().startsWith(root.toLowerCase())) {
    const line = `const nextConfig: NextConfig = {\n  turbopack: { root: ${JSON.stringify(path.dirname(target))} },`;
    fs.writeFileSync(cfgPath, cfgOriginal.replace('const nextConfig: NextConfig = {', () => line));
  }
  process.on('exit', restore);
  const port = await freePort(3400);
  const server = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: root, stdio: 'ignore', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
    // Elsewhere than Windows the server gets a process group of its own, so that its workers stop with it.
    detached: process.platform !== 'win32',
  });
  const stop = () => {
    try {
      if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
      else process.kill(-server.pid);
    } catch {}
  };
  process.on('exit', stop);
  let up = false;
  for (let i = 0; i < 120 && !up; i++) {
    try { await get(port, '/api/version', { host: 'localhost' }); up = true; } catch { await new Promise((r) => setTimeout(r, 1000)); }
  }
  if (!up) { console.log('FAIL server did not start'); stop(); process.exit(1); }

  const live = 'debaser.site';
  const steps = [
    ['1 http on debaser.site /forum?tag=x -> 307 to https same path+query', '/forum?tag=x', { host: live, 'cf-visitor': '{"scheme":"http"}' }, 307, 'https://debaser.site/forum?tag=x'],
    ['2 https on debaser.site -> 200 (no loop)', '/forum?tag=x', { host: live, 'cf-visitor': '{"scheme":"https"}' }, 200],
    ['3 no cf-visitor, x-forwarded-proto http -> 200 (loop guard)', '/forum?tag=x', { host: live, 'x-forwarded-proto': 'http' }, 200],
    ['4 localhost host, cf-visitor http -> 200', '/forum?tag=x', { host: `localhost:${port}`, 'cf-visitor': '{"scheme":"http"}' }, 200],
    ['5 /api/version with cf-visitor http -> 200', '/api/version', { host: live, 'cf-visitor': '{"scheme":"http"}' }, 200],
    ['6 deeper page /lore http -> 307', '/lore', { host: live, 'cf-visitor': '{"scheme":"http"}' }, 307, 'https://debaser.site/lore'],
    ['7 root / http -> 307', '/', { host: live, 'cf-visitor': '{"scheme":"http"}' }, 307, 'https://debaser.site/'],
  ];
  let bad = 0;
  let ran = 0;
  for (const [name, p, headers, status, loc] of steps) {
    if (only.length && !only.includes(name[0])) continue;
    const r = await get(port, p, headers);
    ran += 1;
    const ok = r.status === status && (loc === undefined || r.location === loc);
    if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name} (got ${r.status} ${r.location})`);
  }
  stop();
  console.log(`${ran} steps ran, ${bad} failed`);
  // A run that asked nothing proves nothing.
  process.exit(bad || !ran ? 1 : 0);
})();
