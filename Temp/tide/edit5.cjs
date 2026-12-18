const fs=require('fs');const p='app/lib/backdrops/cyclical/tide.ts';let t=fs.readFileSync(p,'utf8');
const rep=(a,b)=>{const n=t.split(a).length-1;if(n!==1)throw new Error('count '+n+' for '+a.slice(0,70));t=t.split(a).join(b);};
rep(`        const n2 = segSteps[Math.floor(k / plan.sub)] / plan.sub;
        const f0 = keyF[k];
        const df = keyF[k + 1] - f0;
        const dt = (length * df) / n2;`,`        // every time below is worked from the BASE stretch the piece lies in, in the same expressions for any \`sub\`, so a run with
        // twice the keys is the same sums to the last bit (a star thrown through a pass is sensitive to the last bit)
        const sg = Math.floor(k / plan.sub);
        const n2 = segSteps[sg] / plan.sub;
        const nAll = segSteps[sg];
        const lead = (k % plan.sub) * n2;
        const f0 = plan.base[sg];
        const df = plan.base[sg + 1] - f0;
        const dt = (length * df) / nAll;`);
rep(`visitor(f0 + (df * (step + 1)) / n2);`,`visitor(f0 + (df * (lead + step + 1)) / nAll);`);
rep(`      const dt0 = (length * (keyF[1] - keyF[0])) / (segSteps[0] / plan.sub);`,`      const dt0 = (length * (plan.base[1] - plan.base[0])) / segSteps[0];`);
rep(`the steps of each stretch between two BASE keys; a finer plan splits a stretch in \`sub\` pieces with the same size of step`,`the steps of each stretch between two BASE keys (a finer plan splits a stretch in \`sub\` pieces with the same steps); a multiple of 4 so a half is even`);
rep(`an even number (a run with twice the keys halves it). */`,`a multiple of 4 (a run with twice the keys halves it and keeps it even). */`);
fs.writeFileSync(p,t);
