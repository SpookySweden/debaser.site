const fs=require('fs');const t=JSON.parse(fs.readFileSync('I:/DEBASER/leaguebot-builds/16_23/tags.json','utf8'));
console.log('refused:');for(const [k,v] of Object.entries(t.refused||{}))console.log(' ',k,JSON.stringify(v).slice(0,300));
console.log('champions:');for(const [k,v] of Object.entries(t.champions||{}))console.log(' ',k,JSON.stringify(v).slice(0,400));
console.log('builds:',Object.keys(t.builds||{}).join(' '));console.log('items',Object.keys(t.items||{}).length,'runes',Object.keys(t.runes||{}).length);
const s=JSON.parse(fs.readFileSync('I:/DEBASER/leaguebot-builds/_batches.json','utf8'));console.log('retry',JSON.stringify(s.retry).slice(0,400));
