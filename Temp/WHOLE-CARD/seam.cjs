/* Is there less light along the seam of the closed box, or do threads with other numbers only scatter? Twelve universes with the seam in view against twelve without. node Temp/WHOLE-CARD/seam.cjs (at GitHub: some minutes) */
const K=require(process.cwd()+'/Temp/TRUE-WEB/kit.cjs'),fs=require('fs'),src=fs.readFileSync('Temp/check-omega-whole.cjs','utf8');
const P=K.site('whole-points'),M=K.site('whole-matter'),G=K.site('whole-grains'),R=K.site('whole-road');
const side=32,count=side**3,[w,h]=[300,162],TAU=2*Math.PI;
const line=src.split('\n').find(l=>l.includes('const table = (by) =>')).trim();
const table=new Function('P','side','count','TAU',line.replace(/^const table = /,'return ').replace(/;\s*$/,''))(P,side,count,TAU);
const half=(s,f)=>{let v=0;for(let y=0;y<h;y++)for(let x=0;x<w/2;x++)v+=s[(y*w+x+f)*4];return v;};
const A=M.matterOf(table(0)),B=M.matterOf(table(side/2));const t0=Date.now();
const still=(m,n,x)=>G.layGrains({...m,n},{grown:.15,eye:R.eyeOn({at:[x,.1,-.2],wide:.8,turn:.3,tip:.2},w,h),w,h,lit:1,left:.6,ground:[0,0,0],noDots:true}).sums;
const rows=[[],[],[],[]];for(let n=1;n<=12;n++){const s=still(A,n,1),m=still(B,n,0);rows[0].push(half(s,0));rows[1].push(half(s,w/2));rows[2].push(half(m,0));rows[3].push(half(m,w/2));}
const mean=l=>l.reduce((a,b)=>a+b)/l.length,sd=l=>{const q=mean(l);return Math.sqrt(mean(l.map(v=>(v-q)**2)));};
for(const [name,a,b] of [['left',0,2],['right',1,3]])console.log(name,'seam/no seam, mean of 12:',(mean(rows[a])/mean(rows[b])).toFixed(4),'| one alone scatters by',(sd(rows[a])/mean(rows[a])*100).toFixed(1),'and',(sd(rows[b])/mean(rows[b])*100).toFixed(1),'in 100 | so the mean is sure to',(Math.hypot(sd(rows[a])/mean(rows[a]),sd(rows[b])/mean(rows[b]))/Math.sqrt(12)*100).toFixed(1));
console.log(Date.now()-t0,'ms');
