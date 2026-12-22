# a sheet of six quick looks at once: bash Temp/NEBULAE/try.sh <out folder>
S=$1; B=Temp/NEBULAE/bench.cjs
node $B $S/t1.png seed=3 age=${AGE:-0.5} & node $B $S/t2.png seed=8 age=${AGE:-0.5} & node $B $S/t3.png seed=21 age=${AGE:-0.5} from=0.1,0.25,-0.1 at=0.4,-0.1,0.7 &
node $B $S/t4.png kind=planetary lamps=0,0,0,1 waist=6 age=0.45 & node $B $S/t7.png kind=planetary seed=5 lamps=0,0,0,1 waist=0.4 age=0.4 & wait
node $B $S/t5.png kind=remnant age=0.22 from=0,0.1,-2.1 & node $B $S/t8.png kind=remnant seed=9 age=0.2 from=0,0.1,-2.1 & node $B $S/t9.png kind=reflection seed=12 lamps=0.1,0.1,-0.1,0.6 & node $B $S/t6.png kind=reflection lamps=0.1,0.1,-0.1,0.6 & wait
node Temp/NEBULAE/sheet.cjs $S/sheet.png 3 $S/t1.png $S/t2.png $S/t3.png $S/t4.png $S/t5.png $S/t6.png $S/t7.png $S/t8.png $S/t9.png
