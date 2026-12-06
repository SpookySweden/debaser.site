const fs=require('fs');const f='Temp/check-leaguebot-tags.cjs';let s=fs.readFileSync(f,'utf8');
const rep=(a,b)=>{if(!s.includes(a))throw new Error('missing: '+a);s=s.replace(a,b);};
rep("model and no network. Red first in the same call: four planted bugs","model and no network. Red first in the same call: six planted bugs");
rep("  return import(`${pathToFileURL(copy).href}?${Date.now()}`);","  plantedPrompt.n = (plantedPrompt.n ?? 0) + 1;\n  return import(`${pathToFileURL(copy).href}?${Date.now()}-${plantedPrompt.n}`);");
rep("'if (false) out.push(`${where}: made-up tag') }],","'if (false) out.push(`${where}: made-up tag') }],\n    ['F', { ...L, p: await plantedPrompt('if (known.has(t) && !out.includes(t)) out.push(t);', 'if (!out.includes(t)) out.push(t);') }],\n    ['F', { ...L, p: await plantedPrompt('most === undefined ? out : out.slice(0, most)', 'out') }],");
fs.writeFileSync(f,s);console.log('ok');
