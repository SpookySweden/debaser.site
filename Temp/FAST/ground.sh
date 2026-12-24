# Where the new ground's time goes on the way down, from its own branch: bash Temp/FAST/ground.sh
git fetch -q origin claude/new-ground && git checkout -q FETCH_HEAD -- app/lib/backdrops Temp/new-ground Temp/terrain-readable Temp/terrain-bake2 && git log --oneline -1 FETCH_HEAD
node Temp/new-ground/laptop.cjs --ways net --views 5,0 --rounds 1 --parts
mkdir -p Temp/prof && node --cpu-prof --cpu-prof-interval 200 --cpu-prof-dir=Temp/prof Temp/new-ground/laptop.cjs --ways net --views 5 --rounds 3; ls -la Temp/prof; node Temp/FAST/shares.cjs Temp/prof
