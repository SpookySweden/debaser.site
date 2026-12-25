#!/usr/bin/env bash
# Step 0 of the day of the bones: the beds' branch (it carries the bones) into the branch one stands on.
# A shallow copy doesn't know where the two parted, so git calls both sides' files "added twice". The true
# common ancestor is the world's ladder; told that, all code joins by itself.
#   bash Temp/bones-day/0-join.sh [branch] [ancestor]
set -euo pipefail
FROM=${1:-origin/claude/land-beds}; BASE=${2:-137e5eb46}
OURS=$(git rev-parse HEAD); T=$(mktemp -d)
git merge --no-commit --no-ff "$FROM" >/dev/null 2>&1 || true
left=0
for f in $(git diff --name-only --diff-filter=U); do
  case "$f" in
    docs/STATE.md|docs/lanes/world-ladder/*) git checkout --ours -- "$f" 2>/dev/null || git checkout "$OURS" -- "$f"; git add -f "$f"; echo "ours    $f"; continue;;
  esac
  git show "$BASE:$f" > "$T/b"; git show "$OURS:$f" > "$T/o"; git show "$FROM:$f" > "$T/t"
  if git merge-file -p "$T/o" "$T/b" "$T/t" > "$T/m"; then cp "$T/m" "$f"; git add -f "$f"; echo "joined  $f"; else echo "BY HAND $f"; left=1; fi
done
[ $left = 0 ] && echo "nothing left by hand; look at it, then commit"
exit $left
