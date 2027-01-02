// what bodies there are at a moment: numbers alone, no picture kept
const K=require(process.cwd()+'/Temp/whole-fall/kit.cjs');const [,,N,M,z,nth]=process.argv;
const hook=(f,t)=>f.replace(/\\/g,'/').endsWith('/whole-fall.ts')?t.replace("const u = (now - meal.at) / meal.fall + 1;","const u = (now - meal.at) / meal.fall + 1; (globalThis as any).B?.(hole, meal, u, share, size);"):t;
const p=K.open(true,+N,+M-0.1,null,hook),{rails}=p.state.cosmos,by=[...rails.holeMass.keys()].sort((a,b)=>rails.holeMass[b]-rails.holeMass[a]),k=by[+nth];const at=()=>({x:rails.holeX[k],y:rails.holeY[k],z:+z});
p.go(+M-0.05,at());const out=[];globalThis.B=(h,m,u,s,size)=>out.push([m.id,'u',u.toFixed(2),'share',s.toFixed(2),'size',size.toFixed(3),'D',(Math.hypot(m.dx,m.dy)/h.r).toFixed(1),'hole',h.x.toFixed(0),h.y.toFixed(0),h.r.toFixed(1),'shown',h.shown,'pair',h.pair?h.pair.pulls.toFixed(2):'-','seen',m.size.toFixed(1)].join(' '));
p.go(+M,at());console.log(out.join('\n'));
