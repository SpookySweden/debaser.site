# One job on the GAMING PC (the laptop is out of use, Luke 2026-12-24), so many times: bash lap.sh <name> <commit> <runs> <group> <command...>   out: /tmp/p-<name>-<k>.txt
[ -e "$(dirname "$0")/skip-$1" ] && { echo "$1: left for later"; exit 0; }
name=$1; commit=$2; runs=$3; group=$4; shift 4
H="$(cygpath -m 'C:\Users\lukek\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_4199eda8-86da-45a4-a7de-3c7b0c1c4383')/heavy-step.cjs"
[ -z "$(git status --porcelain | head -1)" ] || { echo "the folder is not clean"; exit 1; }
git switch -q --detach $commit 2>&1 | grep -v warning | tail -2; [ "$(git rev-parse HEAD)" = "$(git rev-parse $commit)" ] || { echo "not on $commit"; exit 1; }
[ -n "$FROM" ] || rm -f /tmp/p-$name-[0-9].txt
for k in $(seq ${FROM:-1} $runs); do [ -e "$(dirname "$0")/stop-$name" ] && { echo "$name: stopped before run $k"; exit 0; }; for n in 1 2 3 4 5 6 7 8 9 10; do
  [ -e /i/DEBASER/sessions/MATCH-ON ] && ! grep -qi "gaming PC and the clouds may go on" /i/DEBASER/sessions/MATCH-ON && { echo MATCH-ON; exit 3; }
  node "$H" $group --alone --worker-only -- "$@" > /tmp/p-$name-$k.txt 2>&1
  grep -q "NOT RUN" /tmp/p-$name-$k.txt && { echo "$name REFUSED: $(grep -oE "NOT RUN.*" /tmp/p-$name-$k.txt | cut -c1-300)"; exit 2; }
  grep -q "ran on the GAMING PC" /tmp/p-$name-$k.txt && break; echo "run $k, try $n: not the gaming PC ($(grep -oE 'ran on the [A-Z ]+|refused.*' /tmp/p-$name-$k.txt | head -1))"; sleep 45; done
echo "== $name RUN $k: $(grep -oE 'sent [0-9a-f]{7}' /tmp/p-$name-$k.txt | head -1), $(grep -oE 'ran on the GAMING PC in [0-9]+s \(exit [0-9]+\)' /tmp/p-$name-$k.txt)"; done
