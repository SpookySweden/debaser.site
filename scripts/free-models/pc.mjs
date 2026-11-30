/*
 * FREE MODELS: the gaming PC, from SERVER. Same way in as LOCAL-TAGGING (SSH alias `gaming-pc`, Ollama on the PC's own
 * localhost, reached through a tunnel). Nothing here opens a port on the PC.
 */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const HOST = process.env.FM_PC_HOST ?? process.env.LOCAL_TAGGING_HOST ?? 'gaming-pc';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const PROBE = `
$ErrorActionPreference = 'SilentlyContinue'
$steam = (Get-ItemProperty 'HKCU:\\Software\\Valve\\Steam').RunningAppID
$league = [bool](Get-Process 'League of Legends')
$ollama = [bool](Get-Process 'ollama')
$vram = (nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits | Select-Object -First 1)
Write-Output ('FM ' + (@{ steam = [int]$steam; league = $league; ollama = $ollama; vram = [int]$vram } | ConvertTo-Json -Compress))
`;

const ssh = (command, input, timeout = 20_000) => spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', HOST, command], { encoding: 'utf8', timeout, windowsHide: true, input });

const freePort = () =>
  new Promise((done, failed) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
    server.on('error', failed);
  });

export const gamingPc = {
  /** `{ steam, league, ollama, vram }`, or null when the PC cannot be reached. */
  async probe() {
    const out = ssh('powershell -NoProfile -Command -', PROBE);
    const line = /^FM (\{.*\})\s*$/m.exec(out.stdout ?? '');
    if (out.status !== 0 || !line) return null;
    try {
      return JSON.parse(line[1]);
    } catch {
      return null;
    }
  },
  /** Starts Ollama there with a 5-minute unload (scripts/host/start-ollama.ps1). */
  async start() {
    const script = readFileSync(join(HERE, '..', 'host', 'start-ollama.ps1'), 'utf8');
    return ssh('powershell -NoProfile -Command -', script, 30_000).status === 0;
  },
  async stop() {
    ssh('taskkill /f /im ollama.exe');
  },
  /** `{ url, close() }` once Ollama answers through the tunnel, else null. */
  async tunnel() {
    const port = await freePort();
    const child = spawn('ssh', ['-o', 'BatchMode=yes', '-N', '-o', 'ExitOnForwardFailure=yes', '-L', `${port}:127.0.0.1:11434`, HOST], { stdio: 'ignore', windowsHide: true });
    const url = `http://127.0.0.1:${port}`;
    const close = () => child.kill();
    for (let tries = 0; tries < 20; tries += 1) {
      await sleep(500);
      const up = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
      if (up) return { url, close };
    }
    close();
    return null;
  },
};
