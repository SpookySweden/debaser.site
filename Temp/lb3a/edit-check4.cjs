const fs=require('fs');const f='Temp/check-leaguebot-tags.cjs';let s=fs.readFileSync(f,'utf8');
const rep=(a,b)=>{if(!s.includes(a))throw new Error('missing: '+a);s=s.replace(a,b);};
rep("    assert.deepEqual(t.tagSearch(index, '../etc'), { kind: 'none' });",
"    assert.deepEqual(t.tagSearch(index, '../etc'), { kind: 'none' });\n    assert.deepEqual(t.tagSearch(index, 'constructor'), { kind: 'none' }, \"a word on every object's chain is not a tag\");\n    assert.deepEqual(t.tagSearch(index, 'tostring'), { kind: 'none' });");
rep("    assert.ok(!('7' in idx.said), 'no IN SHORT for a champion Riot did not change');",
"    assert.ok(!('7' in idx.said), 'no IN SHORT for a champion Riot did not change');\n    const filesOnly = { champions: { 103: [{ from: 'files', part: 'BASE STATS', stat: 'BASE ARMOR', before: '21', after: '22', way: 'buff' }] }, items: {}, runes: {} };\n    const idxFiles = t.buildIndex({ ugg: '16_23', built: 'now', slices: [ahriNow], previous: new Map(), notes: filesOnly, model, vocabulary, overrides: null, gold: () => null, runeName: () => null });\n    assert.ok(!('103' in idxFiles.said), \"no IN SHORT when only the files changed her: the card heads Riot's lines with it\");");
rep("planted('builds/tags.js', \" && o.notes?.champions[id]?.length\", '')", "planted('builds/tags.js', \"?.some((x) => x.from === 'riot')\", '?.length')");
rep("planted('builds/tags.js', ' || !index.words[id]', '')", "planted('builds/tags.js', ' || !own(index.words, id)', ' || !index.words[id]')");
fs.writeFileSync(f,s);console.log('ok');
