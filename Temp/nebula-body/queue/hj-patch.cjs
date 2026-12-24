const fs = require('fs'); let s = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');
const put = (a, b) => { if (s.split(a).length !== 2) throw new Error(`not there once (${s.split(a).length - 1}): ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
// On against off in one tree.
put("[[require('node:path').join(ROOT, OLD), null], [ROOT, true]]", "[[ROOT, false], [ROOT, true]]");
put("if (opt('one')) {", `if (opt('gas')) {
  // THE GAS ARRIVES: a spiral nobody has seen, its gas held back; rolled out till it is whole, then the gas let in (its making is a helper's work and not timed) and 150 pictures timed.
  const nth = Number(opt('gas')), plant = [['starfieldplus/hearth-live.ts', '      arriving(look.was as Dress, look.comes.dress, since, look.dress);\\n', '      (globalThis as any).ARRIVES = ((globalThis as any).ARRIVES ?? 0) + 1;\\n      arriving(look.was as Dress, look.comes.dress, since, look.dress);\\n']];
  const sides = [false, true].map((hearth) => {
    const me = side(ROOT, { hearth, real: true, w, h, plants: hearth ? plant : [] }); me.gas.late = 1e9;
    const g = into(me, dotOf(me, 'spiral', nth)); for (let j = 0; j < 60; j += 1) { me.step(); me.draw(); }
    for (let f = 0; f < 260 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); me.step(); me.draw(); }
    for (let f = 0; f < 60; f += 1) { me.step(); me.draw(); }
    return { me, before: [], took: [] };
  });
  const turns = (n, to) => { for (let k = 0; k < n; k += 1) for (const q of k % 2 ? sides : [...sides].reverse()) { const t = performance.now(); q.me.step(); q.me.draw(); q[to].push(performance.now() - t); } };
  turns(90, 'before'); if ((globalThis.ARRIVES ?? 0) > 0) throw new Error('the gas came too soon');
  const waits = sides[1].me.gas.waits.splice(0); if (waits.length === 0) throw new Error('nobody asked for the gas'); for (const q of waits) q.go();
  turns(150, 'took'); if ((globalThis.ARRIVES ?? 0) < 60) throw new Error(\`the gas did not arrive (\${globalThis.ARRIVES ?? 0} pictures)\`);
  console.log(\`GAS \${JSON.stringify({ nth, arrives: globalThis.ARRIVES, off: sides[0].took, on: sides[1].took, offBefore: sides[0].before, onBefore: sides[1].before })}\`);
} else if (opt('one')) {`);
put("  for (const kind of opt('kinds', 'spiral,dwarf,giant').split(','))", `  const say = (a) => { const s = [...a].sort((p, q) => p - q); return \`\${[s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /')} (\${s.filter((v) => v > 16.7).length} of \${s.length})\`; };
  const got = [8, 9, 10].map((nth) => { const r = spawnSync(process.execPath, [__filename, '--gas', String(nth), '--screen', \`\${w}x\${h}\`], { encoding: 'utf8', maxBuffer: 1 << 26 }); const l = r.stdout.split('\\n').find((x) => x.startsWith('GAS ')); if (!l) { console.log(\`spiral, gas \${nth}: failed \${r.stderr.slice(-500)}\`); return null; } return JSON.parse(l.slice(4)); }).filter(Boolean);
  if (got.length > 0) { console.log(\`\${'spiral, before its gas'.padEnd(26)} \${say(got.flatMap((q) => q.offBefore)).padEnd(36)} \${say(got.flatMap((q) => q.onBefore))}\`); console.log(\`\${'spiral, its gas arriving'.padEnd(26)} \${say(got.flatMap((q) => q.off)).padEnd(36)} \${say(got.flatMap((q) => q.on))}   (arriving in \${got.map((q) => q.arrives).join(', ')} pictures of 150)\`); }
  for (const kind of opt('kinds', 'spiral,dwarf,giant').split(','))`);
fs.writeFileSync(process.argv[3], s);
