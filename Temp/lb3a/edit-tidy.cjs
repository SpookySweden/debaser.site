const fs=require('fs');const f='scripts/leaguebot-builds/tagging.mjs';let s=fs.readFileSync(f,'utf8');
const rep=(a,b)=>{if(!s.includes(a))throw new Error('missing: '+a);s=s.replace(a,b);};
rep("const tally = { kept: 0, again: 0, dropped: 0 };","const tally = { kept: 0, again: 0, dropped: 0, tidied: 0 };");
rep("          problems = p.answerProblems(asked.pass, answer, known, ids);","          const tidied = p.tidyAnswer(asked.pass, answer, known);\n          answer = tidied.answer;\n          tally.tidied += tidied.dropped;\n          problems = p.answerProblems(asked.pass, answer, known, ids);");
rep("refused twice and dropped; cost","refused twice and dropped; ${tally.tidied} stray or extra tags or words tidied away; cost");
fs.writeFileSync(f,s);console.log('ok');
