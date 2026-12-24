# Luke's kinds one by one, each as it was beside as it is: S=<scratch, with old/ a tree of before> NODE_PATH=... bash Temp/NEBULA-LOOK/kinds.sh <out folder> [only these numbers]
D=$1; shift; B="node Temp/NEBULA-LOOK/still.cjs"; Q="size=${SIZE:-600x322} big=3 hands=3"
two() { local n=$1; shift; [ -n "$ONLY" ] && ! [[ " $ONLY " == *" ${n%%-*} "* ]] && return; $B $S/out/$n-was.png $Q tree=$S/old "$@" & $B $D/$n.png $Q "$@" & wait; node Temp/NEBULAE/sheet.cjs $D/$n-before-and-now.png 2 $S/out/$n-was.png $D/$n.png; }
ONLY="$*"
two 1-great-cloud seed=21 age=0.45 from=0.8,0.2,-1.2 "lamps=0.1,0.2,0,0.95,1;-0.35,-0.1,0.2,0.85,0.7;0.3,-0.2,-0.1,0.8,0.5"
two 2-cliff seed=5 age=0.35 "lamps=0.2,0.6,0.2,0.95,1.2;-0.3,0.5,0.4,0.9,0.8" from=0.1,0.5,-0.9 at=0,0,0.2
two 3-dark-edge seed=17 age=0.12 "lamps=0.1,0.85,0.35,0.95,2" from=0,0.3,-1.15 at=0,0.35,0
two 4-bubble seed=8 age=0.8 "lamps=0.05,0.05,0,0.95,1;-0.1,-0.05,0.05,0.9,0.8" from=0,0.1,-1.45
two 5-ring kind=planetary seed=5 lamps=0,0,0,1,0.7 waist=1 age=0.55 from=0.25,1.2,-0.25
two 6-two-lobes kind=planetary seed=7 lamps=0,0,0,1,0.7 waist=9 age=0.4 from=1.15,0.2,-1.05
two 7-torn-shell kind=remnant lamps=none age=0.2 from=0,0.1,-1.5 at=0.45,0.3,0
