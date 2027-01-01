# The crowd beside another commit's, cell by cell, each tree with the kernel its own crowd.c makes: bash Temp/suns-live/apart.sh <commit> <young | middle | old>
set -e
cd "$(dirname "$0")/../.."
git worktree add -q --detach ../other $1
bash Temp/every-speck/build.sh; bash ../other/Temp/every-speck/build.sh
node Temp/every-speck/apart.cjs ../other $2
