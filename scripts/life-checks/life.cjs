// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/life/lifeMath.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// Checks that the life bar and the heart always agree: every body pixel on the bar has exactly one spot in the heart
// (armour pixels are only on the bar, at its right end), the pixels come in the order from life.json, and damage
// empties the heart from the top down. And gold pixels: hurt takes them, hunger never does, eating doesn't bring them
// back, a potion makes no more than its share, the curse never corrupts them, and growing up keeps them.
// Run with:  npm run checks -- --names check-life-core.cjs
// Uses the real life.json and the same rules the game draws with.
const node_fs_1 = require("node:fs");
const lifeMath_1 = require(`${LIFE}/core/life/lifeMath.js`);
const config = JSON.parse((0, node_fs_1.readFileSync)('app/lib/life/data/life.json', 'utf8'));
(0, lifeMath_1.checkLifeConfig)(config);
const problems = [];
const expect = (ok, msg) => ok || problems.push(msg);
// Every heart size from 1 to 300 pixels.
for (let count = 1; count <= 300; count++) {
    const { w, h, pixels } = (0, lifeMath_1.heartShape)(count);
    expect(pixels.length === count, `${count} pixels: heart has ${pixels.length} spots`);
    const seen = new Set(pixels.map((p) => `${p.x},${p.y}`));
    expect(seen.size === count, `${count} pixels: two bar pixels share one spot in the heart`);
    expect(pixels.every((p) => p.x >= 0 && p.y >= 0 && p.x < w && p.y < h), `${count} pixels: a heart pixel is outside the heart`);
    // Bar pixels further right sit at the same height or higher in the heart, so damage empties it from the top.
    expect(pixels.every((p, i) => i === 0 || p.y <= pixels[i - 1].y), `${count} pixels: heart doesn't empty from the top`);
}
// Pixel kinds: base pink with every mix of extras. The body's pixels (purple, gold, pink) come first, in life.json's
// order; then the armour's (brown, silver), in life.json's order. Purple + gold replace pink; armour is extra.
const base = 19;
for (const purple of [0, 2])
    for (const gold of [0, 3])
        for (const brown of [0, 4])
            for (const silver of [0, 5]) {
                const slots = (0, lifeMath_1.heartSlots)(config, base, { purple, gold, brown, silver });
                const label = `purple ${purple}, gold ${gold}, brown ${brown}, silver ${silver}`;
                expect(slots.length === base + brown + silver, `${label}: ${slots.length} pixels, expected ${base + brown + silver}`);
                expect(slots.filter((k) => k === 'pink').length === base - purple - gold, `${label}: wrong number of pink pixels`);
                const body = slots.filter((k) => !(0, lifeMath_1.isArmour)(k)).length;
                expect(body === base, `${label}: ${body} body pixels, expected ${base} (the heart's size)`);
                expect(slots.every((k, i) => (0, lifeMath_1.isArmour)(k) === i >= body), `${label}: armour pixels must all be at the right end of the bar`);
                const ranks = slots.map((k) => config.order.indexOf(k));
                const inOrder = (from, to) => ranks.slice(from, to).every((r, i, a) => i === 0 || r >= a[i - 1]);
                expect(inOrder(0, body) && inOrder(body, slots.length), `${label}: pixels are not in the order ${config.order.join(', ')}`);
                // Every life value: body pixels left of bodyLeft show their colour, armour pixels left of armourLeft too; the rest are lost.
                for (let bodyLeft = 0; bodyLeft <= body; bodyLeft++)
                    for (let armourLeft = 0; armourLeft <= slots.length - body; armourLeft++)
                        slots.forEach((kind, i) => {
                            const c = (0, lifeMath_1.pixelColour)(config, slots, i, bodyLeft, armourLeft);
                            const lit = i < body ? i < bodyLeft : i - body < armourLeft;
                            if (lit)
                                expect(config.colours[kind].includes(c), `${label}, life ${bodyLeft}+${armourLeft}: pixel ${i} should be ${kind}`);
                            else
                                expect(c === config.colours.lost, `${label}, life ${bodyLeft}+${armourLeft}: pixel ${i} should be lost`);
                        });
            }
// A heart that grows (your child growing up) or shrinks keeps its share: within half a pixel of the same share (or a
// pixel, where that would make a heart that isn't full full, or one that isn't empty empty); full stays full, empty
// stays empty, and the result always fits the new heart (which has a spot for every pixel: checked above).
for (let max = 1; max <= 120; max++)
    for (let newMax = 1; newMax <= 120; newMax++)
        for (let left = 0; left <= max; left++) {
            const n = (0, lifeMath_1.grownLeft)(left, max, newMax);
            const label = `growing ${left}/${max} to ${newMax}`;
            expect(Number.isInteger(n) && n >= 0 && n <= newMax, `${label}: ${n} is outside the new heart`);
            if (left === max)
                expect(n === newMax, `${label}: a full heart should stay full (got ${n})`);
            else if (left === 0)
                expect(n === 0, `${label}: an empty heart should stay empty (got ${n})`);
            else {
                expect(n >= 1 && (n < newMax || newMax === 1), `${label}: a heart that isn't full or empty shouldn't become so (got ${n})`);
                const off = Math.abs(n - (left / max) * newMax);
                expect(off <= 0.5 || (off <= 1 && (n === 1 || n === newMax - 1)), `${label}: ${n} is not the same share (${((left / max) * newMax).toFixed(2)})`);
            }
        }
// The growing-up hearts of the placeholder art (tools/make-placeholder-art.mjs): baby 7, then 10 to 48 pixels.
for (const [from, to] of [[7, 14], [14, 17], [17, 19], [7, 23], [23, 35], [35, 48], [7, 10], [13, 16], [16, 21]]) {
    const { pixels } = (0, lifeMath_1.heartShape)(to);
    expect(pixels.length === to, `a ${from}-pixel heart growing to ${to}: the new heart has ${pixels.length} spots`);
}
// ---------- gold pixels: hurt takes them, hunger never does ----------
// Every body size from 1 to 48 pixels, with every mix of purple and gold that fits (and armour on the bar after
// it), goes through a long run of hurt, hunger, eating, potions, the curse and mending, in a fixed pseudo-random
// order (the same every time). After each step: the bar and the heart still agree, hunger never took a gold pixel,
// hurt took them only once the pink ones were gone, eating never brings gold back, and no more than the most a
// potion may make are gold.
let seed = 1;
const roll = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
const count = (kinds, kind) => kinds.filter((k) => k === kind).length;
const checkBody = (b, max, armour, label, bar = true) => {
    expect(b.kinds.length === max && b.left >= 0 && b.left <= max, `${label}: the body has ${b.kinds.length} pixels and ${b.left} left (it should have ${max})`);
    const tidy = (0, lifeMath_1.tidyBody)(config, b.kinds, b.left);
    expect(b.kinds.every((k, i) => k === tidy[i]), `${label}: the pixels still there (or the lost ones) are out of order`);
    expect(!b.kinds.slice(b.left).includes('gold'), `${label}: a lost pixel is gold (gold is used up when it's lost)`);
    if (!bar)
        return;
    // The bar (body, then armour) and the heart: body pixel i is lit on the bar exactly when it's lit in the heart.
    const slots = [...b.kinds, ...Array(armour).fill('silver')];
    const heart = (0, lifeMath_1.heartShape)(max).pixels;
    expect(heart.length === max, `${label}: the heart has ${heart.length} spots for ${max} pixels`);
    for (let i = 0; i < slots.length; i++) {
        const c = (0, lifeMath_1.pixelColour)(config, slots, i, b.left, armour);
        if (i < b.left || (i >= max && i - max < armour))
            expect(config.colours[slots[i]].includes(c), `${label}: bar pixel ${i} should be ${slots[i]}`);
        else
            expect(c === config.colours.lost, `${label}: bar pixel ${i} should be lost`);
    }
};
let steps = 0;
for (let max = 1; max <= 48; max++)
    for (let purple = 0; purple <= Math.min(3, max); purple++)
        for (let gold = 0; gold <= Math.min(5, max - purple); gold++) {
            const armour = (max + purple + gold) % 3;
            let b = { kinds: (0, lifeMath_1.heartSlots)(config, max, { purple, gold, brown: 0, silver: 0 }), left: max };
            const most = Math.max(gold, (0, lifeMath_1.goldMost)(config, max));
            for (let step = 0; step < 60; step++, steps++) {
                const n = 1 + roll(Math.max(1, Math.ceil(max / 3)));
                const before = { ...b, kinds: [...b.kinds] };
                const there = (kind) => (0, lifeMath_1.countBody)(before, kind);
                const label = `${max} pixels (${purple} purple, ${gold} gold at first), step ${step}`;
                switch (roll(6)) {
                    case 0: {
                        // Hurt: the last pixels still there go, pink first, then gold, then purple.
                        const r = (0, lifeMath_1.loseBody)(config, b, n, 'hurt');
                        expect(r.lost === Math.min(n, before.left), `${label}, hurt ${n}: ${r.lost} went (expected ${Math.min(n, before.left)})`);
                        const goldGone = Math.min(there('gold'), Math.max(0, n - there('pink')));
                        expect((0, lifeMath_1.countBody)(r.body, 'gold') === there('gold') - goldGone && r.gold === goldGone, `${label}, hurt ${n}: it should have taken ${goldGone} gold`);
                        b = r.body;
                        break;
                    }
                    case 1: {
                        // Hunger: never gold; pink, then purple; it stops at the gold.
                        const r = (0, lifeMath_1.loseBody)(config, b, n, 'hunger');
                        expect((0, lifeMath_1.countBody)(r.body, 'gold') === there('gold') && r.gold === 0, `${label}, hunger ${n}: hunger took a gold pixel`);
                        expect(r.lost === Math.min(n, before.left - there('gold')), `${label}, hunger ${n}: ${r.lost} went (it should stop only at the gold)`);
                        b = r.body;
                        break;
                    }
                    case 2: {
                        // Eating: lost pixels come back (purple first, then pink), never gold.
                        const r = (0, lifeMath_1.gainBody)(config, b, n);
                        expect(r.left === Math.min(max, before.left + n) && (0, lifeMath_1.countBody)(r, 'gold') === there('gold'), `${label}, eating ${n}: wrong pixels came back`);
                        b = r;
                        break;
                    }
                    case 3: {
                        // A potion: lost pink ones come back gold first, then pink ones still there turn gold; never over the most.
                        const r = (0, lifeMath_1.gildBody)(config, b, n, most);
                        const want = Math.max(0, Math.min(n, most - there('gold'), count(before.kinds, 'pink')));
                        expect(r.made === want && (0, lifeMath_1.countBody)(r.body, 'gold') === there('gold') + want, `${label}, potion of ${n}: ${r.made} turned gold (expected ${want})`);
                        expect(r.body.left === before.left + Math.min(want, (0, lifeMath_1.countBody)(before, 'pink', true)), `${label}, potion of ${n}: it should heal lost pink pixels first`);
                        expect((0, lifeMath_1.countBody)(r.body, 'gold') <= most, `${label}: more gold than a potion may make`);
                        b = r.body;
                        break;
                    }
                    case 4: {
                        // The curse: a pink pixel turns purple, never a gold one; as many are left.
                        const r = (0, lifeMath_1.corruptBody)(config, b);
                        if (r)
                            expect(count(r.kinds, 'purple') === count(before.kinds, 'purple') + 1 && (0, lifeMath_1.countBody)(r, 'gold') === there('gold') && r.left === before.left, `${label}: the curse corrupted the wrong pixel`);
                        else
                            expect(!before.kinds.includes('pink'), `${label}: the curse found no pink pixel, but there is one`);
                        b = r ?? b;
                        break;
                    }
                    default: {
                        // Mending: a purple pixel goes back to pink.
                        const r = (0, lifeMath_1.uncorruptBody)(config, b);
                        if (r)
                            expect(count(r.kinds, 'purple') === count(before.kinds, 'purple') - 1 && (0, lifeMath_1.countBody)(r, 'gold') === there('gold') && r.left === before.left, `${label}: mending changed the wrong pixel`);
                        b = r ?? b;
                    }
                }
                checkBody(b, max, armour, label);
                // Saved and loaded: the same pixels left, the same gold (the purple ones it has come first).
                const loaded = (0, lifeMath_1.restoreBody)(config, [...b.kinds], b.left, (0, lifeMath_1.countBody)(b, 'gold'));
                expect(loaded.left === b.left && (0, lifeMath_1.countBody)(loaded, 'gold') === (0, lifeMath_1.countBody)(b, 'gold') && count(loaded.kinds, 'purple') === count(b.kinds, 'purple'), `${label}: saved and loaded, it's not the same`);
                checkBody(loaded, max, armour, `${label} (loaded)`, false);
            }
        }
// A heart down to its gold pixels: hunger can't take it any lower.
{
    let b = { kinds: (0, lifeMath_1.heartSlots)(config, 19, { purple: 1, gold: 4, brown: 0, silver: 0 }), left: 19 };
    b = (0, lifeMath_1.loseBody)(config, b, 100, 'hunger').body;
    expect(b.left === 4 && (0, lifeMath_1.countBody)(b, 'gold') === 4, `19 pixels with 4 gold, starved: ${b.left} left (expected the 4 gold)`);
    b = (0, lifeMath_1.loseBody)(config, b, 1, 'hurt').body;
    expect(b.left === 3 && (0, lifeMath_1.countBody)(b, 'gold') === 3 && count(b.kinds, 'pink') === 15, 'a gold pixel lost to hurt should come back as a lost pink one');
}
// Growing up keeps the gold (and the purple), and the share of its heart, but never fewer than its gold pixels.
for (let from = 1; from <= 36; from++)
    for (let to = 1; to <= 36; to++)
        for (const purple of [0, 1])
            for (let gold = 0; gold <= Math.min(4, from - purple); gold++)
                for (let left = gold; left <= from; left += Math.max(1, Math.floor(from / 5))) {
                    const start = (0, lifeMath_1.restoreBody)(config, (0, lifeMath_1.heartSlots)(config, from, { purple: Math.min(purple, from), gold: 0, brown: 0, silver: 0 }), left, gold);
                    const grown = (0, lifeMath_1.regrowBody)(config, start, to);
                    const label = `growing ${left}/${from} (${gold} gold, ${purple} purple) to ${to}`;
                    const keep = Math.min(gold, to - Math.min(purple, to));
                    expect((0, lifeMath_1.countBody)(grown, 'gold') === keep, `${label}: ${(0, lifeMath_1.countBody)(grown, 'gold')} gold (expected ${keep})`);
                    expect(count(grown.kinds, 'purple') === Math.min(purple, to), `${label}: lost its purple pixel`);
                    expect(grown.left === Math.min(to, Math.max(keep, (0, lifeMath_1.grownLeft)(left, from, to))), `${label}: ${grown.left} left`);
                    checkBody(grown, to, 1, label, left === gold || left === from);
                }
// Too much purple + gold for the pixels there are is refused.
let refused = false;
try {
    (0, lifeMath_1.heartSlots)(config, 3, { purple: 2, gold: 2, brown: 0, silver: 0 });
}
catch {
    refused = true;
}
expect(refused, 'more purple + gold than the character has pixels should be refused');
expect(lifeMath_1.PIXEL_KINDS.every((k) => config.order.includes(k)), 'life.json "order" is missing a kind');
if (problems.length) {
    console.error(`FAILED (${problems.length} problems):\n  ` + problems.slice(0, 20).join('\n  '));
    process.exit(1);
}
const example = (0, lifeMath_1.heartShape)(base);
console.log(`OK: bar and heart agree for every heart size 1-300 and every life value (a ${base}-pixel heart is ${example.w}x${example.h}); a growing heart keeps its share and its gold; ` +
    `gold pixels: ${steps} steps of hurt, hunger, eating, potions and the curse (hunger never took gold, the bar and the heart always agreed).`);
