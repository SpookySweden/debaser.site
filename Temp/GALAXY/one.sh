# The one galaxy on a worker, its private lenses along for the ride and never committed: bash Temp/GALAXY/one.sh <out> [arguments]
o=$1; shift; git add -f $(ls Temp/GALAXY/*.cjs) Temp/GALAXY/maps 2>/dev/null; L=${L:-U} bash Temp/GALAXY/run.sh "node Temp/GALAXY/one.cjs $o --lenses $*" | grep -E "exit|rror"; git rm -q --cached Temp/GALAXY/lenses.local.cjs
