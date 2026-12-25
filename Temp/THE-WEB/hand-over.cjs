/* THE HAND-OVER: the page's own web alone and the first patch alone, from one eye, at three places and two sizes. node Temp/THE-WEB/hand-over.cjs <root of the checkout> <out.png> */
const [root,out]=process.argv.slice(2); process.argv.length=2; const K=require(root+'/Temp/WEB-DEPTH/kit.cjs'), L=(f)=>K.lib('cyclical/'+f), {view}={view:require(root+'/Temp/THE-VIEW/load.cjs')};
const n=456, H=L('web-hairs.ts'), N=L('web-near.ts'), C=L('web-cast.ts'), E=L('web-eye.ts'), P=L('web-paint.ts'), M=L('web-moment.ts'), pal=view.engine().palette;
const r=K.ripples(n), ctr=K.centre(n), G=K.grains(n,27), w=384,h=216; console.log('centre',ctr.middle.map(v=>v.toFixed(3)).join(), 'levels', G.length, G.map(g=>g.count).join());
const make=H.makeHairs(null), rows=[];
for (const place of [[0.25,0.1,0.0],[0.5053,0.0685,0.0530],[0.7123,0.2113,-0.1794]]) {
  const p=make({u:0,n,minute:27,place,depth:1,first:r.at.at(-1).slice(),amp:r.amp});
  for (const depth of [1.3,2]) { const size=N.sizeAt(depth), ahead=E.eyeOf({at:[0,0,0],turn:0.3,tip:0.2,size}).ahead, st={at:place.map((v,c)=>v-ahead[c]*size),turn:0.3,tip:0.2,size}, e=E.eyeOf(st,w,h), look=E.lookOf(st,null,ctr.middle), sc=M.scaleOf(r.amp), row=[];
    const shown=G.map((grains,level)=>({grains,level,falling:P.fallingOf(grains,ctr.middle,(n*2.39996)%6.28318),late:false}));
    let c=C.newCaster(); c.hold(shown); let px=new Uint32Array(w*h); c.paint(px,w,h,0,e,look,sc,pal,0xff050703,27); row.push(px);
    const near=N.newNear(); N.taken(near,p); near.patches.forEach(i=>{i.age=1;i.shine=1;}); c=C.newCaster(); c.strands(near.patches.map(i=>i.shown)); const l=N.layersOf(near,st,w,h,27); px=new Uint32Array(w*h).fill(0xff050703); c.paint(px,w,h,0,e,look,sc,pal,0xff050703,27,0,l.over,null); row.push(px); rows.push(row); }
}
const W=w*2+4, HH=rows.length*(h+4), all=new Uint32Array(W*HH).fill(0xffffffff); rows.forEach((r,j)=>r.forEach((p,i)=>{for(let y=0;y<h;y++) all.set(p.subarray(y*w,y*w+w),(j*(h+4)+y)*W+i*(w+4));})); view.png(out,all,W,HH,1);
