/*
 * WHAT HOLDS A PICTURE UP, on Windows: runs a command under Windows' own trace (every change of thread on every processor and why the old one stopped, every thread made ready and by whom, every page that had to come
 * back from disk) and says of each long picture how long its thread ran, how long it was ready and got no processor (and who had them), and how long it waited, for what, and who ended the wait.
 *   node Temp/holdup/held.cjs [over=35] -- node <script ...>
 * The command writes its pictures into the file named in HELD_FILE, one a line: {"from": ms since 1970, "to": ms, "own": ms of its thread's own processor time}. It only reads: the trace is switched on and off again, no
 * setting is changed. It needs administrator rights (it says so and ends) and leaves nothing behind; what a run left that was cut off, the next one clears away, and the trace stops by itself at 600 MB.
 * The trace knows every program on the machine; it stays there and is deleted. Said by name are only Windows' own, browsers and ours; any other is "another program" (names=1: by name, only with the owner's word).
 */
const { spawn, spawnSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const cut = process.argv.indexOf('--'), opt = Object.fromEntries(process.argv.slice(2, cut).map((a) => a.split('='))), command = process.argv.slice(cut + 1), OVER = Number(opt.over ?? 35);
if (process.platform !== 'win32' || cut < 0 || command[0] !== 'node') { console.log('on Windows: node Temp/holdup/held.cjs [over=35] -- <command ...>'); process.exit(2); }
const LOG = 'NT Kernel Logger', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'held-')), etl = path.join(dir, 'k.etl'), bin = path.join(dir, 'k.bin'), held = path.join(dir, 'pictures.jsonl');
// (Each program by its own name, so that the lane can read what is started: three that only read or switch the trace, and PowerShell for read.ps1 beside this file and one question about the battery.)
const HOW = { encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true }, answer = (r) => ({ ok: r.status === 0, said: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() });
const ASK = { logman: (a) => answer(spawnSync('logman', a, HOW)), powercfg: (a) => answer(spawnSync('powercfg', a, HOW)), powershell: (a) => answer(spawnSync('powershell', a, HOW)) }, ask = (c, a) => ASK[c](a);
const end = (code) => { ask('logman', ['stop', LOG, '-ets']); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* a file still held: the system's own clearing takes it */ } process.exit(code); };
const REASONS = ['Executive (the system, often the disk)', 'FreePage', 'PageIn (a page from disk)', 'PoolAllocation', 'DelayExecution (a sleep)', 'Suspended', 'UserRequest (an event or another thread)', 'Executive (the system, often the disk)', 'FreePage', 'PageIn (a page from disk)', 'PoolAllocation', 'DelayExecution (a sleep)', 'Suspended', 'UserRequest (an event or another thread)', 'EventPair', 'Queue (its next message)', 'LpcReceive', 'LpcReply (another program)', 'VirtualMemory', 'PageOut', 'Rendezvous', 'KeyedEvent (a lock)', 'Terminated', 'ProcessInSwap', 'CpuRateControl (held back by a limit)', 'CalloutStack', 'Kernel', 'Resource', 'PushLock (a lock in the system, often its memory)', 'Mutex', 'QuantumEnd', 'DispatchInt', 'Preempted', 'YieldExecution', 'FastMutex', 'GuardedMutex', 'Rundown', 'AlertByThreadId (a lock or Atomics.wait)', 'DeferredPreempt', 'PhysicalFault'];
/** What may be said by name. */
const OPEN = /^(node|chrome|msedge|msedgewebview2|firefox|System|Idle|Registry|MemCompression|MsMpEng|NisSrv|MpDefenderCoreService|dwm|csrss|smss|svchost|services|lsass|wininit|winlogon|explorer|conhost|audiodg|spoolsv|SearchIndexer|SearchHost|TiWorker|TrustedInstaller|WmiPrvSE|WMIADAP|CompatTelRunner|RuntimeBroker|sihost|taskhostw|dllhost|fontdrvhost|ntoskrnl|typeperf|logman|powershell|cmd|sshd|sshd-session|bash|git)(\.exe)?$/i;
const middle = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * at))] ?? NaN;

(async () => {
  console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} processors, ${(os.freemem() / 1024 ** 3).toFixed(1)} of ${(os.totalmem() / 1024 ** 3).toFixed(1)} GB free; ${ask('powercfg', ['/getactivescheme']).said.replace(/^.*?\(/, '(')}; ${ask('powershell', ['-NoProfile', '-Command', "$b = Get-CimInstance Win32_Battery; if ($b) { \"battery $($b.EstimatedChargeRemaining)%, status $($b.BatteryStatus) (2: on mains)\" } else { 'no battery' }"]).said}`);
  // What one of ours left that was cut off (its file lies in a folder held-*): switched off and cleared away. Anybody else's is let be.
  if (/[\\/]held-\w+[\\/]k\.etl/i.test(ask('logman', ['query', LOG, '-ets']).said.replace(/\s*\n\s*/g, ''))) ask('logman', ['stop', LOG, '-ets']);
  for (const old of fs.readdirSync(os.tmpdir())) if (/^held-\w{6}$/.test(old) && path.join(os.tmpdir(), old) !== dir && fs.existsSync(path.join(os.tmpdir(), old, 'k.etl'))) { try { fs.rmSync(path.join(os.tmpdir(), old), { recursive: true, force: true }); } catch { /* still held */ } }
  const running = ask('logman', ['query', LOG, '-ets']);
  if (running.ok) { console.log('NOTHING RAN: somebody else has the kernel trace on; it is left alone'); process.exit(3); }
  // process, thread, drivers' files, cswitch, drivers' turns (dpc, isr), dispatcher (who is made ready), hard page faults
  const on = ask('logman', ['start', LOG, '-p', 'Windows Kernel Trace', '0x2877', '-o', etl, '-ets', '-bs', '1024', '-nb', '16', '64', '-max', '600']);
  if (!on.ok) { console.log(`NOTHING RAN: the trace could not be switched on (it needs administrator rights): ${on.said.slice(0, 300)}`); fs.rmSync(dir, { recursive: true, force: true }); process.exit(3); }
  for (const sign of ['SIGINT', 'SIGTERM']) process.on(sign, () => end(130));
  const perf = spawn('typeperf', ['\\Processor Information(_Total)\\% Processor Performance', '\\Memory\\Available MBytes', '\\Memory\\Pages Input/sec', '\\Processor Information(_Total)\\% Processor Time', '-si', '1'], { windowsHide: true }); let counted = ''; perf.stdout.on('data', (d) => { counted += d; }); perf.on('error', () => {});
  const code = await new Promise((done) => { const c = spawn(process.execPath, command.slice(1), { env: { ...process.env, HELD_FILE: held }, stdio: 'inherit', windowsHide: true }); c.on('error', (e) => { console.log(String(e)); done(1); }); c.on('close', (n) => done(n ?? 1)); });
  perf.kill();
  ask('logman', ['stop', LOG, '-ets']);
  const pics = fs.existsSync(held) ? fs.readFileSync(held, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  if (pics.length === 0) { console.log(`the command ended with ${code} and wrote no picture into HELD_FILE`); end(1); }
  const rows = counted.split('\n').map((l) => [...l.matchAll(/"([^"]*)"/g)].map((m) => Number(m[1]))).filter((r) => r.length === 5 && !Number.isNaN(r[2])), col = (k) => rows.map((r) => r[k]).filter((v) => !Number.isNaN(v));
  if (rows.length) console.log(`each second: clock ${Math.min(...col(1)).toFixed(0)} to ${Math.max(...col(1)).toFixed(0)}% of its rated speed (middle ${middle(col(1)).toFixed(0)}), busy ${middle(col(4)).toFixed(0)}% in the middle, free memory ${Math.min(...col(2)).toFixed(0)} MB at the least, pages read from disk a second ${middle(col(3)).toFixed(0)} in the middle, ${Math.max(...col(3)).toFixed(0)} at the most`);
  console.log(`trace ${(fs.statSync(etl).size / 1e6).toFixed(0)} MB; ${ask('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'read.ps1'), etl, bin]).said}`);
  const files = [], turns = [], b = fs.readFileSync(bin), procOf = new Map(), names = new Map([[0, 'Idle']]), threadName = new Map();
  for (const l of fs.readFileSync(`${bin}.names`, 'utf8').replace(/^\uFEFF/, '').split('\n')) { const [k, id, name] = l.split('\t'); if (k === 'P') names.set(Number(id), name); if (k === 'T') threadName.set(Number(id), name); if (k === 'I') files.push([BigInt(id), BigInt(name), l.split('\t')[3]]); }
  const EPOCH = 11644473600000, sw = [], ready = [], faults = [];
  for (let o = 0; o + 28 <= b.length; o += 28) {
    const kind = b.readUInt16LE(o), cpu = b.readUInt16LE(o + 2), t = Number(b.readBigInt64LE(o + 4) / 10n) / 1000 - EPOCH, a = b.readUInt32LE(o + 12), c = b.readUInt32LE(o + 16);
    if (kind === 5) { turns.push({ cpu, t, code: b.readBigUInt64LE(o + 12), began: b.readBigInt64LE(o + 20) }); continue; }
    if (kind === 1) sw.push({ cpu, t, to: a, from: c, why: b.readInt8(o + 20), state: b.readInt8(o + 21), pri: b.readInt8(o + 22) }); else if (kind === 2) ready.push({ cpu, t, who: a }); else if (kind === 3) { if (a !== 0) procOf.set(c, a); } else if (kind === 4) faults.push({ t, tid: a });
  }
  // (The counter's own nought isn't known: the shortest turn of all is as good as none, and sets it.)
  const freq = Number(fs.readFileSync(`${bin}.freq`, 'utf8')) || 1e7; let nought = Infinity; for (const d of turns) { d.at = (Number(d.began) / freq) * 1000; nought = Math.min(nought, d.t - d.at); }
  const fileOf = new Map(), driver = (code) => { if (!fileOf.has(code)) fileOf.set(code, files.find(([base, size]) => code >= base && code < base + size)?.[2] ?? 'a driver without a name'); return fileOf.get(code); };
  const driven = new Map(); for (const d of turns) { d.from = d.at + nought; d.to = d.t; if (!driven.has(d.cpu)) driven.set(d.cpu, []); driven.get(d.cpu).push(d); } for (const list of driven.values()) list.sort((x, y) => x.to - y.to);
  if (turns.length) { const by = new Map(); for (const d of turns) { const k = driver(d.code), v = by.get(k) ?? [0, 0]; v[0] += d.to - d.from; v[1] = Math.max(v[1], d.to - d.from); by.set(k, v); } console.log(`drivers' turns on the processors: ${turns.length}; the longest single ones: ${[...by].sort((x, y) => y[1][1] - x[1][1]).slice(0, 6).map(([k, [sum, most]]) => `${k} ${most.toFixed(1)} ms (${sum.toFixed(0)} together)`).join(', ')}`); }
  sw.sort((x, y) => x.t - y.t); ready.sort((x, y) => x.t - y.t);
  const called = (tid) => { if (tid === 0) return 'Idle'; const name = names.get(procOf.get(tid)); if (name === undefined || name === '?') return 'a program without a name'; if (opt.names !== '1' && !OPEN.test(name)) return 'another program'; return `${name}${threadName.has(tid) ? ` "${threadName.get(tid)}"` : ''}`; };
  // Every stretch a thread ran, by processor.
  const runs = new Map(), byCpu = new Map(), last = new Map();
  for (const s of sw) { const l = last.get(s.cpu); if (l !== undefined && l.tid !== 0) { const r = { tid: l.tid, cpu: s.cpu, from: l.t, to: s.t, why: s.why, state: s.state }; if (!runs.has(l.tid)) runs.set(l.tid, []); runs.get(l.tid).push(r); } if (l !== undefined) { if (!byCpu.has(s.cpu)) byCpu.set(s.cpu, []); byCpu.get(s.cpu).push({ tid: l.tid, from: l.t, to: s.t }); } last.set(s.cpu, { tid: s.to, t: s.t }); }
  const inside = (list, a, z, take) => { let [lo, hi] = [0, list.length]; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].to <= a) lo = m + 1; else hi = m; } for (; lo < list.length && list[lo].from < z; lo += 1) take(list[lo], Math.min(z, list[lo].to) - Math.max(a, list[lo].from)); };
  // The pictures' thread: of all that ran, the one whose time in them comes nearest to what they say of their own.
  // (Windows counts a process's time in steps of 15.6 ms: one picture's own number says little, their sum is right.)
  const known = pics.filter((q) => q.own !== undefined && q.own !== null), want = known.reduce((s, q) => s + q.own, 0); let me = null;
  for (const [tid, list] of runs) { if (!/^node\.exe|chrome|msedge/i.test(names.get(procOf.get(tid)) ?? '')) continue; let sum = 0; for (const q of known) inside(list, q.from, q.to, (_, ms) => { sum += ms; }); const off = Math.abs(sum - want); if (sum > 0 && (me === null || off < me.off)) me = { tid, off, sum }; }
  if (me === null) { console.log('the pictures\' thread is not in the trace'); end(1); }
  console.log(`${pics.length} pictures, their thread ${me.tid} ran ${me.sum.toFixed(0)} ms in them (they say ${want.toFixed(0)})`);
  const mine = runs.get(me.tid), woken = ready.filter((r) => r.who === me.tid), onCpu = (cpu, t) => { let tid = null; inside(byCpu.get(cpu) ?? [], t - 0.0005, t + 0.0005, (r) => { tid ??= r.tid; }); return tid; };
  const all = { ms: 0, ran: 0, noCore: 0, waits: new Map(), had: new Map(), idle: 0 }, long = pics.filter((q) => q.to - q.from > OVER).sort((x, y) => y.to - y.from - (x.to - x.from));
  for (const q of long) {
    const segs = []; let i = mine.findIndex((r) => r.to > q.from); if (i < 0) continue; let ran = 0, noCore = 0; const waits = new Map(), wokeBy = new Map(), had = new Map(); let idle = 0;
    for (let k = i; k < mine.length && mine[k].from < q.to; k += 1) ran += Math.max(0, Math.min(q.to, mine[k].to) - Math.max(q.from, mine[k].from));
    // Between two runs: waiting until it was made ready, then ready until it ran.
    for (let k = Math.max(0, i - 1); k < mine.length - 1 && mine[k].to < q.to; k += 1) {
      const [a, z] = [mine[k].to, mine[k + 1].from]; if (z <= q.from || z <= a) continue;
      const asleep = mine[k].state === 5, call = asleep ? woken.find((r) => r.t >= a && r.t <= z) : undefined, up = asleep ? (call?.t ?? z) : a, clip = (x, y) => Math.max(0, Math.min(q.to, y) - Math.max(q.from, x));
      const w = clip(a, up), n = clip(up, z);
      if (w > 0) { const why = REASONS[mine[k].why] ?? `reason ${mine[k].why}`; waits.set(why, (waits.get(why) ?? 0) + w); if (call !== undefined && w > 1) { const by = called(onCpu(call.cpu, call.t) ?? -1); wokeBy.set(by, (wokeBy.get(by) ?? 0) + w); } }
      if (n > 0) { noCore += n; const [f, t] = [Math.max(q.from, up), Math.min(q.to, z)]; for (const [, list] of byCpu) inside(list, f, t, (r, ms) => { if (r.tid === 0) idle += ms; else if (r.tid !== me.tid) had.set(called(r.tid), (had.get(called(r.tid)) ?? 0) + ms); }); }
    }
    // Of the time it "ran": a driver had the processor under it.
    const under = new Map(); for (let k = i; k < mine.length && mine[k].from < q.to; k += 1) { const [a, z] = [Math.max(q.from, mine[k].from), Math.min(q.to, mine[k].to)]; inside(driven.get(mine[k].cpu) ?? [], a, z, (d, m) => { if (m > 0) under.set(driver(d.code), (under.get(driver(d.code)) ?? 0) + m); }); } const drove = [...under.values()].reduce((x, y) => x + y, 0); all.drove = (all.drove ?? 0) + drove;
    const ms = q.to - q.from, hard = faults.filter((f) => f.tid === me.tid && f.t >= q.from && f.t <= q.to).length;
    Object.assign(all, { ms: all.ms + ms, ran: all.ran + ran, noCore: all.noCore + noCore, idle: all.idle + idle }); for (const [m, to] of [[waits, all.waits], [had, all.had]]) for (const [k, v] of m) to.set(k, (to.get(k) ?? 0) + v);
    q.said = `${ms.toFixed(0)} ms: ran ${ran.toFixed(1)}${q.own === undefined ? '' : ` (says ${q.own.toFixed(1)})`}${drove > 0.5 ? `, ${drove.toFixed(1)} of it under a driver (${[...under].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')})` : ''}, ready without a processor ${noCore.toFixed(1)}${noCore > 1 ? ` (they had: ${[...had].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}; empty ${idle.toFixed(0)})` : ''}, waited ${[...waits.values()].reduce((x, y) => x + y, 0).toFixed(1)}${waits.size ? ` (${[...waits].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}${wokeBy.size ? `; ended by ${[...wokeBy].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k).join(', ')}` : ''})` : ''}${hard ? `, ${hard} pages from disk` : ''}`;
  }
  console.log(`over ${OVER} ms: ${long.length}`);
  for (const q of long.slice(0, Number(opt.show ?? 25))) console.log(`HELD at ${((q.from - pics[0].from) / 1000).toFixed(2)} s, ${q.said}`);
  if (long.length) console.log(`ALL ${long.length}: ran ${((100 * all.ran) / all.ms).toFixed(0)}% (${((100 * (all.drove ?? 0)) / all.ms).toFixed(0)}% under a driver), ready without a processor ${((100 * all.noCore) / all.ms).toFixed(0)}% (they had: ${[...all.had].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `${k} ${v.toFixed(0)} ms`).join(', ') || 'nobody'}), waited ${((100 * [...all.waits.values()].reduce((x, y) => x + y, 0)) / all.ms).toFixed(0)}%: ${[...all.waits].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `${k} ${v.toFixed(0)} ms`).join(', ') || 'nothing'}`);
  end(code);
})().catch((e) => { console.log(e.stack); end(1); });
