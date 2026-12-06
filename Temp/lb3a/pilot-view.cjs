const fs=require('fs');const d='I:/DEBASER/leaguebot-builds/16_23/';const ix=JSON.parse(fs.readFileSync(d+'index.json','utf8'));const t=JSON.parse(fs.readFileSync(d+'tags.json','utf8'));
for(const b of ix.builds.filter(b=>[1,86,412].includes(b.championId)))console.log(b.championId,b.lane,b.games,b.tags.map(x=>ix.words[x].word).join(' | '));
console.log('said:',JSON.stringify(ix.said));console.log('dropped:',JSON.stringify(t.dropped));
for(const id of ['1','86','412'])console.log(id,'niche',JSON.stringify((t.champions[id]||{}).niche||[]).slice(0,400));
