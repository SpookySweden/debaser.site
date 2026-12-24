# Where the page's own thread spends the way down, on the ground lane's newest commit: bash Temp/FAST/groundprof.sh
git fetch -q origin claude/new-ground && git checkout -q FETCH_HEAD -- app/lib/backdrops Temp/new-ground Temp/terrain-readable Temp/terrain-bake2 && git log --oneline -1 FETCH_HEAD
mkdir -p Temp/prof && node --cpu-prof --cpu-prof-interval 200 --cpu-prof-dir=Temp/prof Temp/new-ground/laptop.cjs --ways net --views 5 --rounds 2 | grep down; node Temp/FAST/shares.cjs Temp/prof
