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
$crimson = [bool](Get-Process 'CrimsonDesert')
$ollama = [bool](Get-Process 'ollama')
$vram = (nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits | Select-Object -First 1)
$heat = "$(nvidia-smi --query-gpu=temperature.gpu,fan.speed --format=csv,noheader,nounits | Select-Object -First 1)" -split ','
$gpuTemp = $heat[0].Trim() -as [int]
$gpuFan = $null
if ($heat.Count -gt 1) { $gpuFan = $heat[1].Trim() -as [int] }
$guard = $null
$s = Get-Content 'G:\\debaser-worker\\free-models\\status.json' -Raw | ConvertFrom-Json
if ($s) { $guard = @{ state = $s.state; age = [int](([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() - $s.at) / 1000); fan = $s.fan; fanSince = $s.fanSince } }
$jobs = 0
foreach ($f in @(Get-ChildItem 'G:\\debaser-worker\\slots\\*.lock') + @(Get-Item 'G:\\debaser-worker\\job.lock')) { if ($f) { $j = Get-Content $f.FullName -Raw | ConvertFrom-Json; if ($j -and $j.pid -and (Get-Process -Id $j.pid)) { $jobs++ } } }
$away = Get-Content 'G:\\debaser-worker\\model-given-away.json' -Raw | ConvertFrom-Json
$awayLeft = 0
if ($away -and $away.until) { $awayLeft = [int](($away.until - [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) / 1000) }
Write-Output ('FM ' + (@{ steam = [int]$steam; league = $league; crimson = $crimson; ollama = $ollama; vram = [int]$vram; gpuTemp = $gpuTemp; gpuFan = $gpuFan; guard = $guard; jobs = $jobs; awayLeft = $awayLeft } | ConvertTo-Json -Compress))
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

/**
 * Has the heavy-step lane taken the local model's memory? While two or more jobs run on the PC, or for two minutes after
 * the lane unloaded the model for a waiting job (G:\debaser-worker\model-given-away.json; card R1130-36, the coordinator's
 * decision of 2026-11-30), the filler treats the model as given away, as during a game, so nothing reloads it under the
 * jobs. A session's own question may still load it. '' when not.
 */
export const jobsHold = (probe) => (!probe ? '' : (probe.jobs ?? 0) >= 2 ? `the heavy-step lane (${probe.jobs} jobs on the PC)` : (probe.awayLeft ?? 0) > 0 ? 'the heavy-step lane (the model gave way to a waiting job)' : '');

/**
 * Why the PC's graphics card is too hot for the local model, or '' (2026-12-04; the same numbers as the PC's guard and the
 * heavy-step lane). 2026-12-11, Luke via coordinator-1211: "we can now use the gpu up to 90c": 90 °C or over, whatever the
 * fan reads (the guard's own pause then holds it until under 75). A card that could not be read: ''.
 */
export const cardTooHot = (probe) => {
  const temp = probe?.gpuTemp;
  if (typeof temp !== 'number') return '';
  if (temp >= 90) return `the graphics card on the PC is at ${temp} °C (fan ${probe.gpuFan ?? '?'}%)`;
  return '';
};

export const gamingPc = {
  /**
   * `{ steam, league, crimson, ollama, vram, guard: { state, age, fan, fanSince } | null, jobs, awayLeft }`, or null when the PC cannot be
   * reached. fan: the guard's fan watch, 'ok' or 'stopped' since fanSince (R1204-22).
   * jobs: heavy-step jobs running on the PC now; awayLeft: seconds the lane's "model gives way" hold has left (R1130-36).
   */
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
    // /t: with the process that holds the graphics card (llama-server).
    ssh('taskkill /f /t /im ollama.exe');
  },
  /** Asks the guard to stand aside for another job's own Ollama, for `seconds` (0 = give it back). */
  async lend(seconds) {
    const script = seconds > 0
      ? `Set-Content 'G:\\debaser-worker\\free-models\\lend.json' ('{"until":' + ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() + ${Math.round(seconds * 1000)}) + '}') -Encoding ascii`
      : `Remove-Item 'G:\\debaser-worker\\free-models\\lend.json' -ErrorAction SilentlyContinue`;
    return ssh('powershell -NoProfile -Command -', `${script}\n`).status === 0;
  },
  /**
   * Ends what of ours runs there for no running job, and names it: `{ ended: ['chrome.exe:123'] }`. Null when the PC could
   * not be asked, or its runner is from before it could.
   */
  async strays() {
    const out = ssh('node G:\\debaser-worker\\run-job-many.cjs strays', undefined, 120_000);
    const line = String(out.stdout ?? '').trim().split(/\r?\n/).pop();
    if (out.status !== 0 || !line?.startsWith('{')) return null;
    try {
      return JSON.parse(line);
    } catch {
      return null;
    }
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
