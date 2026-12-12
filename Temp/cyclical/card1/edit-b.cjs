const fs = require('fs');
const f = 'Temp/cyclical/card1/sandbox.ts';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 100)); s = s.replace(a, b); };
rep(`function paceMoment(clock: SimClock, real: number): number {
  const length`, `function paceMoment(clock: SimClock, real: number): number {
  // Paused, the clock stands where it was when it stopped (its count then is \`world\`).
  const at = clock.paused ? clock.anchorReal : real;
  const length`);
rep(`  let world = worldSince(clock, real);
  const whole`, `  let world = worldSince(clock, at);
  const whole`);
rep(`      fromReal += (((whole - yearsAt(f)) * YEAR_S - (turn === 0 ? clock.world : 0)) / clock.pace) * 1000;
      if (clock.paused) return start + STILL_FROM * length;
      from`, `      fromReal += (((whole - yearsAt(f)) * YEAR_S - (turn === 0 ? clock.world : 0)) / clock.pace) * 1000;
      from`);
rep(`    const end = start + length;
    if (clock.paused) return from;
    if (from + (real - fromReal) < end) return from + (real - fromReal);
    fromReal += end - from;
    world = ((real - fromReal) / 1000) * clock.pace;`, `    const end = start + length;
    if (from + (at - fromReal) < end) return from + (at - fromReal);
    fromReal += end - from;
    world = ((at - fromReal) / 1000) * clock.pace;`);
rep(`  const held = clock.own && clock.paused;
  return anchored(clock, real, { paused: !held, speed: held ? clock.speed : speedNow(clock, real) || clock.speed });`, `  const held = clock.own && clock.paused;
  // (A pace clock's speed is not read: its pace and count are kept by \`anchored\`.)
  if (clock.own && clock.pace > 0) return anchored(clock, real, { paused: !held });
  return anchored(clock, real, { paused: !held, speed: held ? clock.speed : speedNow(clock, real) || clock.speed });`);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
