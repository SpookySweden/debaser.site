#!/usr/bin/env bash
# The page of this very commit, built at GitHub for the laptop and the gaming PC to ride (laptop-valley.cjs), and ridden once here on an imitated card, small, over the land packed beside it: bash Temp/living/made-valley.sh <name> <day> <above> <bank>
cd "$(dirname "$0")/../.." || exit 2
export ROUND_WORLD=temperate:32; node Temp/living/close-woods.cjs && node Temp/living/pack-valley.cjs 5/5/181/53 "$2" "$3" "$4" || exit 1
git checkout -q app/lib/backdrops/starfieldplus/terrain/metre/lists.ts; node -e "require('./Temp/living/see-valley.cjs').list()" || exit 1
node -e "const r=require('child_process').spawnSync('npm',['run','build'],{stdio:'inherit',shell:true,env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_ANON_KEY:'',NEXT_PUBLIC_AUTH_BACKEND:'mock'}});process.exit(r.status)" || { echo "NOT MADE: no build"; exit 1; }
OMEGA_LAND_DIR="$PWD/Temp/living/out" NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= NEXT_PUBLIC_AUTH_BACKEND=mock npx --no-install next start -p 3394 > site.log 2>&1 & site=$!; for i in $(seq 60); do curl -sf -o /dev/null http://localhost:3394/forum && break; sleep 1; done
curl -s -o /dev/null -w "CHAIN the shelf's own file %{http_code} %{size_download}\n" "http://localhost:3394/api/omega/land/valley-1/small.bin"; curl -s -o /dev/null -w "CHAIN another name %{http_code}\n" "http://localhost:3394/api/omega/land/valley-1/names.json"
mkdir -p Temp/shots; timeout 700 node Temp/living/drive-valley.cjs --base http://localhost:3394 --key valley=soft --window 1200x646 --shots Temp/shots | sed 's/^RIDE/CHAIN RIDE/'; kill $site
{ echo "$1 $(git rev-parse --short HEAD)"; cat Temp/living/out/valley-1/names.json; } > Temp/shots/"$1".txt; cp app/lib/backdrops/fly-the-land-names-valley.ts Temp/shots/; cp -r Temp/living/out/valley-1 Temp/shots/valley-1
tar -czhf Temp/shots/"$1".tgz --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts && ls -l Temp/shots/"$1".tgz
