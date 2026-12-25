# One cloud with three great suns from NEBULA LIGHT's own places, as some commit has it: bash Temp/NEBULA-LOOK/beside.sh <name> <commit or now> [set=...]. The tools are today's.
N=$1; C=$2; shift 2; [ "$C" = now ] || git checkout -q $C -- app/lib/backdrops
O=Temp/shots/beside; mkdir -p $O; Q="size=400x215 big=2 hands=2 most=700 seed=21 age=0.45"; L="lamps=0.1,0.2,0,0.95,1;-0.35,-0.1,0.2,0.85,0.7;0.3,-0.2,-0.1,0.8,0.5"; S="node Temp/NEBULA-LOOK/still.cjs"
$S $O/1-$N.png $Q "$L" from=0,0.25,-1.75 "$@" & $S $O/2-$N.png $Q "$L" from=-1.75,0.25,0 "$@"; wait
$S $O/3-$N.png $Q "$L" from=0,-1.75,-0.1 "$@" & $S $O/4-$N.png $Q "$L" from=0,0.1,0 at=-1,0,-0.3 "$@"; wait
