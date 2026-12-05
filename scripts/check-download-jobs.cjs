/*
 * Downloads the server makes first (SPEC-downloads-playlists.md "The tools" and part 4's second half, push 3; Luke,
 * 2026-12-04: "Yes, install both (Recommended)"): YouTube, Vimeo and Twitch through yt-dlp and FFmpeg on SERVER.
 *   npx tsc app/lib/web/download-route.ts --outDir Temp/out-download-jobs --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - the plan: VIDEO, AUDIO and MP3 for the three platforms; a live still refused
 * - the tools: found at C:\DEBASER-TOOLS (or YTDLP_PATH / FFMPEG_PATH); missing, a press answers DOWNLOADS FROM YOUTUBE
 *   AREN'T SET UP ON THIS SERVER YET. and nothing is started; no session still answers SIGN IN first
 * - yt-dlp: the id checked before anything runs; a fixed argument list (no settings file, no update, one video, the
 *   address after `--`, SERVER's own Node for YouTube's player, nothing the browser sent but the checked id)
 * - yt-dlp's lines read as steps; its errors as one plain line; a real process (Node standing in for yt-dlp) read as it
 *   prints, a failure said, and one past its time limit stopped
 * - a fake slow job through the routes: started (a job number at once), its own words as it goes, answered only to its
 *   account (another account and no session refused), READY handing a ticket and claim, the file fetched once and then
 *   deleted, a second ask (another tab) told it was handed over; a ticket that dies unfetched gives the file back to the
 *   desk, one stopped mid-transfer deletes it; a failed job said and its files gone
 * - the BUSY guards: two being made per account, three on the server, the folder's 20 GB cap
 * - the 30 minutes: an unfetched file deleted after, and an old file in the folder deleted when the desk starts
 */
const { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, utimesSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');

const OUT = join(__dirname, '..', 'Temp', 'out-download-jobs', 'lib', 'web');
const plan = require(join(OUT, 'download-plan.js'));
const tools = require(join(OUT, 'download-tools.js'));
const ytdlp = require(join(OUT, 'download-ytdlp.js'));
const jobsLib = require(join(OUT, 'download-jobs.js'));
const tickets = require(join(OUT, 'download-tickets.js'));
const route = require(join(OUT, 'download-route.js'));

// Failing until the last line says otherwise (an early end is a failure, never a silent pass).
process.exitCode = 1;
let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message} (got ${JSON.stringify(a)})`);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const verifier = async (token) => (token.startsWith('member-') ? { id: token, anonymous: false } : null);
const SUPABASE_ENV = { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: 'https://api.example', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k' };
const as = (who) => ({ authorization: `Bearer ${who}` });
const VIDEO = { platform: 'youtube', externalId: 'aqz-KE-bpKQ', kind: 'video', title: 'Big Buck Bunny', choice: 'mp3' };

const folders = [];
function folder() {
  const dir = mkdtempSync(join(tmpdir(), 'debaser-jobs-'));
  folders.push(dir);
  return dir;
}

/** A stand-in yt-dlp: each job waits for its gate, reports what it's told, then writes its file (or fails). */
function fakeRunner() {
  const gates = new Map();
  const runs = [];
  const run = ({ id, request, outBase }, report) =>
    new Promise((resolve) => {
      runs.push({ id, request, outBase });
      gates.set(id, (outcome = { ok: true }, bytes = 'MP3-BYTES') => {
        if (outcome.ok) writeFileSync(`${outBase}.mp3`, bytes);
        else writeFileSync(`${outBase}.webm.part`, 'half');
        resolve(outcome);
      });
      report({ percent: 41.7 });
    });
  return { run, gates, runs };
}

function press(body, headers, deps) {
  const request = new Request('http://localhost/api/web/download', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  return route.pressDownload(request, { verifier, env: SUPABASE_ENV, toolsReady: () => true, ...deps });
}
function status(job, headers, deps) {
  return route.jobStatus(new Request(`http://localhost/api/web/download/jobs?job=${encodeURIComponent(job)}`, { headers }), { verifier, env: SUPABASE_ENV, ...deps });
}
const fetchTicket = (ticket, cookie = '') =>
  route.fetchTicket(new Request(`http://localhost/api/web/download?ticket=${encodeURIComponent(ticket)}`, { headers: cookie ? { cookie } : {} }));

(async () => {
  /* --- the plan -------------------------------------------------------------------------------- */
  for (const platform of ['youtube', 'vimeo', 'twitch']) {
    same(plan.downloadPlan({ platform, kind: 'video' }), { kind: 'job', choices: ['video', 'audio', 'mp3'] }, `plan: ${platform} offers VIDEO, AUDIO, MP3`);
    same(plan.downloadPlan({ platform, kind: 'video', live: true }), { kind: 'refused', why: plan.LIVE_REFUSAL }, `plan: a ${platform} live is refused`);
  }
  same(plan.CHOICE_WORDS.mp3, 'MP3', 'plan: MP3 has its word');

  /* --- the tools ------------------------------------------------------------------------------- */
  same(tools.toolPaths({}), { ytdlp: 'C:\\DEBASER-TOOLS\\yt-dlp\\yt-dlp.exe', ffmpeg: 'C:\\DEBASER-TOOLS\\ffmpeg\\bin\\ffmpeg.exe', tmp: 'C:\\DEBASER-TOOLS\\tmp', running: 'C:\\DEBASER-TOOLS\\running' }, 'tools: the fixed paths');
  same(tools.toolPaths({ YTDLP_PATH: 'D:\\y.exe', FFMPEG_PATH: 'D:\\f.exe' }).ytdlp + '|' + tools.toolPaths({ FFMPEG_PATH: 'D:\\f.exe' }).ffmpeg, 'D:\\y.exe|D:\\f.exe', 'tools: YTDLP_PATH / FFMPEG_PATH point elsewhere');
  const empty = folder();
  same(tools.toolsReady(tools.toolPaths({ DEBASER_TOOLS: empty })), false, 'tools: an empty folder is not ready');
  same(tools.toolsReady({ ytdlp: 'a', ffmpeg: 'b', tmp: 'c' }, (path) => path === 'a'), false, 'tools: yt-dlp without FFmpeg is not ready');
  same(tools.toolsReady({ ytdlp: 'a', ffmpeg: 'b', tmp: 'c' }, () => true), true, 'tools: both there is ready');

  // Missing tools, through the route's own finder: the plain answer, and nothing started.
  const idle = fakeRunner();
  const idleDesk = jobsLib.makeJobDesk({ dir: folder(), run: idle.run });
  let answer = await press(VIDEO, as('member-t'), { jobs: idleDesk, toolsReady: undefined, env: { ...SUPABASE_ENV, DEBASER_TOOLS: empty } });
  same([answer.status, (await answer.json()).error], [503, "DOWNLOADS FROM YOUTUBE AREN'T SET UP ON THIS SERVER YET."], 'tools missing: YouTube says not set up');
  answer = await press({ ...VIDEO, platform: 'vimeo', externalId: '76979871' }, as('member-t'), { jobs: idleDesk, toolsReady: () => false });
  same((await answer.json()).error, plan.toolsRefusal('VIMEO'), 'tools missing: Vimeo says so too');
  same(idle.runs.length, 0, 'tools missing: nothing was run');
  answer = await press(VIDEO, {}, { jobs: idleDesk, toolsReady: () => false });
  same(answer.status, 401, 'tools missing: no session still answers SIGN IN first');

  /* --- yt-dlp: the id and the arguments --------------------------------------------------------- */
  same(ytdlp.jobSource('youtube', 'aqz-KE-bpKQ'), 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'id: a YouTube id makes its address');
  same(ytdlp.jobSource('vimeo', '76979871'), 'https://vimeo.com/76979871', 'id: a Vimeo id makes its address');
  same(ytdlp.jobSource('twitch', 'v2345678901'), 'https://www.twitch.tv/videos/2345678901', 'id: a Twitch past broadcast makes its address');
  for (const [platform, bad] of [['youtube', 'aqz-KE-bpK'], ['youtube', 'aqz-KE-bpKQ&list=x'], ['youtube', '../../etc/x'], ['youtube', 'https://evil.example/'], ['youtube', '--exec calc'], ['vimeo', '7697a871'], ['vimeo', '-1'], ['twitch', 'somechannel'], ['twitch', '--exec']]) {
    same(ytdlp.jobSource(platform, bad), null, `id: ${platform} "${bad}" refused`);
  }
  const before = idle.runs.length;
  answer = await press({ ...VIDEO, externalId: 'aqz-KE-bpKQ --exec' }, as('member-t'), { jobs: idleDesk });
  same([answer.status, idle.runs.length], [400, before], 'id: a bad id is refused by the route and nothing runs');

  const args = ytdlp.ytdlpArgs('https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'mp3', 'C:\\T\\job1', 'C:\\F\\ffmpeg.exe', 'C:\\N\\node.exe');
  for (const flag of ['--no-config', '--no-update', '--no-playlist', '--newline']) ok(args.includes(flag), `args: ${flag}`);
  same(args.slice(-2), ['--', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'], 'args: the address last, after --');
  same(args[args.indexOf('--js-runtimes') + 1], 'node:C:\\N\\node.exe', "args: SERVER's own Node reads YouTube's player");
  same(args[args.indexOf('--ffmpeg-location') + 1], 'C:\\F\\ffmpeg.exe', 'args: FFmpeg named in full');
  same(args[args.indexOf('-o') + 1], 'C:\\T\\job1.%(ext)s', "args: written as the job's own name in the folder");
  ok(args.includes('-x') && args[args.indexOf('--audio-format') + 1] === 'mp3', 'args: MP3 made by FFmpeg');
  ok(!args.some((one) => /^--(exec|cookies|cookies-from-browser|username|password|update|config-locations|load-info-json|batch-file)\b/.test(one)), 'args: nothing that runs, signs in, updates or reads another list');
  const video = ytdlp.ytdlpArgs('https://vimeo.com/1', 'video', 'o', 'f', 'n');
  ok(video[video.indexOf('--merge-output-format') + 1] === 'mp4' && video[video.indexOf('-f') + 1].includes('height<=1080'), 'args: VIDEO up to 1080p as MP4');
  ok(!ytdlp.ytdlpArgs('https://vimeo.com/1', 'audio', 'o', 'f', 'n').includes('-x'), 'args: AUDIO as it comes');
  let threw = false;
  try {
    ytdlp.ytdlpArgs('https://vimeo.com/1', 'book', 'o', 'f', 'n');
  } catch {
    threw = true;
  }
  ok(threw, 'args: no other choice runs');
  answer = await press({ ...VIDEO, choice: 'book' }, as('member-t'), { jobs: idleDesk });
  same(answer.status, 400, 'args: the route refuses a choice the plan does not offer');

  /* --- yt-dlp's lines --------------------------------------------------------------------------- */
  same(ytdlp.readStep('[download]  41.3% of   12.00MiB at  1.00MiB/s ETA 00:07'), { percent: 41.3 }, 'lines: a percentage');
  same(ytdlp.readStep('[Merger] Merging formats into "x.mp4"'), { stage: 'joining' }, 'lines: joining');
  same(ytdlp.readStep('[ExtractAudio] Destination: x.mp3'), { stage: 'mp3' }, 'lines: making the MP3');
  same(ytdlp.readStep('[youtube] aqz-KE-bpKQ: Downloading webpage'), null, 'lines: anything else is no step');
  same(ytdlp.failureWords("ERROR: [youtube] x: Sign in to confirm you're not a bot"), "THE PLATFORM ASKED THE SERVER TO SIGN IN: IT CAN'T FETCH THAT ONE JUST NOW.", 'errors: the bot check');
  same(ytdlp.failureWords('ERROR: [youtube] x: Video unavailable'), "THAT VIDEO ISN'T AVAILABLE TO DOWNLOAD.", 'errors: unavailable');
  same(ytdlp.failureWords('ERROR: x; please report this issue ... Confirm you are on the latest version using  yt-dlp -U'), "THE PLATFORM CHANGED SOMETHING: THE SERVER'S DOWNLOADER NEEDS AN UPDATE.", 'errors: needs an update');
  same(ytdlp.failureWords('ERROR: something else'), "IT COULDN'T BE MADE JUST NOW: TRY AGAIN LATER.", 'errors: anything else');

  // A real process, Node standing in for yt-dlp: read as it prints, its failure said, and stopped at its limit.
  const steps = [];
  let outcome = await ytdlp.runYtdlp(process.execPath, ['-e', "console.log('[download]  10.0% of 1MiB');console.log('[download] 100% of 1MiB');console.log('[ExtractAudio] Destination: a.mp3')"], (step) => steps.push(step));
  same([outcome, steps], [{ ok: true }, [{ percent: 10 }, { percent: 100 }, { stage: 'mp3' }]], 'process: its steps read as it prints');
  outcome = await ytdlp.runYtdlp(process.execPath, ['-e', "console.error('ERROR: [youtube] x: Private video. Sign in if you have been granted access');process.exit(1)"], () => undefined);
  same([outcome.ok, outcome.words], [false, "THAT VIDEO ISN'T AVAILABLE TO DOWNLOAD."], 'process: its failure said in one plain line');
  const started = Date.now();
  outcome = await ytdlp.runYtdlp(process.execPath, ['-e', 'setInterval(() => console.log("[download]   1.0% of 1MiB"), 100)'], () => undefined, { limitMs: 400 });
  same([outcome.ok, outcome.words], [false, ytdlp.TIMED_OUT], 'process: stopped at its time limit');
  ok(Date.now() - started < 10_000, 'process: and promptly');

  /* --- a fake slow job through the routes ---------------------------------------------------------- */
  const dir = folder();
  const fake = fakeRunner();
  const desk = jobsLib.makeJobDesk({ dir, run: fake.run, log: () => undefined });
  answer = await press(VIDEO, as('member-a'), { jobs: desk });
  const { job } = await answer.json();
  same([answer.status, jobsLib.isJobId(job)], [202, true], 'job: started, a job number at once');
  same(fake.runs[0].request, { platform: 'youtube', source: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', choice: 'mp3', title: 'Big Buck Bunny' }, 'job: run with the address from the id');
  answer = await status(job, as('member-a'), { jobs: desk });
  same([answer.status, await answer.json()], [200, { state: 'working', percent: 41.7, words: 'FETCHING FROM YOUTUBE 41%' }, ], 'job: its own words as it goes');
  answer = await status(job, as('member-b'), { jobs: desk });
  same([answer.status, (await answer.json()).error], [404, route.JOB_LOST], 'job: another account hears nothing of it');
  answer = await status(job, {}, { jobs: desk });
  same(answer.status, 401, 'job: no session refused');
  fake.gates.get(job)();
  await pause(20);
  answer = await status(job, as('member-a'), { jobs: desk });
  const ready = await answer.json();
  const cookie = (answer.headers.get('set-cookie') ?? '').split(';')[0];
  same([answer.status, ready.state, ready.name, typeof ready.ticket], [200, 'ready', 'Big Buck Bunny.mp3', 'string'], 'job: READY answers a ticket and the name');
  ok(/HttpOnly/.test(answer.headers.get('set-cookie') ?? '') && /Path=\/api\/web\/download/.test(answer.headers.get('set-cookie') ?? ''), 'job: with the claim cookie, as a straight download');
  same(answer.headers.get('cache-control'), 'private, no-store', 'job: never kept');
  answer = await status(job, as('member-a'), { jobs: desk });
  const again = await answer.json();
  same([answer.status, again], [200, { state: 'handed', name: 'Big Buck Bunny.mp3' }], 'job: once handed over, another tab hears it went (no second ticket, never "lost")');
  ok(!answer.headers.get('set-cookie'), 'job: and no second claim');
  same(fetchTicket(ready.ticket, '').status, 410, 'job: the ticket without its claim is refused');
  const file = fetchTicket(ready.ticket, cookie);
  same([file.status, file.headers.get('content-type'), file.headers.get('content-disposition')?.startsWith('attachment')], [200, 'audio/mpeg', true], 'job: the file as an attachment');
  same(await file.text(), 'MP3-BYTES', 'job: the file the job made');
  await pause(50);
  same(readdirSync(dir), [], 'job: deleted once fetched');
  same(fetchTicket(ready.ticket, cookie).status, 410, 'job: fetched once only');
  same(route.deskCounts(), { held: 0, running: 0 }, "job: the account's place given back");
  same((await (await status(job, as('member-a'), { jobs: desk })).json()).state, 'handed', 'job: still "handed" after the fetch');

  // A ticket that dies unfetched gives the file back (not deleted); one stopped mid-transfer deletes it.
  const spare = join(dir, 'spare.mp3');
  writeFileSync(spare, 'SPARE');
  let unused = 0;
  const idle1 = route.openJobFile({ file: spare, extension: 'mp3', size: 5, request: fake.runs[0].request }, () => (unused += 1));
  await pause(20);
  await idle1.body.cancel();
  await pause(50);
  same([unused, existsSync(spare)], [1, true], 'ticket died unfetched: the file handed back, not deleted');
  const used = route.openJobFile({ file: spare, extension: 'mp3', size: 5, request: fake.runs[0].request }, () => (unused += 1));
  const reader = used.body.getReader();
  await reader.read();
  await reader.cancel();
  await pause(50);
  same([unused, existsSync(spare)], [1, false], 'stopped mid-transfer: deleted');
  // And the desk takes a given-back file as ready again, for the next ask to fetch.
  answer = await press(VIDEO, as('member-g'), { jobs: desk });
  const back = (await answer.json()).job;
  fake.gates.get(back)();
  await pause(20);
  const taken = desk.take('member-g', back);
  same(desk.view('member-g', back).state, 'handed', 'give back: taken first');
  desk.giveBack('member-g', back, taken);
  same(desk.view('member-g', back), { state: 'ready' }, 'give back: ready again');
  ok(desk.take('member-g', back)?.file === taken.file, 'give back: the same file taken again');
  rmSync(taken.file, { force: true });

  // A failed job: said plainly, nothing left behind.
  answer = await press({ ...VIDEO, choice: 'video' }, as('member-a'), { jobs: desk });
  const failing = (await answer.json()).job;
  fake.gates.get(failing)({ ok: false, words: "THAT VIDEO ISN'T AVAILABLE TO DOWNLOAD.", said: 'ERROR: Video unavailable' });
  await pause(20);
  answer = await status(failing, as('member-a'), { jobs: desk });
  same(await answer.json(), { state: 'failed', words: "THAT VIDEO ISN'T AVAILABLE TO DOWNLOAD." }, 'failed: said plainly');
  same(readdirSync(dir), [], 'failed: its half-made files gone');

  /* --- the BUSY guards ------------------------------------------------------------------------- */
  const busy = fakeRunner();
  const busyDesk = jobsLib.makeJobDesk({ dir: folder(), run: busy.run });
  for (const who of ['member-x', 'member-x']) same((await press(VIDEO, as(who), { jobs: busyDesk })).status, 202, 'busy: one of two for an account');
  answer = await press(VIDEO, as('member-x'), { jobs: busyDesk });
  same([answer.status, (await answer.json()).error], [429, tickets.ACCOUNT_BUSY], 'busy: a third for the same account waits');
  same((await press(VIDEO, as('member-y'), { jobs: busyDesk })).status, 202, 'busy: another account still may (three on the server)');
  answer = await press(VIDEO, as('member-z'), { jobs: busyDesk });
  same([answer.status, (await answer.json()).error], [429, tickets.SERVER_BUSY], 'busy: a fourth on the server waits');
  busy.gates.get(busy.runs[0].id)();
  await pause(20);
  same((await press(VIDEO, as('member-z'), { jobs: busyDesk })).status, 202, 'busy: a place again once one is made');
  const fullDir = folder();
  writeFileSync(join(fullDir, 'someone-else.mp4'), 'x'.repeat(2048));
  const fullDesk = jobsLib.makeJobDesk({ dir: fullDir, run: fakeRunner().run, capBytes: 1024 });
  answer = await press(VIDEO, as('member-f'), { jobs: fullDesk });
  same([answer.status, (await answer.json()).error], [429, jobsLib.FULL_REFUSAL], 'busy: the folder full says so');

  /* --- the 30 minutes ---------------------------------------------------------------------------- */
  let clock = Date.now();
  const oldDir = folder();
  writeFileSync(join(oldDir, 'left-over.mp4'), 'old');
  utimesSync(join(oldDir, 'left-over.mp4'), new Date(clock - 31 * 60_000), new Date(clock - 31 * 60_000));
  writeFileSync(join(oldDir, 'fresh.mp4'), 'new');
  const late = fakeRunner();
  const lateDesk = jobsLib.makeJobDesk({ dir: oldDir, run: late.run, now: () => clock });
  same(readdirSync(oldDir), ['fresh.mp4'], 'clean-up: anything older than 30 minutes deleted when the desk starts');
  rmSync(join(oldDir, 'fresh.mp4'));
  answer = await press(VIDEO, as('member-l'), { jobs: lateDesk });
  const lateJob = (await answer.json()).job;
  late.gates.get(lateJob)();
  await pause(20);
  same(lateDesk.view('member-l', lateJob), { state: 'ready' }, 'clean-up: ready and waiting');
  clock += 31 * 60_000;
  same([lateDesk.view('member-l', lateJob), readdirSync(oldDir)], [null, []], 'clean-up: unfetched after 30 minutes, forgotten and deleted');

  /* --- R1205-07: the running count the rebuild reads ------------------------------------------- */
  same(tools.toolPaths({}).running, 'C:\\DEBASER-TOOLS\\running', 'running: the count lives beside the tools, outside the repo and the tmp sweep');
  const countDir = folder();
  const countFile = join(countDir, 'running', '4242.json');
  const counted = fakeRunner();
  const countDesk = jobsLib.makeJobDesk({ dir: folder(), run: counted.run, statusFile: countFile, statusEveryMs: 40 });
  const readCount = () => JSON.parse(readFileSync(countFile, 'utf8'));
  same(existsSync(countFile), false, 'running: no file before any job');
  const c1 = countDesk.start('member-c1', { platform: 'youtube', source: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', choice: 'mp3', title: 'one' }).id;
  same([readCount().running, readCount().pid], [1, process.pid], 'running: a job starting writes the count 1 and the site\'s pid');
  ok(Math.abs(Date.parse(readCount().updatedAt) - Date.now()) < 5000, 'running: with the time it was written');
  const c2 = countDesk.start('member-c2', { platform: 'youtube', source: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', choice: 'mp3', title: 'two' }).id;
  same(readCount().running, 2, 'running: a second job, 2');
  const firstAt = readCount().updatedAt;
  await pause(120);
  ok(readCount().updatedAt !== firstAt, 'running: rewritten while jobs run, so a long zip never reads as stale');
  counted.gates.get(c1)();
  await pause(20);
  same(readCount().running, 1, 'running: a job ending, 1');
  counted.gates.get(c2)({ ok: false, words: 'no' });
  await pause(20);
  same(readCount().running, 0, 'running: a failed job ends too, 0');
  same(readdirSync(join(countDir, 'running')), ['4242.json'], 'running: written beside and renamed over, no half-written file left');
  const quiet = readCount().updatedAt;
  await pause(120);
  same(readCount().updatedAt, quiet, 'running: nothing rewritten while nothing runs');

  for (const one of folders) rmSync(one, { recursive: true, force: true });
  console.log(`check-download-jobs: all ${passed} passed`);
  process.exitCode = 0;
})().catch((error) => fail(error?.stack ?? String(error)));
