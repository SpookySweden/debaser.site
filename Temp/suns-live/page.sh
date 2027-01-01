# The real page with ?suns=1, built on mock data and flown in Chromium: bash Temp/suns-live/page.sh <minute of the hour> ...      (GitHub, never SERVER)
set -e
cd "$(dirname "$0")/../.."
# (In this copy alone the suns say how many they are.)
cat >> app/lib/backdrops/cyclical/any-sun.ts <<'TS'
(globalThis as unknown as { __suns?: unknown }).__suns = () => { const s = crowdSeen(), d = LAST_FOR_THE_DRIVE; let lines = 0; if (s !== null) for (let n = 0; n < s.many; n += 1) if (s.dx[n] ** 2 + s.dy[n] ** 2 > 1) lines += 1; const fresh = d.at !== 0 && Date.now() - d.at < 400; return { on: ANY_SUN.on, many: fresh && s !== null ? s.many : 0, lines: fresh ? lines : 0, ly: d.ly }; };
TS
node -e "
const fs=require('fs'),f='app/lib/backdrops/cyclical/any-sun.ts';let t=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');const put=(a,b)=>{if(t.split(a).length!==2)throw new Error(a);t=t.replace(a,()=>b)};
put('/** How much of the crowd is there:','const LAST_FOR_THE_DRIVE = { at: 0, ly: null as number | null };\n/** How much of the crowd is there:');
put('export function crowdShare(state: StarState, camera: Camera, outside: number): number {\n','export function crowdShare(state: StarState, camera: Camera, outside: number): number {\n  LAST_FOR_THE_DRIVE.ly = state.systems.length === 0 ? null : nearestLy(state, camera);\n');
put('  k.lay(w, h);\n','  k.lay(w, h);\n  LAST_FOR_THE_DRIVE.at = Date.now();\n');fs.writeFileSync(f,t)"
# (...and which dots of the map are spirals.)
cat >> app/lib/backdrops/cyclical/dive.ts <<'TS'
(globalThis as unknown as { __spirals?: unknown }).__spirals = (state: OmegaState, many: number) => { const { cosmos } = state, out: number[] = []; for (let dot = 5; dot < cosmos.cycle.matter.n && out.length < many; dot += 37) if (specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot)).kind === 'spiral') out.push(dot); return out; };
TS
bash Temp/every-speck/build.sh
git -c user.name=drive -c user.email=drive@localhost commit -qam "a copy for the drive"
node Temp/gas-way/built.cjs ../page HEAD | tail -3
code=0; for m in "$@"; do node -r ./Temp/worlds-let-go/chrome.cjs Temp/suns-live/page.cjs ../page Temp/suns-live/out/page $m || code=1; done; exit $code
