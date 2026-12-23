# six looks from within a star-birth cloud, from its own sun: bash Temp/NEBULAE/within.sh <out folder>
S=$1; B="node Temp/NEBULAE/bench.cjs"; L="lamps=0.15,0.05,-0.1,0.95,0.9"; F="from=0.13,0.05,-0.12"
$B $S/w1.png seed=3 age=0.35 $L $F at=0.6,-0.2,0.6 & $B $S/w2.png seed=3 age=0.65 $L $F at=-0.6,-0.2,0.5 & $B $S/w3.png seed=8 age=0.5 $L $F at=0.6,-0.2,0.6 & $B $S/w4.png seed=21 age=0.6 $L $F at=-0.2,-0.3,-0.8 & wait
$B $S/w5.png seed=30 age=0.5 $L $F at=0.6,-0.3,0.2 & $B $S/w6.png seed=41 age=0.7 $L $F at=0,-0.4,0.8 & $B $S/w7.png seed=3 age=0.5 & $B $S/w8.png seed=30 age=0.5 & wait
node Temp/NEBULAE/sheet.cjs $S/sheet.png 3 $S/w1.png $S/w2.png $S/w3.png $S/w4.png $S/w5.png $S/w6.png $S/w7.png $S/w8.png
