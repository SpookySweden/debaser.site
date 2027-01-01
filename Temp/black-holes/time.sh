# Old against new at GitHub: sh Temp/black-holes/time.sh <GROUP> [what cost.cjs takes more]: twelve live universes, a computer each; then the sum.
G=$1; shift
set -- "$*"
C=""
run() { node scripts/fleet.cjs $G --single --no-main --minutes 12 -- "$@" > Temp/fleet/$G.txt 2>&1; }
X=$1
run "node Temp/black-holes/cost.cjs 3901 30 $X" "node Temp/black-holes/cost.cjs 3908 36 $X" "node Temp/black-holes/cost.cjs 3915 33 $X" "node Temp/black-holes/cost.cjs 3921 38 $X" "node Temp/black-holes/cost.cjs 3927 31 $X" "node Temp/black-holes/cost.cjs 3933 35 $X" "node Temp/black-holes/cost.cjs 3939 29 $X" "node Temp/black-holes/cost.cjs 3944 41 $X" "node Temp/black-holes/cost.cjs 3950 34 $X" "node Temp/black-holes/cost.cjs 3956 37 $X" "node Temp/black-holes/cost.cjs 3963 32 $X" "node Temp/black-holes/cost.cjs 3970 39 $X"
grep "^fleet\|FAIL" Temp/fleet/$G.txt | cut -c1-200
node Temp/black-holes/cost.cjs --sum $(ls -dt Temp/fleet/$G-*/ | head -1)*.log
