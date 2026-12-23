#!/bin/sh
# A run on one of Luke's other machines, never on SERVER: pc.sh <folder> <draw.cjs's words...>
f=$1; shift
H="C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383"
node "$H/heavy-step.cjs" GROUNDSTYLES --worker-only -- node Temp/ground-styles/draw.cjs "$@" --out "Temp/ground-styles/$f" > "Temp/ground-styles/$f.txt" 2>&1
echo "lane exit $?" >> "Temp/ground-styles/$f.txt"
