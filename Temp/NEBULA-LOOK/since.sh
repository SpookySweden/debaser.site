# One view as it was at one commit: bash Temp/NEBULA-LOOK/since.sh <commit or now> (the cliff and the ring; the tools are today's)
[ "$1" = now ] || git checkout -q $1 -- app/lib/backdrops
O=Temp/shots/since; mkdir -p $O; Q="size=400x215 big=2 hands=4"
node Temp/NEBULA-LOOK/still.cjs $O/cliff-$1.png $Q seed=5 age=0.35 "lamps=0.2,0.6,0.2,0.95,1.2;-0.3,0.5,0.4,0.9,0.8" from=0.1,0.5,-0.9 at=0,0,0.2
node Temp/NEBULA-LOOK/still.cjs $O/ring-$1.png $Q kind=planetary seed=5 lamps=0,0,0,1,0.7 waist=1 age=0.55 from=0.25,1.2,-0.25
