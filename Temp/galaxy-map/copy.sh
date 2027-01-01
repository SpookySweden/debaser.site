#!/bin/bash
# THE GALAXY'S MAP on the real page: a throwaway copy of this commit whose sky stands at an hour with galaxies and flies into one by itself, served on 3977 with its data in the browser. bash Temp/galaxy-map/copy.sh <folder> [kind] [nth]
set -e; to=$1; kind=${2:-spiral}; nth=${3:-3}; root=$(git rev-parse --show-toplevel)
[ -d "$to" ] || { git worktree add -q --detach "$to" HEAD; cp -al "$root/node_modules" "$to/node_modules"; }
cd "$to"; git checkout -q --force "$(git -C "$root" rev-parse HEAD)"
python3 - "$kind" "$nth" <<'P'
import sys
kind, nth = sys.argv[1:]
p = 'app/lib/backdrops/cyclical/sim.ts'; s = open(p).read()
s = s.replace("export const CYCLICAL_CLOCK = { now: (): number => Date.now(),", "const BEGAN = Date.now();\nexport const CYCLICAL_CLOCK = { now: (): number => CYCLE_EPOCH + 414.3 * 3600000 + Date.now() - BEGAN,"); assert 'BEGAN' in s; open(p, 'w').write(s)
p = 'app/lib/backdrops/cyclical/dive.ts'; s = open(p).read()
s = s.replace("export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {\n", "const FLOWN = { n: 0 };\nexport function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {\n  if (state.rung === 'cosmos' && (FLOWN.n += 1) === 120) { const m = state.cosmos.cycle.matter; let left = %s; for (let i = Math.floor(m.n / 5); i < m.n; i += 1) { if (state.cosmos.rails.matterIn[i] === 1) continue; const q = dotPlace(state.cosmos, i, values); if ((q.stage === 'young' || q.stage === 'burning') && specOfDot(state.cosmos.cycle, m, i, galaxySeed(state.cosmos.u, state.cosmos.n, m, i)).kind === '%s' && (left -= 1) < 0) { centreOnDot(state.cosmos, i, ZOOM.most); dive(state, i, values, env); break; } } }\n" % (nth, kind), 1); assert 'FLOWN' in s
for name, where in (('specOfDot', './galaxies'), ('galaxySeed', './galaxies'), ('centreOnDot', './sim')):
    import re
    if not re.search(r'import \{[^}]*\b' + name + r'\b[^}]*\}', s): s = s.replace("import { MAP_ON,", "import { %s } from '%s';\nimport { MAP_ON," % (name, where), 1)
open(p, 'w').write(s)
P
echo ready
