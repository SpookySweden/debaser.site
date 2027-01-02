# Joins the newest main, proves it, everything side by side, and pushes at once if main has not moved; else again, three times at the most. sh Temp/editor-land.sh <GROUP> "<what>"
L2=/c/DRIVES/G/debaser-l2-push; G=$1; WHAT=$2
SAY() { for f in Temp/fleet/$1-*/*.log; do sed "s/^[0-9TZ:.-]* //" $f | grep -v "new branch" | grep -E "error TS|^ok   [A-Z ]+:|^ red  plant|WRONG|NOT CAUGHT|^check-omega-editor|AssertionError|^ +[0-9]+:[0-9]+ +error|^FAIL|^FLOWS|bodies live|FAILED" | cut -c1-330 | head -30; done; }
for n in 1 2 3; do
  git fetch -q origin main && git merge -q --no-edit origin/main || { echo "STOP: no clean merge"; exit 1; }
  sha=$(git rev-parse HEAD); echo "round $n: $sha"
  ( node scripts/fleet.cjs $G$n --no-main --minutes 15 --checks check-cyclical-edit.cjs,check-cyclical-scenes.cjs,check-cyclical-live-step.cjs,check-cyclical-moon-weight.cjs --shards 4 -- "npm run typecheck" "npm run lint" "npm run tokens" "npm run build" "node Temp/check-omega-editor.cjs" "node Temp/editor-lost.cjs 12.6 nova" "CYCLICAL_SPEED=off npm run -s checks -- --names check-cyclical-dive.cjs" > Temp/fleet/$G$n.txt 2>&1; echo $? > Temp/fleet/$G$n.exit ) &
  ( node scripts/fleet.cjs $G$n-DRIVE --os windows --single --no-main --minutes 18 --keep Temp/bh-out -- "node Temp/run-mock-drive.cjs scripts/drive-cyclical-edit.cjs --only undo --shots Temp/bh-out" "node Temp/run-mock-drive.cjs scripts/drive-cyclical-edit.cjs" > Temp/fleet/$G$n-DRIVE.txt 2>&1; echo $? > Temp/fleet/$G$n-DRIVE.exit ) &
  wait
  for g in $G$n $G$n-DRIVE; do grep -E "^(ok|FAIL|fleet: [0-9]+ of)" Temp/fleet/$g.txt | cut -c1-170; SAY $g; done
  [ "$(cat Temp/fleet/$G$n.exit)$(cat Temp/fleet/$G$n-DRIVE.exit)" = 00 ] || { echo "RED, not pushed"; exit 1; }
  r1=$(grep -o "runs/[0-9]*" Temp/fleet/$G$n.txt | tail -1 | cut -d/ -f2); r2=$(grep -o "runs/[0-9]*" Temp/fleet/$G$n-DRIVE.txt | tail -1 | cut -d/ -f2)
  [ -z "$(git -C $L2 status --porcelain --untracked-files=no)" ] || { echo "STOP: the push copy has somebody's changes"; exit 1; }
  git -C $L2 cat-file -e $sha 2>/dev/null || git -C $L2 fetch -q "$(pwd)" $sha || exit 1
  git -C $L2 checkout -q --detach $sha || exit 1
  bash /i/DEBASER/sessions/tools/push-main.sh $sha "$WHAT" "fleet $r1, $r2: types, lint, tokens, build, 6 checks, 2 browser drives"; code=$?
  [ $code = 0 ] && exit 0
  [ $code = 7 ] || [ $code = 9 ] || { echo "not pushed, code $code"; exit 1; }
done
echo "three times main was quicker"; exit 1
