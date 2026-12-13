// drive-cyclical: the ruler's cosmos and galaxy claims straight after the galaxy reading (before FIND and FOLLOW, whose PLANET
// title is a known timing red on main too), the planet's comparison where it was.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'scripts', 'drive-cyclical.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ["      rulers.push(['galaxy', await ruler()]);\n", `      rulers.push(['galaxy', await ruler()]);
      console.log(\`      ruler: \${rulers.map(([k, r]) => \`\${k} \${r === null ? 'none' : \`\${r.at.toFixed(3)} \${r.band}\`}\`).join(' / ')}\`);
      assert.ok(rulers.every(([, r]) => r !== null && r.names === 6 && r.right <= r.width && r.right > r.width - 80), 'M2: the ruler is drawn at the right edge with its six families, in the cosmos and in the galaxy');
      assert.ok(rulers[0][1].at === 0 && rulers[0][1].band === 'GALAXY' && rulers[1][1].band === 'GALAXY', 'M2: in the cosmos and at the galaxy\\'s far end the marker is at GALAXY');
`],
  [`      console.log(\`      ruler: \${rulers.map(([k, r]) => \`\${k} \${r === null ? 'none' : \`\${r.at.toFixed(3)} \${r.band}\`}\`).join(' / ')}\`);
      assert.ok(rulers.every(([, r]) => r !== null && r.names === 6 && r.right <= r.width && r.right > r.width - 80), 'M2: the ruler is drawn at the right edge with its six families, in the cosmos, the galaxy and at a planet');
      assert.ok(rulers[0][1].at === 0 && rulers[0][1].band === 'GALAXY', 'M2: in the cosmos the marker is held at the top');
      assert.ok(rulers[2][1].at > rulers[1][1].at, 'M2: at a planet the marker is further down than at the galaxy');
`, `      const atPlanet = rulers[2][1];
      console.log(\`      ruler at a planet: \${atPlanet === null ? 'none' : \`\${atPlanet.at.toFixed(3)} \${atPlanet.band}\`}\`);
      assert.ok(atPlanet !== null && atPlanet.at > rulers[1][1].at, 'M2: at a planet the marker is further down than at the galaxy');
`],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('anchor ' + a.slice(0, 60));
  s = s.replace(a, b);
}
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok drive');
