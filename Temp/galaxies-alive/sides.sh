# The checks that were red, on this branch, on main and on December's tree, side by side.
# Each tree stands inside this one, so that it finds node_modules; a tree without a check's own files gets ours.
set -u
git worktree add -q --detach Temp/mainside origin/main
ln -s ../../node_modules Temp/mainside/node_modules
for d in hearth posts2 near-ways true-worlds gas-way no-hitch; do [ -d Temp/mainside/Temp/$d ] || cp -r Temp/$d Temp/mainside/Temp/ 2>/dev/null; done
for f in arms-suns-claims.cjs check-omega-true-worlds.cjs; do [ -f Temp/mainside/Temp/$f ] || cp Temp/$f Temp/mainside/Temp/; done
for tree in . Temp/mainside; do
  name=$tree; [ $tree = . ] && name=ours
  suns=$tree/Temp/arms-suns-claims.cjs; [ -f $suns ] || suns=$tree/Temp/check-omega-arms-suns.cjs
  echo "=== $name arms-suns"; node $suns --only 1,2 2>&1 | grep -v "^ *at " | tail -15
  echo "=== $name true-worlds"; node $tree/Temp/check-omega-true-worlds.cjs --only 1,2,7 2>&1 | grep -v "^ *at " | tail -15
done
