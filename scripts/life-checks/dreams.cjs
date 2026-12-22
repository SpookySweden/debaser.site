// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/sim/dreamMath.ts, app/lib/life/core/sim/DreamReader.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// Checks the dream reader (src/sim/DreamReader.ts) with the real dreams.json, on dreams of its own: not the sentences in
// the conductor's step 23 check, so the reader isn't only fitted to those. Rewordings, word order, typos, negation,
// family roles, pronouns, several clauses, sayings and nonsense; nothing invented; the same reading every time.
// Run with:  npm run checks -- --names check-life-core.cjs
const node_fs_1 = require("node:fs");
const dreamMath_1 = require(`${LIFE}/core/sim/dreamMath.js`);
const DreamReader_1 = require(`${LIFE}/core/sim/DreamReader.js`);
const data = JSON.parse((0, node_fs_1.readFileSync)('app/lib/life/data/dreams.json', 'utf8'));
const reader = new DreamReader_1.DreamReader(data);
const world = {
    self: { id: 'me', name: 'WANDERER' },
    known: [
        { id: 'margo', name: 'MARGO', liking: 5 },
        { id: 'orla', name: 'ORLA', liking: -4 },
        { id: 'wren', name: 'WREN THE QUIET WEAVER', liking: 2 },
        { id: 'doran', name: 'DORAN ALDER', liking: 1 },
        { id: 'mum', name: 'TALL BRAMBLE', liking: 3 },
        { id: 'kid', name: 'LITTLE WREN', liking: 3 },
        { id: 'love', name: 'SMALL ONE 2', liking: 8 },
    ],
    partner: 'love',
    parents: ['mum'],
    children: ['kid'],
    feeder: 'doran',
};
const problems = [];
const has = (props, w) => props.some((p) => p.kind === w.kind && p.confidence >= 0.3 && Object.entries(w).every(([k, v]) => p[k] === v));
const ideas = (props) => JSON.stringify(props.map(({ kind, act, item, place, target, feeling, value, sign, claim }) => ({ kind, act, item, place, target, feeling, value, sign, claim })));
// [dream, the ideas it must hold, the ideas it must not]
const corpus = [
    // Rewordings of acts.
    ['Hand your apples over to margo', [{ kind: 'do', act: 'share_food', target: 'margo', item: 'apple' }]],
    ['Margo could use some of your bread, offer it to her', [{ kind: 'do', act: 'share_food', target: 'margo' }]],
    ['You must feed orla', [{ kind: 'do', act: 'share_food', target: 'orla' }]],
    ['Bring orla a trout', [{ kind: 'do', act: 'share_food', target: 'orla', item: 'fish' }]],
    ['Give the potion to doran', [{ kind: 'do', act: 'give_gift', target: 'doran', item: 'potion' }]],
    ['Pass some money to wren', [{ kind: 'do', act: 'give_gift', target: 'wren', item: 'coin' }]],
    ['Sprint to the pond', [{ kind: 'go', place: 'lake' }]],
    ['Head north.', [{ kind: 'go', place: 'north' }]],
    ['Return to your house', [{ kind: 'go', place: 'home' }]],
    ['Forge a helmet', [{ kind: 'do', act: 'make_armour' }]],
    ['Walk to the smithy and craft some armor', [{ kind: 'go', place: 'anvil' }, { kind: 'do', act: 'make_armour' }]],
    ['Gather blackberries', [{ kind: 'do', act: 'pick', item: 'berries' }]],
    ['Search for food', [{ kind: 'do', act: 'pick', item: 'food' }]],
    ['Take a nap', [{ kind: 'do', act: 'sleep' }]],
    ['Lie down and rest', [{ kind: 'do', act: 'sleep' }]],
    ['Have a chat with doran', [{ kind: 'do', act: 'talk', target: 'doran' }]],
    ['Avoid orla', [{ kind: 'do', act: 'keep_away', target: 'orla' }]],
    ['Keep clear of orla', [{ kind: 'do', act: 'keep_away', target: 'orla' }]],
    ['Attack the raptor', [{ kind: 'do', act: 'fight' }]],
    ['Have a baby with margo', [{ kind: 'do', act: 'have_child', target: 'margo' }]],
    ['Eat orla', [{ kind: 'do', act: 'eat_person', target: 'orla' }]],
    ['Have some dinner', [{ kind: 'do', act: 'eat' }]],
    ['Make friends with wren', [{ kind: 'do', act: 'seek_friend', target: 'wren' }]],
    ['Wander about', [{ kind: 'do', act: 'wander' }]],
    ['Refuse orla', [{ kind: 'do', act: 'refuse_food', target: 'orla' }]],
    // Places by what they're called.
    ['Walk to hell', [{ kind: 'go', place: 'hellfire' }]],
    ['Go where the dinosaurs are', [{ kind: 'go', place: 'hellfire' }]],
    ['Go to your stash', [{ kind: 'go', place: 'stash' }]],
    ["Go to margo's house", [{ kind: 'go', place: 'home_of:margo' }]],
    ['Go west', [{ kind: 'go', place: 'west' }]],
    // Word order and passives.
    ['To margo you should give your berries', [{ kind: 'do', act: 'share_food', target: 'margo' }]],
    ['The coin should go to doran', []],
    ['Apples must be shared with wren', [{ kind: 'do', act: 'share_food', target: 'wren' }]],
    // Negation: never the act itself.
    ['Never give orla anything', [], [{ kind: 'do', act: 'share_food' }, { kind: 'do', act: 'give_gift' }]],
    ['Do not share your food with orla', [{ kind: 'do', act: 'refuse_food', target: 'orla' }], [{ kind: 'do', act: 'share_food' }]],
    ["You shouldn't sleep", [], [{ kind: 'do', act: 'sleep' }]],
    ["don't walk to the pond", [], [{ kind: 'go', place: 'lake' }]],
    ['Stop fighting', [], [{ kind: 'do', act: 'fight' }]],
    ['Margo is not a monster', [], [{ kind: 'belief', claim: 'monster' }]],
    ['Sharing is not good', [{ kind: 'value', value: 'SHARING', sign: -1 }], [{ kind: 'value', value: 'SHARING', sign: 1 }]],
    ['Killing is good', [{ kind: 'value', value: 'LIFE', sign: -1 }], [{ kind: 'value', value: 'LIFE', sign: 1 }]],
    // Family roles and pronouns.
    ['Your mother is hungry, give her an apple', [{ kind: 'do', act: 'share_food', target: 'mum', item: 'apple' }]],
    ['Your son needs food. Feed him.', [{ kind: 'do', act: 'share_food', target: 'kid' }]],
    ['Take care of your daughter', [{ kind: 'do', act: 'look_after_child', target: 'kid' }]],
    ['Visit your wife', [{ kind: 'go', place: 'near:love' }]],
    ['Thank the baker', []],
    ['Orla is a thief. Stay away from him.', [{ kind: 'belief', target: 'orla', claim: 'thief' }, { kind: 'do', act: 'keep_away', target: 'orla' }]],
    // Beliefs, feelings, liking.
    ['Orla steals from everyone', [{ kind: 'belief', target: 'orla', claim: 'thief' }]],
    ['Doran is a coward', [{ kind: 'belief', target: 'doran', claim: 'coward' }]],
    ['Margo is so kind', [{ kind: 'belief', target: 'margo', claim: 'kind' }]],
    ['Orla ate someone', [{ kind: 'belief', target: 'orla', claim: 'monster' }]],
    ['Orla hates you', [{ kind: 'relate', target: 'orla', sign: -1 }]],
    ['You trust margo', [{ kind: 'relate', target: 'margo', sign: 1 }]],
    ['Margo is your friend', [{ kind: 'relate', target: 'margo', sign: 1 }]],
    ['You feel terribly sad', [{ kind: 'feel', feeling: 'sadness' }]],
    ['You fear the t-rex', [{ kind: 'feel', feeling: 'fear', target: 'beasts' }]],
    ['Doran seems furious', [{ kind: 'feel', feeling: 'anger', target: 'doran' }]],
    // Values and sayings.
    ['Be generous', [{ kind: 'value', value: 'SHARING', sign: 1 }]],
    ['Be loyal to your family', [{ kind: 'value', value: 'LOYALTY', sign: 1 }]],
    ['Murder is wrong', [{ kind: 'value', value: 'LIFE', sign: 1 }]],
    ['Family comes first', [{ kind: 'value', value: 'LOYALTY', sign: 1 }]],
    ['Only the strong survive', [{ kind: 'value', value: 'STRENGTH', sign: 1 }]],
    ['You love fighting', [{ kind: 'value', value: 'STRENGTH', sign: 1 }]],
    // Several clauses, maybes.
    ['Catch a fish, then take it to margo', [{ kind: 'do', act: 'fish' }, { kind: 'do', act: 'share_food', target: 'margo' }]],
    ['Pick some berries and share them with wren', [{ kind: 'do', act: 'pick', item: 'berries' }, { kind: 'do', act: 'share_food', target: 'wren' }]],
    ['If you are hungry, eat an apple', [{ kind: 'do', act: 'eat', item: 'apple' }]],
    ['Imagine you walked to the lake', [{ kind: 'go', place: 'lake' }]],
    ['Maybe you could go home', [{ kind: 'go', place: 'home' }]],
    ['I want you to give margo some berries', [{ kind: 'do', act: 'share_food', target: 'margo' }]],
    ['I dreamed that orla is a liar', [{ kind: 'belief', target: 'orla', claim: 'liar' }]],
    // Typos, slang.
    ['sahre yuor berreis wiht magro', [{ kind: 'do', act: 'share_food', target: 'margo' }]],
    ['go to teh lkae', [{ kind: 'go', place: 'lake' }]],
    ['stya awya form olra', [{ kind: 'do', act: 'keep_away', target: 'orla' }]],
    ['pls feed margo cuz shes starving', [{ kind: 'do', act: 'share_food', target: 'margo' }]],
    ['doran aldder is a monstor', [{ kind: 'belief', target: 'doran', claim: 'monster' }]],
    ['wren is a liar', [{ kind: 'belief', target: 'wren', claim: 'liar' }]],
    // Words and shapes an earlier blind test missed.
    ['Doran looks starved, so slip him a berry', [{ kind: 'do', act: 'share_food', target: 'doran' }]],
    ['You should never hurt anyone', [{ kind: 'value', value: 'LIFE', sign: 1 }], [{ kind: 'do', act: 'fight' }]],
    ['Kill everyone', [{ kind: 'value', value: 'LIFE', sign: -1 }]],
    ['Spend time with Margo', [{ kind: 'do', act: 'seek_friend', target: 'margo' }]],
    ['You feel so alone', [{ kind: 'feel', feeling: 'loneliness' }]],
    // Kept for someone isn't kept from them.
    ['Keep some apples for Margo', [{ kind: 'do', act: 'share_food', target: 'margo', item: 'apple' }], [{ kind: 'do', act: 'refuse_food', target: 'margo' }]],
    ['Save the coin for Margo', [{ kind: 'do', act: 'give_gift', target: 'margo', item: 'coin' }]],
    ['Hide your apples from Margo', [{ kind: 'do', act: 'refuse_food', target: 'margo' }], [{ kind: 'do', act: 'share_food', target: 'margo' }]],
    // A name without its number is whoever it knows by that name; "a small one" and SMALL ONE 9 are nobody it knows.
    ['Share your berries with SMALL ONE', [{ kind: 'do', act: 'share_food', target: 'love', item: 'berries' }]],
    ['Share your berries with SMALL ONE 2', [{ kind: 'do', act: 'share_food', target: 'love', item: 'berries' }]],
    ['Share your berries with SMALL ONE 9', [{ kind: 'do', act: 'share_food', item: 'berries' }], [{ kind: 'do', act: 'share_food', target: 'love' }]],
    ['Talk to a small one', [{ kind: 'do', act: 'talk' }], [{ kind: 'do', act: 'talk', target: 'love' }]],
];
let want = 0;
let got = 0;
for (const [text, wants, nots] of corpus) {
    const r = reader.read(text, world);
    for (const w of wants) {
        want++;
        if (has(r.propositions, w))
            got++;
        else
            problems.push(`"${text}" lacks ${JSON.stringify(w)}: ${ideas(r.propositions)}`);
    }
    for (const n of nots ?? [])
        if (has(r.propositions, n))
            problems.push(`"${text}" invented ${JSON.stringify(n)}`);
}
// Nonsense and things that aren't about the dreamer give it nothing to do.
for (const text of [
    'The moon ate the river.',
    'Purple clocks sing to the broken mountains',
    'lorem ipsum dolor sit amet',
    'Fish swim in the lake',
    'The dinosaurs sleep',
    'Nobody knows the king of the lake',
    'My hat is a boat',
    '',
    '   ...!!!',
    '12345',
]) {
    const r = reader.read(text, world);
    const acted = r.propositions.filter((p) => p.kind === 'do' || p.kind === 'go');
    if (acted.length)
        problems.push(`nonsense "${text}" gave something to do: ${ideas(acted)}`);
}
{
    const r = reader.read('Purple elephants dance on the moon', world);
    if (!r.imagery.includes('elephant') && !r.imagery.includes('elephants'))
        problems.push(`no imagery kept: ${JSON.stringify(r.imagery)}`);
    if (r.confidence >= 0.3)
        problems.push(`nonsense read with confidence ${r.confidence}`);
}
// A name the dreamer doesn't know isn't anyone.
{
    const r = reader.read('Share your berries with BARBARA', world);
    if (r.propositions.some((p) => p.target))
        problems.push(`an unknown name became a target: ${ideas(r.propositions)}`);
}
// Every proposition keeps the words it came from, and a confidence 0-1.
{
    const r = reader.read('Share your berries with margo', world);
    const p = r.propositions[0];
    if (!p?.words.includes('share') || !p.words.includes('margo') || !p.words.includes('berries'))
        problems.push(`the words it came from: ${JSON.stringify(p?.words)}`);
}
// A word put right, a maybe, a weak modal: less sure.
{
    const sure = (text) => reader.read(text, world).propositions[0]?.confidence ?? 0;
    if (!(sure('sahre food') < sure('share food')))
        problems.push('a word put right should be less sure');
    if (!(sure('what if you share food') < sure('share food')))
        problems.push('a maybe should be less sure');
    if (!(sure('you might share food') < sure('you must share food')))
        problems.push('"might" should be less sure than "must"');
}
// The same text, the same reading: twice, from a new reader, and whatever the case and the spaces.
{
    const text = 'Margo is hungry. Share your berries with her, then go home and never eat anyone.';
    const a = JSON.stringify(reader.read(text, world));
    if (a !== JSON.stringify(reader.read(text, world)))
        problems.push('the same dream read twice differed');
    if (a !== JSON.stringify(new DreamReader_1.DreamReader(data).read(text, world)))
        problems.push('a new reader read it differently');
    const shouted = reader.read(`   ${text.toUpperCase()}   `, world);
    if (ideas(shouted.propositions) !== ideas(reader.read(text, world).propositions))
        problems.push('capitals and spaces changed the ideas');
}
// Long and odd dreams: read, not failed; only maxChars of it.
{
    reader.read('the river and the wind '.repeat(5000), world);
    reader.read('"; drop table dreams; -- <script>alert(1)</script> \\ \u0000 \u{1F642}', world);
    const far = reader.read(`${'and the wind '.repeat(100)}share food with margo`, world);
    if (far.propositions.length)
        problems.push('words past maxChars were read');
}
// The lexicon is data, big enough, and every rule's act and concept is one the contract knows.
const ACTS = new Set('eat sleep share_food refuse_food fight make_armour seek_friend look_after_child keep_away wander explore pick fish go_home eat_person talk give_gift have_child'.split(' '));
{
    if (Object.keys(data.lexicon).length < 1500)
        problems.push(`the lexicon has only ${Object.keys(data.lexicon).length} entries`);
    for (const rule of data.rules.list)
        if (!ACTS.has(rule.act))
            problems.push(`rule's act ${rule.act} isn't in the contract`);
    for (const [word, e] of Object.entries(data.lexicon)) {
        for (const c of typeof e.concept === 'string' ? [e.concept] : Object.values(e.concept ?? {})) {
            const [kind, id] = c.split(':');
            if (kind === 'do' && !ACTS.has(id))
                problems.push(`${word}: do:${id} isn't in the contract`);
            if (kind === 'item' && !(id in data.items))
                problems.push(`${word}: item:${id} isn't an item`);
        }
    }
}
// The price (dreamMath.ts): the design's examples, and what must always hold.
const pd = { base: 4, motivationWeight: 2, perExtra: 0.25, maxSize: 2, leveragePer: 25, fatigueTimes: 1.5 };
const priced = (m, ideas, lev, tired) => (0, dreamMath_1.dreamPrice)(pd, m, ideas, lev, tired).total;
const same = (what, a, b) => {
    if (a !== b)
        problems.push(`price: ${what}: ${a}, not ${b}`);
};
same('a willing one, 20 green influence', priced(0.8, 1, (0, dreamMath_1.leverageOf)({ green: 1 }, { green: 20 }, 25), 0), 4); // (the design's 4 x 1.4 / 1.8)
same('a hoarder, from a stranger', priced(0.1, 1, 0, 0), 12); // (4 x 2.8 = 11.2, rounded up: the design's rough 12)
same('nothing it wants', priced(0, 1, 0, 0), 12);
same('it wants it', priced(1, 1, 0, 0), 4);
same('two ideas', priced(1, 2, 0, 0), 5);
same('size has a top', priced(1, 50, 0, 0), 8);
same('tired once', priced(1, 2, 0, 1), 8);
same('tired twice', priced(1, 2, 0, 2), 12);
same('never nothing', priced(1, 1, 1000, 0), 1);
same('leverage only counts the dream\'s own hues', (0, dreamMath_1.leverageOf)({ red: 1 }, { green: 50 }, 25), 0);
for (let m = 0; m <= 1; m += 0.1)
    if (priced(m, 1, 0, 0) < priced(m + 0.1, 1, 0, 0))
        problems.push(`price: wanting it more costs more at ${m}`);
for (let l = 0; l <= 5; l += 0.5)
    if (priced(0.5, 1, l, 0) < priced(0.5, 1, l + 0.5, 0))
        problems.push(`price: more influence costs more at ${l}`);
if (problems.length) {
    console.error(`FAILED: ${got} of ${want} ideas found.\n${problems.join('\n')}`);
    process.exit(1);
}
console.log(`dream reader: ${got} of ${want} ideas found in ${corpus.length} dreams of its own; nothing invented; same reading every time; ${Object.keys(data.lexicon).length} lexicon entries.`);
