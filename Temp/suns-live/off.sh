# Off = main, cell for cell, where main is not one commit yet: bash Temp/suns-live/off.sh <main> [a branch that lands before]
set -e
cd "$(dirname "$0")/../.."
git worktree add -q --detach ../main $1
[ -z "$2" ] || git -C ../main -c user.name=x -c user.email=x@localhost merge -q --no-edit $2
bash Temp/every-speck/build.sh
node Temp/every-speck/same.cjs ../main
