# Where drawBody's time goes, old and new: bash Temp/FAST/bodyprof.sh
for s in old new; do mkdir -p Temp/prof-$s; node --cpu-prof --cpu-prof-interval 100 --cpu-prof-dir=Temp/prof-$s Temp/FAST/bodybench.cjs Temp/shots/x --only $s --frames 300; echo "SHARES $s"; node Temp/FAST/shares.cjs Temp/prof-$s 24 drawBody; done
