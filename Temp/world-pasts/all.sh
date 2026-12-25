#!/bin/sh
# Every still and film of docs/lanes/world-pasts made anew, side by side. sh Temp/world-pasts/all.sh <scratch folder>
F=$1; D=docs/lanes/world-pasts; N="node Temp/world-pasts"; mkdir -p $F $D/films
$N/still.cjs $F s308p4 3 > /dev/null & $N/face.cjs $F/m1.png s177p3:mountain s259p2:mountain s309p0:basin > /dev/null & $N/face.cjs $F/m2.png s202p2:crack s248p1:crack s28p1:rays > /dev/null & $N/face.cjs $F/m3.png s280p1:crack:3 s314p1:crack:3 s284p0:crack:3 > /dev/null & wait
$N/worn.cjs $F/w1.png s309p0 rays 0,0.1,0.5 > /dev/null & $N/worn.cjs $F/w2.png s308p4 basin 0,0.1,0.5 > /dev/null & $N/pair.cjs $F/p1.png s267p0 s141p0 s225p0 > /dev/null & $N/pair.cjs $F/p2.png s44p5 s48p4 s53p3:mountain > /dev/null & wait
$N/join.cjs $D/stills/3-causes.png $F/m1.png $F/m2.png $F/m3.png; $N/join.cjs $D/stills/4-air-0-01-05.png $F/w1.png $F/w2.png; $N/join.cjs $D/stills/6-metal-and-water.png $F/p1-1.png $F/p1-2.png $F/p2-1.png $F/p2-2.png; cp $F/s308p4.png $D/stills/1-basin-flood-rays.png
$N/face.cjs $F/o1.png s5p3m0:basin s4p2m0:basin s51p4m1:basin > /dev/null & $N/face.cjs $F/o2.png s21p3m0:crack:2 s2p2m0:basin s1p1m0:basin > /dev/null & wait; $N/join.cjs $D/stills/7-moons.png $F/o1.png $F/o2.png
$N/film.cjs $D/films/fall-gorge.mp4 s248p1 crack 0 & $N/film.cjs $D/films/fall-basin.mp4 s308p4 basin 0 & $N/card.cjs $D/stills/2-on-the-card.png s309p0:basin:0 & wait
sh Temp/fifty-worlds/both.sh $F PASTS.on,PASTS.wet after; sh Temp/world-pasts/fp.sh $F/after $F/paper; cp $F/after/FIFTY-WORLDS.png $D/stills/fifty-4.png; cp $F/paper/FIFTY-WORLDS.png $D/stills/fifty-5.png
