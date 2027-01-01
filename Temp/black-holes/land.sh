# Joins the newest main, proves that (types, lint, tokens, build, two of the holes' checks), and pushes at once if main has not moved meanwhile; else again, three times at the most.
L2=/c/DRIVES/G/debaser-l2-push
for n in 1 2 3; do
  git fetch -q origin main && git merge -q --no-edit origin/main || { echo "STOP: no clean merge"; exit 1; }
  sha=$(git rev-parse HEAD)
  git show $sha:app/lib/backdrops/cyclical/one-hole.ts | grep -q "ONE_HOLE = { on: false }" || { echo "STOP: the switch is not off"; exit 1; }
  echo "round $n: $sha"
  node scripts/fleet.cjs BH4-LAND$n --minutes 20 --no-main --checks check-omega-one-hole.cjs,check-omega-holes-first.cjs --shards 2 -- "npm run typecheck" "npm run lint" "npm run tokens" "npm run build" > Temp/fleet/BH4-LAND$n.txt 2>&1 || { echo "RED, not pushed"; grep -E "^(FAIL|fleet)" Temp/fleet/BH4-LAND$n.txt | cut -c1-200; exit 1; }
  run=$(grep -o "runs/[0-9]*" Temp/fleet/BH4-LAND$n.txt | tail -1 | cut -d/ -f2)
  [ -z "$(git -C $L2 status --porcelain --untracked-files=no)" ] || { echo "STOP: the push copy has somebody's changes"; exit 1; }
  git -C $L2 cat-file -e $sha 2>/dev/null || git -C $L2 fetch -q "$(pwd)" $sha || { echo "STOP: the push copy can't see $sha"; exit 1; }
  git -C $L2 checkout -q --detach $sha || exit 1
  bash /i/DEBASER/sessions/tools/push-main.sh $sha "BLACK HOLES: small rings carried along while the map rolls, switch OFF" "fleet $run: types, lint, tokens, build, 2 checks; before that 62 checks, fleet 53155887994, 53159346565, 53166944266; check-record-alive red on main's own files too; 12 home checks not run"; code=$?
  [ $code = 0 ] && exit 0
  [ $code = 7 ] || [ $code = 9 ] || { echo "not pushed, code $code"; exit 1; }
done
echo "three times main was quicker"
