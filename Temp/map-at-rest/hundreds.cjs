const fs=require('fs');const at=(v,u)=>[...v].sort((a,b)=>a-b)[Math.min(v.length-1,Math.floor(u*v.length))];
const read=(f,grid)=>fs.readFileSync(f,'utf8').split('\n').filter(l=>l.startsWith('TIMES')&&l.includes(` ${grid} warm-up `)).map(l=>l.split(' warm-up ')[1].trim().split(' ').map(Number));
const D=process.argv[2];
for(const u of ['3950-34','3927-31'])for(const g of ['600x323','480x259']){const was=read(D+`holes-on-dots-${u}.txt`,g),now=read(D+`finer-warm-up-${u}.txt`,g);const say=(rows,a,b)=>{const v=rows.flatMap(r=>r.slice(a,b));return v.length?`${at(v,.95).toFixed(1)} (${(100*v.filter(x=>x>18.5).length/v.length).toFixed(0)}%)`:'-'};
console.log(`${u} ${g}: was / now, 19 in 20 under (over 18.5)`);for(const [a,b] of [[0,100],[100,300],[300,500],[500,800],[800,900],[100,900]])console.log(`   pictures ${a} to ${b}: ${say(was,a,b)} / ${say(now,a,b)}`);}
