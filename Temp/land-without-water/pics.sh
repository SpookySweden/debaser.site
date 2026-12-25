# Several calls of three.cjs, two at a time: each argument one call's arguments. sh Temp/land-without-water/pics.sh "0 1800,4" "1 40 basin 0.1 6-11"
cd "$(dirname "$0")/../.."; for a in "$@"; do echo "$a"; done | xargs -P 2 -I{} sh -c 'timeout 170 node Temp/land-without-water/three.cjs {} 2>&1 | grep -v "Failed to load\|^\[\|^\]" | cut -c1-260'
