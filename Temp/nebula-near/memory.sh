#!/bin/bash
# What the page holds in memory, in a real browser: bash Temp/nebula-near/memory.sh new | main   (a throwaway copy of this tree, or of main as it was joined last; about fifteen minutes, GitHub's Linux computer)
set -e
H=$(git rev-parse --show-toplevel); T=$(mktemp -d -p $(dirname $H)); [ "$1" = main ] && AT=$(git merge-base HEAD origin/main) || AT=HEAD
git archive $AT | tar -x -C $T; cp $H/Temp/nebula-near/browser.cjs $T/Temp/nebula-near-browser.cjs; cp -al $H/node_modules $T/node_modules; touch $T/THROWAWAY; cd $T
[ "$1" = main ] && N= || N=--new
node Temp/nebula-near-browser.cjs --ride nebula-birth --memory --minutes 25 $N 2>&1 | grep -vE '^ *$' | cut -c1-600
