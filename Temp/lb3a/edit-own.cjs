const fs=require('fs');const f='app/lib/leaguebot/builds/tags.ts';let s=fs.readFileSync(f,'utf8');
const n=(s.match(/Object\.hasOwn\(/g)||[]).length;
s=s.split('Object.hasOwn(').join('own(');
const anchor="export const buildKey = ";
if(!s.includes(anchor))throw new Error('anchor');
s=s.replace(anchor,"/** The object's own key, never one on every object's chain (\"constructor\" and the like). */\nconst own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);\n\n"+anchor);
fs.writeFileSync(f,s);console.log('replaced',n);
