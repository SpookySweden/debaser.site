# The crowd's time beside another tree's, by turns on one computer: bash Temp/suns-live/time.sh <young | middle | old> [pairs, 1] [the other tree's commit, main's]
set -e
cd "$(dirname "$0")/../.."
git worktree add -q --detach ../other ${3:-2093dbae283f34b1c4a227d26d11d9a489a44f19}
node Temp/every-speck/cost.cjs ../other $1 --pairs ${2:-1} --parts
