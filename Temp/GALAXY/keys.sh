# The way in, its key pictures on one board
bash Temp/GALAXY/run.sh "node Temp/GALAXY/way.cjs stamps Temp/shots/way/stamps.cells" "node Temp/GALAXY/way.cjs frames Temp/shots/way/k --by 4 --only $1" | grep -E "exit|away|spark|rror"
a=(); for k in ${1//,/ }; do f=Temp/shots/way/k/w-$(printf %04d $k).png; a+=("$k|$f"); done; node Temp/GALAXY/stack.cjs Temp/shots/way.png 2 768 "${a[@]}"
