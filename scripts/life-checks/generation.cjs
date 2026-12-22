// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/world/generation.ts, app/lib/life/core/world/tileArt.ts, app/lib/life/core/world/Sites.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// Checks the tile generator (src/world/generation.ts, with the real generation.json): over many seeds the land round the
// spawn is the Plains' biome, a volcanic band lies near it, every tile falls in the table, features only stand where
// the table says, the same place gives the same tile however it's reached, and far-away places still vary.
// Run with:  npm run checks -- --names check-life-core.cjs
const node_fs_1 = require("node:fs");
const generation_1 = require(`${LIFE}/core/world/generation.js`);
const tileArt_1 = require(`${LIFE}/core/world/tileArt.js`);
const Sites_1 = require(`${LIFE}/core/world/Sites.js`);
const data = JSON.parse((0, node_fs_1.readFileSync)('app/lib/life/data/generation.json', 'utf8'));
const problems = [];
const expect = (ok, msg) => ok || problems.push(msg);
for (const p of (0, generation_1.validateGeneration)(data))
    problems.push(`the real table: ${p}`);
const holey = structuredClone(data);
holey.biomes = holey.biomes.filter((b) => b.id !== 'plains');
expect((0, generation_1.validateGeneration)(holey).some((p) => p.includes('falls in no biome')), 'a table with a hole isn\'t refused');
const noVolcano = structuredClone(data);
noVolcano.biomes = noVolcano.biomes.map((b) => ({ ...b, volcanic: false }));
expect((0, generation_1.validateGeneration)(noVolcano).length > 0, 'a table with no volcanic band isn\'t refused');
// The grids, negative places included.
expect((0, generation_1.chunkOfTile)(data, -1, 32).cx === -1 && (0, generation_1.chunkOfTile)(data, -1, 32).cy === 1, 'chunkOfTile is wrong');
expect((0, generation_1.crumbOfTile)(data, -1, 8).qx === -1 && (0, generation_1.crumbOfTile)(data, -1, 8).qy === 1, 'crumbOfTile is wrong');
expect((0, generation_1.stageOfChunk)(data, -1, 8).sx === -1 && (0, generation_1.stageOfChunk)(data, -1, 8).sy === 1, 'stageOfChunk is wrong');
const volcanicIds = new Set(data.biomes.filter((b) => b.volcanic).map((b) => b.id));
const featureBy = new Map();
for (const f of data.features)
    featureBy.set(f.id, [...(featureBy.get(f.id) ?? []), f]);
for (let seed = 1; seed <= 40; seed++) {
    const g = (0, generation_1.makeGenerator)(data, seed);
    // The spawn: nothing but dry plains within innerTiles.
    const { x: sx, y: sy, innerTiles: inner } = data.spawn;
    for (let a = -inner; a <= inner; a += 8)
        for (let b = -inner; b <= inner; b += 8) {
            if (a * a + b * b > inner * inner)
                continue;
            const t = g.tile(sx + a, sy + b);
            expect(t.biome === 'plains' && t.surface === 'land', `seed ${seed}: ${t.biome} / ${t.surface} at ${t.x},${t.y} near the spawn`);
        }
    // A volcanic stretch east of the spawn, on the spawn's own row.
    let hot = 0;
    for (let x = data.volcanic.x - 150; x <= data.volcanic.x + 150; x++)
        if (volcanicIds.has(g.tile(x, sy).biome))
            hot++;
    expect(hot >= 10, `seed ${seed}: only ${hot} volcanic tiles on the spawn's row`);
    // The same tile from a chunk and alone; features only where the table allows.
    for (const [cx, cy] of [[0, 0], [-3, 9], [12, 0], [-7000, 4000]]) {
        const { tiles } = g.chunk(cx, cy);
        expect(tiles.length === data.chunkTiles ** 2, `seed ${seed}: chunk ${cx},${cy} has ${tiles.length} tiles`);
        tiles.forEach((t, i) => {
            if (i % 37 === 0)
                expect(JSON.stringify(g.tile(t.x, t.y)) === JSON.stringify(t), `seed ${seed}: tile ${t.x},${t.y} differs when asked for alone`);
            if (t.feature) {
                const fits = (featureBy.get(t.feature) ?? []).some((f) => (f.on ?? 'land') === t.surface && f.chance[t.biome] > 0);
                expect(fits, `seed ${seed}: ${t.feature} on ${t.surface} in ${t.biome} at ${t.x},${t.y}`);
            }
            if (t.food)
                expect((featureBy.get(t.feature ?? '') ?? []).some((f) => f.food), `seed ${seed}: ${t.feature} marked as food at ${t.x},${t.y}`);
        });
    }
}
// Across a big area, far out too, the world has variety: every biome turns up, and rows aren't copies of each other.
const g = (0, generation_1.makeGenerator)(data, 42);
for (const [ox, oy] of [[0, 0], [5e9, -5e9]]) {
    const seen = new Set();
    for (let y = -6000; y <= 6000; y += 40)
        for (let x = -14000; x <= 14000; x += 40)
            seen.add(g.tile(ox + x, oy + y).biome);
    for (const b of data.biomes)
        expect(seen.has(b.id), `no ${b.id} in a 28,000 x 12,000-tile area round ${ox},${oy} (seen: ${[...seen].join(' ')})`);
}
expect(JSON.stringify(g.chunk(1000, 1000).tiles.map((t) => t.temperature)) !== JSON.stringify(g.chunk(1000 + 2 ** 27, 1000).tiles.map((t) => t.temperature)), 'chunks 2^32 tiles apart are the same');
// How the tiles look (step 31): a look for every biome and surface, only the palette, and the sheet the size it says.
const SWEETIE = ['#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#333c57'];
for (const id of [...data.biomes.map((b) => b.id), 'water', 'river', 'rock']) {
    expect(!!data.view.looks[id], `no tile look for ${id}`);
    expect(!!data.view.names[id], `no word for ${id} in the hover box`);
}
const sheet = (0, tileArt_1.tileSheet)(data.view);
const size = (0, tileArt_1.sheetSize)(data.view);
expect(sheet.length === size.h && sheet.every((r) => r.length === size.w), 'the tile sheet is not the size it says');
expect(size.w % 16 === 0 && size.h % 16 === 0, 'the tile sheet is not a multiple of 16');
for (const c of new Set(sheet.flat()))
    expect(SWEETIE.includes(c), `the tile sheet has ${c}, which isn't Sweetie 16`);
const frames = size.w / 16 * (size.h / 16);
for (let y = -40; y < 40; y++)
    for (let x = -40; x < 40; x++)
        for (const look of Object.keys(data.view.looks)) {
            const f = (0, tileArt_1.frameOf)(data.view, look, x, y);
            expect(Number.isInteger(f) && f >= 0 && f < frames, `frame ${f} of ${frames} at ${x},${y}`);
        }
// The settlement sites (step 33): far apart on every seed, the same every time, each with its own food where the view
// draws it, and the first the field itself.
const siteData = data;
expect(siteData.settlementApart >= 43200, `settlementApart is ${siteData.settlementApart}: the owner's answer is at least 43,200 tiles`);
for (let seed = 1; seed <= 40; seed++) {
    const field = { id: 'plains', name: 'PLAINS', x: 1024, y: 160 };
    const tools = { makeGenerator: generation_1.makeGenerator, rollAt: generation_1.rollAt, featureSpot: tileArt_1.featureSpot };
    const sites = (0, Sites_1.makeSites)(siteData, seed, field, tools);
    expect(JSON.stringify(sites) === JSON.stringify((0, Sites_1.makeSites)(siteData, seed, field, tools)), `seed ${seed}: the sites differ between two goes`);
    expect(sites.length === siteData.settlements.sites, `seed ${seed}: ${sites.length} sites`);
    expect(sites[0].field && sites[0].x === 1024, `seed ${seed}: the first site isn't the field`);
    for (let i = 0; i < sites.length; i++)
        for (let j = i + 1; j < sites.length; j++)
            expect(Math.hypot(sites[i].x - sites[j].x, sites[i].y - sites[j].y) >= siteData.settlementApart * data.tile, `seed ${seed}: sites ${i} and ${j} are too close`);
    for (const s of sites.slice(1)) {
        expect(s.food.length >= siteData.settlements.food.least, `seed ${seed}: ${s.id} has only ${s.food.length} food spots`);
        expect(new Set(s.food.map((f) => `${f.x},${f.y}`)).size === s.food.length, `seed ${seed}: two of ${s.id}'s food spots are in one place`);
    }
}
if (problems.length) {
    console.error(`check-generation: ${problems.length} problems:\n  ${problems.slice(0, 25).join('\n  ')}`);
    process.exit(1);
}
console.log('check-generation: OK (40 seeds: plains round the spawn, a volcanic band beside it, features where the table says; every biome turns up, far out too)');
