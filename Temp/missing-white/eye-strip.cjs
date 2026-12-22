// The labelled strip for Luke: an EYE world beside a temperate one, five views each. node Temp/eye-strip.cjs <row 0|1|orbits>
const fs=require('fs');const D=require('./eye-draw.cjs');const {T}=D;const F=D.load(require('path').join(D.ROOT,'app/lib/backdrops/cyclical/map-words.ts')).FACE;
const W=304,H=200,S=2,LAB=30;const pts=T.fibonacci(12000);
const word=(px,w,text,x,y,k,c)=>{for(const ch of text){const g=F[ch];if(g)g.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!==' '&&v!=='.'&&v!=='0')for(let a=0;a<k;a++)for(let b=0;b<k;b++)px[(y+j*k+b)*w+x+i*k+a]=c}));x+=4*k}};
function spot(s,ok,score){let best=null,bs=-1;for(let n=0;n<12000;n+=2){const p=[pts[n*3],pts[n*3+1],pts[n*3+2]];if(!ok(-p[0])||Math.abs(p[1])>.7)continue;const h=T.sample(s.world,...p,.004,true),sl=T.slopeOfOut();const q=score(T.BIOME_NAMES[T.biomeAt(s.world,...p,h,sl,.5)],h,sl,p);if(q>bs){bs=q;best=p}}return best}
const panel=(img,text)=>{const w=W*S,h=H*S+LAB;const out=new Uint32Array(w*h).fill(0xff101010);for(let y=0;y<H*S;y++)for(let x=0;x<w;x++)out[(y+LAB)*w+x]=img[(y>>1)*W+(x>>1)];word(out,w,text,8,8,3,0xffffffff);return{out,w,h}};
const row=process.argv[2];let ps=[];
const GREEN=/FOREST|JUNGLE|GRASS|BOREAL|SAVANNA/;
// Heading toward or away from the sun along the ground.
const headed=(p,s)=>[s*-1,0.15,0.25*(p[2]>0?-1:1)];
if(row==='orbits'){for(const[k,p]of[[43,0],[59,0],[115,0],[153,0],[224,0],[263,0]]){const s=D.subject(k,p);ps.push(panel(D.draw(s,{from:[-0.62,.28,.74],r:92},W,H),`EYE WORLD ${s.body.id.toUpperCase()} FROM ORBIT`))}}
else{const HU=D.load(require('path').join(D.SF,'terrain/hue.ts'));const eye=row!=='1';let tk=null;if(!eye)for(const e of D.bodies)for(const b of e.bodies){if(tk||b.moon!==-1||b.air<=0||b.kind!=='rocky'||b.locked)continue;const q=D.P.worldBasics(b,e.suns[0]);if(q.kind==='temperate'&&q.water<.58&&HU.hueOf(D.P.hueWorldOf(b,e.suns[0])).look==='not')tk=[b.system,b.planet]}const s=eye?D.subject(+(process.argv[3]||153),0):D.subject(...tk);console.log(s.body.id,s.world.kind);const N=eye?'EYE WORLD':'TEMPERATE WORLD';
ps.push(panel(D.draw(s,{from:[-0.62,.28,.74],r:92},W,H),N+' FROM ORBIT'));
const ring=spot(s,m=>m>.24&&m<.42,(b,h,sl)=>GREEN.test(b)&&h<.3?1+Math.min(sl,.4)*2:0);
const hot=spot(s,m=>m>.72&&m<.9,(b,h,sl)=>eye?(b==='BASALT'||b==='DUNES'||b==='ROCK')?1+Math.min(sl,.5)*2:0:h>0?1+Math.min(sl,.5):0);
const ice=spot(s,m=>m<-.12&&m>-.4,(b,h,sl)=>eye?/ICE|SNOW/.test(b)&&h>.05&&b!=='SEA_ICE'?1+Math.min(sl,.6)*2:0:h>0?1+Math.min(sl,.5):0);
const edge=spot(s,m=>m>.6&&m<.7,(b,h)=>h>0?1-h:0);
ps.push(panel(D.draw(s,{at:edge,heading:headed(edge,-1),away:1.16},W,H),N+' FROM MID AIR'));
ps.push(panel(D.draw(s,{at:ring,heading:headed(ring,1),away:1.006},W,H),eye?'THE TWILIGHT RING FROM THE GROUND':'SAME LOW SUN FROM THE GROUND'));
ps.push(panel(D.draw(s,{at:hot,heading:headed(hot,1),away:1.006},W,H),eye?'THE HOT MIDDLE FROM THE GROUND':'SAME HIGH SUN FROM THE GROUND'));
const rim=spot(s,m=>m>.0&&m<.07,(b,h,sl)=>eye?/ICE|SNOW/.test(b)?1+Math.min(sl,.6)*2:0:h>0?1+Math.min(sl,.5):0);ps.push(panel(D.draw(s,{at:rim,heading:headed(rim,1),away:1.006},W,H),eye?'THE EDGE OF THE ICE IN THE LAST LIGHT':'SAME LAST LIGHT FROM THE GROUND'));
ps.push(panel(D.draw(s,{at:ice,heading:headed(ice,1),away:1.006},W,H),eye?'THE ICE BACK BY STARLIGHT':'SAME NIGHT FROM THE GROUND'));}
const across=row==='orbits'?3:1;const g=10,w=ps[0].w,h=ps[0].h,rows=Math.ceil(ps.length/across);const TW=across*(w+g),TH=rows*(h+g);const out=new Uint32Array(TW*TH).fill(0xff101010);ps.forEach((p,n)=>{const x0=(n%across)*(w+g),y0=Math.floor(n/across)*(h+g);for(let y=0;y<h;y++)out.set(p.out.subarray(y*w,y*w+w),(y0+y)*TW+x0)});
const name='Temp/eye-out/strip-'+row+(process.argv[3]||'')+'.png';fs.writeFileSync(name,D.png(TW,TH,out));console.log(name,TW,TH);
