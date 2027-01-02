# COLOUR INSIDE A CLOUD, as truths: some clouds within, a row for each law (`nebula-near/patch.cjs`): bash Temp/nebulae-live/colours.sh <out folder> "<laws, ; between>" [clouds=0,1,3] [stops=0.65,0.45] [box=100,20,400,280]
set -e
out=$1; laws=$2; clouds=${3:-0,1,3}; stops=${4:-0.65,0.45}; box=${5:-100,20,400,280}
mkdir -p "$out" Temp/shots/near/haze
for g in ${clouds//,/ }; do node Temp/nebula-near/scenes-at.cjs $g $stops $g & done; wait
n=$(echo "$stops" | tr , '\n' | wc -l); at=""
for g in ${clouds//,/ }; do for k in $(seq 0 $((n - 1))); do at="$at${at:+;}$g:$k:$box"; done; done
node Temp/nebula-near/patch.cjs "$out/colours.png" "at=$at" "law=$laws" big=1 jobs=4
