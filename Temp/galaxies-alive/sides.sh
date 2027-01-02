# The checks that were red, on this branch, on main and on December's tree, side by side.
# Each tree stands inside this one, so that it finds node_modules; a tree without a check's own files gets ours.
set -u
git worktree add -q --detach Temp/mainside origin/main
git worktree add -q --detach Temp/decside f95b9264f
for d in hearth posts2 near-ways true-worlds gas-way no-hitch; do [ -d Temp/mainside/Temp/$d ] || cp -r Temp/$d Temp/mainside/Temp/ 2>/dev/null; done
for f in arms-suns-claims.cjs check-omega-true-worlds.cjs; do [ -f Temp/mainside/Temp/$f ] || cp Temp/$f Temp/mainside/Temp/; done
for tree in . Temp/mainside Temp/decside; do
  name=$tree; [ $tree = . ] && name=ours
  suns=$tree/Temp/arms-suns-claims.cjs; [ -f $suns ] || suns=$tree/Temp/check-omega-arms-suns.cjs
  echo "=== $name arms-suns"; node $suns --only 1,2 2>&1 | grep -E "^(ok|FAIL|not ok)|Error|[0-9]+ FAILED|assert" | head -20
  echo "=== $name true-worlds"; node $tree/Temp/check-omega-true-worlds.cjs --only 1,2,7 2>&1 | grep -E "^(ok|FAIL|not ok)|Error|[0-9]+ FAILED|assert" | head -20
done
