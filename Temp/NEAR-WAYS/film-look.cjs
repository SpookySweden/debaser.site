// node film-look.cjs film.mp4 : counts lone bright cells, changes and pictures that stand out from their neighbours
const {spawnSync}=require('node:child_process');const FF='C:/DEBASER-TOOLS/ffmpeg/bin/ffmpeg.exe';const W=384,H=216,n=W*H;
const r=spawnSync(FF,['-v','error','-threads','2','-i',process.argv[2],'-vf',`fps=20,scale=${W}:${H}:flags=neighbor,format=gray`,'-f','rawvideo','-'],{maxBuffer:2**30});const a=r.stdout,F=a.length/n|0,L=[],C=[],M=[];
for(let f=0;f<F;f++){let c=0,d=0,s=0;const o=f*n;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=o+y*W+x,v=a[i];s+=v;if(v>110&&v-Math.max(a[i-1],a[i+1],a[i-W],a[i+W])>50)c++;if(f&&Math.abs(v-a[i-n])>40)d++}L.push(c);C.push(d);M.push(s/n)}
const t=i=>(i/20).toFixed(2)+'s';console.log(process.argv[2].split(/[\\/]/).pop(),'pictures',F);console.log(' lone dots each second:',L.filter((_,i)=>i%20==0).join(' '));console.log(' mean light each second:',M.filter((_,i)=>i%20==0).map(v=>v.toFixed(0)).join(' '));
console.log(' biggest rise of dots in half a second:',L.map((v,i)=>[i,i>=10?v-L[i-10]:0]).sort((p,q)=>q[1]-p[1]).slice(0,3).map(([i,d])=>t(i)+' +'+d).join(', '));
console.log(' stand out:',C.map((v,i)=>[i,v,v/(1+((C[i-1]||0)+(C[i+1]||0))/2)]).filter(x=>x[1]>300&&x[2]>1.6).slice(0,14).map(x=>t(x[0])+' '+x[1]+' x'+x[2].toFixed(1)).join(', ')||'none');
