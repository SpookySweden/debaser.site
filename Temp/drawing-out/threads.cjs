/* THE DRAWING OUT: how many threads lie on the edge at once in the whole view, and how many of them over each other. node Temp/drawing-out/threads.cjs */
const {engine}=require('../THE-VIEW/load.cjs');const e=engine();e.lib('cyclical/drawing-in.ts').MASS.on=true;const R=e.lib('cyclical/rails.ts'),M=e.lib('cyclical/mass-draw.ts');
const c=R.makeCycle(0,456,{detail:'low'});const w=588,h=330,s=588;const v={s,ox:0.5*s-w/2,oy:0.25*s-h/2};let sum=0,n=0,most=0,hist=[];
for(let m=47.5;m<50.8;m+=.05){const st=R.stateAt(c,m/60);const now=M.nowOf(c,m/60,w,v);const {threads}=M.darksOf(c,now,w,h,st.holeX,st.holeY,{disc:(k,q)=>M.greatDark(q)*s},1);
const vis=threads.filter(t=>t.y>0&&t.y<h);let ov=0;for(const t of vis)ov=Math.max(ov,vis.filter(o=>o!==t&&Math.abs(o.y-t.y)<(o.half+t.half)*.8).length);sum+=vis.length;n++;most=Math.max(most,vis.length);hist.push(ov)}
console.log('threads in the picture, mean',(sum/n).toFixed(1),'most',most,'overlapping another at a time: mean',(hist.reduce((a,b)=>a+b)/n).toFixed(1),'max',Math.max(...hist));
