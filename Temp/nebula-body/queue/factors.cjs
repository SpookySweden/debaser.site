// Every single laptop run over the PC's middle run and over each PC run (4c572c09c, the new clouds; both 384 x 216, the same flight).
const lap = JSON.parse(process.argv[2]);
const pc = { in: [[8.3, 12.8], [8.0, 11.6], [8.1, 12.3]], rest: [[6.6, 10.1], [5.9, 7.8], [5.7, 7.7]], out: [[8.6, 12.3], [8.0, 11.5], [7.9, 11.2]] };
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const leg of Object.keys(lap)) for (const k of [0, 1]) { const m = mid(pc[leg].map((r) => r[k])); console.log(`${leg.padEnd(5)}${k ? 'one in 20' : 'middle   '}  laptop ${lap[leg].map((r) => r[k]).join(', ')}  PC middle run ${m}  each laptop run over it: ${lap[leg].map((r) => (r[k] / m).toFixed(2)).join(', ')}  middle run: ${(mid(lap[leg].map((r) => r[k])) / m).toFixed(2)}`); }
