/**
 * THE DOOR INTO A GALAXY (feedback of 25 December, 18:43Z): from the web straight in, a roll every `--gap` ms by the wheel in the built page, whatever it answers, as a hand rolls. What the web's camera does in every picture of the sky's own thread
 * is written down: how long the picture is the same as the one before while the hand rolls, at which roll one is in, and in what order what the galaxy needs is there.
 *   node Temp/the-sky/memory.cjs build <throwaway copy>      node Temp/the-sky/memory.cjs serve <copy> <port>
 *   node Temp/the-sky/door-stands.cjs <port> <out.json> --on arms,near [--rolls 40] [--gap 260] [--galaxy 10357] [--busy 3]        (--busy: so many other hands at work on this machine)
 * (One picture that takes long is no standing: it is told apart, as the slowest.)
 * RED when the web stands for longer than 0.2 s between the first roll and the galaxy.
 */
const fs = require('node:fs'), path = require('node:path'), { Worker } = require('node:worker_threads');
const { openPage, sleep } = require('./memory.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [port, out] = [Number(process.argv[2]), path.resolve(process.argv[3])], on = arg('--on', '').split(',').filter(Boolean), gap = Number(arg('--gap', 260)), rolls = Number(arg('--rolls', 40));
(async () => {
  const P = await openPage(port, on, Number(arg('--f', 0.4))), { page, inside, look, inGalaxy, point, W, H } = P;
  await page.mouse.move(W * 2, H * 2);
  await inside((i) => { self.__want = i; }, Number(arg('--galaxy', 10357)));
  await sleep(500);
  const others = Array.from({ length: Number(arg('--busy', 0)) }, () => new Worker('for (;;) Math.sqrt(Math.random());', { eval: true }));
  // Every picture of the sky's own thread: when, and where the web's camera is.
  await inside(() => {
    self.__door = [];
    const log = self.__door;
    // (The web tells of itself in each of its pictures, the galaxy in each of its own: a new object.)
    let last = -1, sky = null;
    const tick = () => { const m = self.__map, g = self.__sky; if (m !== undefined && (m.tick !== last || g !== sky)) { last = m.tick; sky = g; log.push([performance.now(), m.z, m.to, g?.visit?.shown ?? 0, m.x, m.y]); } setTimeout(tick, 4); };
    tick();
  });
  const at = [], t0 = await inside(() => performance.now());
  let inAt = -1;
  for (let n = 1; n <= rolls && inAt < 0; n += 1) {
    const began = Date.now();
    await point((await look()).map);
    at.push(await inside(() => performance.now()) - t0);
    await page.mouse.wheel(0, -100);
    if (await inGalaxy()) inAt = n;
    await sleep(Math.max(0, gap - (Date.now() - began)));
  }
  const log = (await inside(() => self.__door)).map(([t, ...q]) => [t - t0, ...q]);
  for (const w of others) await w.terminate();
  // The longest the web stood with the hand rolling: no picture of it other than the one before, by more than a thousandth of its size.
  const upTo = at[inAt < 0 ? at.length - 1 : inAt - 1], stood = [];
  let from = log.find(([t]) => t >= at[0]) ?? log[0], same = 0, was = from[0], slowest = 0;
  for (const q of log) { if (q[0] < at[0] || q[0] > upTo) continue; slowest = Math.max(slowest, q[0] - was); was = q[0]; if (Math.abs(Math.log(q[1] / from[1])) > 0.001 || Math.abs(Math.log((q[3] || 1) / (from[3] || 1))) > 0.001) { if (q[0] - from[0] > 200 && same > 0) stood.push([Math.round(from[0]), Math.round(q[0] - from[0]), Number(from[1].toFixed(1))]); from = q; same = 0; } else same += 1; }
  if (upTo - from[0] > 200 && same > 0) stood.push([Math.round(from[0]), Math.round(upTo - from[0]), Number(from[1].toFixed(1))]);
  const longest = Math.max(0, ...stood.map(([, d]) => d));
  fs.writeFileSync(out, JSON.stringify({ on, gap, inAt, at, stood, slowest, errors: P.errors, log }));
  console.log(`${on.join('+') || 'off'}: in at roll ${inAt}, ${(upTo / 1000).toFixed(1)} s after the first; stood ${stood.length} times, ${longest} ms at the longest: ${JSON.stringify(stood.slice(0, 8))}; ${log.length} pictures, the slowest ${Math.round(slowest)} ms`);
  for (const e of P.errors) console.log('the page said:', e.slice(0, 300));
  await P.shut();
  console.log(longest <= 200 && inAt > 0 ? 'ok' : 'RED');
  process.exit(longest <= 200 && inAt > 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
