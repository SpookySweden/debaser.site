# Nine views of single clouds on one sheet, on the fleet (two at a time): bash Temp/NEBULA-LOOK/views.sh <name> [options for every still, as set=ink.full:4]
O=Temp/shots/views; mkdir -p $O; N=$1; shift; B="node Temp/NEBULA-LOOK/still.cjs"; Q="size=400x215 big=3 hands=2"
T="lamps=0.1,0.2,0,0.95,1;-0.35,-0.1,0.2,0.85,0.7;0.3,-0.2,-0.1,0.8,0.5"
$B $O/$N-1.png $Q seed=21 age=0.45 from=0.8,0.2,-1.2 "$T" "$@" &
$B $O/$N-2.png $Q seed=21 age=0.45 from=0.8,0.2,-1.2 "lamps=0.1,0.2,0,0.78,1;-0.35,-0.1,0.2,0.74,0.7;0.3,-0.2,-0.1,0.72,0.5" "$@"; wait
$B $O/$N-3.png $Q seed=5 age=0.35 "lamps=0.2,0.6,0.2,0.95,1.2;-0.3,0.5,0.4,0.9,0.8" from=0.1,0.5,-0.9 at=0,0,0.2 "$@" &
$B $O/$N-4.png $Q seed=17 age=0.12 "lamps=0.1,0.85,0.35,0.95,2" from=0,0.3,-1.15 at=0,0.35,0 "$@"; wait
$B $O/$N-5.png $Q seed=8 age=0.8 "lamps=0.05,0.05,0,0.95,1;-0.1,-0.05,0.05,0.9,0.8" from=0,0.1,-1.45 "$@" &
$B $O/$N-6.png $Q seed=8 age=0.36 dots=170 long=1.4 "$T" from=0.1,0.24,-0.06 at=0.5,0,0.5 "$@"; wait
$B $O/$N-7.png $Q seed=8 age=0.36 dots=170 long=1.4 "$T" from=0.1,0.24,-0.06 at=0.5,-0.4,-0.4 "$@" &
$B $O/$N-8.png $Q kind=planetary seed=7 lamps=0,0,0,1,0.7 waist=9 age=0.4 from=1.15,0.2,-1.05 "$@"; wait
$B $O/$N-9.png $Q kind=planetary seed=5 lamps=0,0,0,1,0.7 waist=1 age=0.55 from=0.25,1.2,-0.25 "$@" &
wait
node Temp/NEBULAE/sheet.cjs $O/$N.png 3 $O/$N-?.png
