/*
 * THE LAST GULF: is its gas the same drawing as the clouds round about? Squares of 8 by 8 cells, sorted by how bright they are on the whole: what share of their cells is lit, how bright a lit one is, how many
 * different inks. First today's sky left of the middle (switch off; `--old`: with the old clouds, which are fuller), then everything with the gulf on.
 *   node Temp/last-gulf/texture.cjs [rolls: 17,33] [--old]
 */
const {begin,roll,K}=require('./road.cjs');
const L=c=>((c&255)+((c>>>8)&255)+((c>>>16)&255))/765;
const table=(name,px,w,h,ground,keep)=>{const b={};const g=L(ground);for(let y=0;y+8<=h;y+=8)for(let x=0;x+8<=w;x+=8){if(!keep(x,y))continue;let n=0,s=0,lv=new Set;for(let j=0;j<8;j++)for(let i=0;i<8;i++){const c=px[(y+j)*w+x+i];const l=c?L(c):0;if(l>g+0.045){n++;s+=l;lv.add(c)}}const m=(s+(64-n)*g)/64,k=Math.min(12,Math.floor(m/0.025));(b[k]??=[]).push([n/64,s/Math.max(1,n),lv.size])}
console.log(name);for(const k in b){const a=b[k],q=i=>(a.reduce((t,v)=>t+v[i],0)/a.length).toFixed(2);console.log(`  mean ${(k*0.025).toFixed(3)}  squares ${a.length}  lit ${q(0)}  ink ${q(1)}  inks ${q(2)}`)}};
const clouds=!process.argv.includes('--old'),rolls=(process.argv[2]??'17,33').split(',').map(Number);
const a=begin({on:false,middle:true,clouds}),b=begin({on:true,middle:true});
for(let r=1;r<=Math.max(...rolls);r++){roll(a);roll(b);if(!rolls.includes(r))continue;a.draw();
 table(`roll ${r} today, the cloud on the left`,a.px,a.w,a.h,a.env.ground,(x)=>x<170);
 b.draw();table(`roll ${r} with the gulf, everything`,b.px,b.w,b.h,b.env.ground,()=>true);}
