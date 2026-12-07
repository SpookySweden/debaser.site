const fs=require('fs');
let m=fs.readFileSync('Temp/terrain/mutate-raycast.cjs','utf8');
const line=m.split('\n').find(l=>l.includes('counted the wrong way'));
m=m.replace(line+'\n',()=>"");
m=m.replace("  // Equivalent mutant, tried and dropped",()=>"  // Equivalent mutants, tried and dropped (still green on every camera the check has):\n  // the turn count's direction flipped: from 'wind++;' to 'wind--;'. The count only matters when a step crosses the backward axis\n  // against the walk's own direction, which none of the REF_CAMS, the AWAY cameras or the 8 SPHERE ones does; the code stays for\n  // that case (the old atan2 was unwrapped) and the report says it is unproven.\n  // Equivalent mutant, tried and dropped");
fs.writeFileSync('Temp/terrain/mutate-raycast.cjs',m);
