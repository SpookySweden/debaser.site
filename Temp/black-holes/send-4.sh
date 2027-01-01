(sh Temp/black-holes/go.sh BH2-FILM /i/DEBASER/tmp-black-holes/hand2/film-2 "sh Temp/black-holes/film.sh Temp/bh-out/black-holes-round-3.mp4 3933 38.7 --zoom 5.5" 2>&1 | grep "fleet:\|FAIL\|Error\|mp4") &
(node scripts/fleet.cjs BH2-CHECKS --no-main --minutes 25 --checks check-omega-holes-first.cjs,check-omega-one-hole.cjs,check-omega-one-hole-dark.cjs --shards 3 -- "npm run typecheck" "npm run lint" > Temp/fleet/BH2-CHECKS.txt 2>&1; grep -v "new branch" Temp/fleet/BH2-CHECKS.txt | cut -c1-300 | head -60) &
wait
