# THE ONE SLOW RUN OF THE NEW CLOUDS, on Luke's laptop, with NEBULA LOOK's own tool (fb3a5fdd2, claude/nebula-slow-run-1224). In the same sitting as clouds-laptop.sh.
# Only when Luke says the laptop is back: on its charger, nothing beside it, no match on. NOTE whether his browser was open (this tool can't hold its threads).
#   bash clouds-laptop-2.sh            about 20 minutes: 12 plain runs, then the edge: 6 runs each with 1, 2 and 3 programs beside it
# READ: `yard` and `walk` are a small sum and a walk through memory that are no part of the page. A slow run in which they are slower too: the laptop
# (heat, power, another program). A slow run in which they stay as they were: the page, and its lines a second say where; the first ten seconds stand apart.
# If the new clouds alone get slower at burn=1, 2 or 3: GitHub's case (the helper takes the last free thread), and the helper has to give way.
S="$(cd "$(dirname "$0")" && pwd)"
[ -e /i/DEBASER/sessions/MATCH-ON ] && { echo MATCH-ON; exit 3; }
git fetch -q origin claude/nebula-slow-run-1224 2>/dev/null
T="node Temp/NEBULA-LOOK/slow-run.cjs"
if [ -n "$DRY" ]; then git cat-file -e fb3a5fdd2:Temp/NEBULA-LOOK/slow-run.cjs && echo "the tool is there"; exit 0; fi
bash "$S/lap.sh" slowplain fb3a5fdd2 1 NEBULA-BODY $T mix=today,new,new,today runs=12 stand=2.5 rest=2
for b in 1 2 3; do bash "$S/lap.sh" slowburn$b fb3a5fdd2 1 NEBULA-BODY $T mix=held0,today+held0 runs=6 stand=2.5 rest=2 burn=$b; done
echo "read: /tmp/q-slowplain-1.txt, /tmp/q-slowburn1-1.txt, -2-1, -3-1; send NEBULA LOOK the lines as they are"
