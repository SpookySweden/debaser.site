# The fall by gravity, painted the same way, without the dealt galaxies: bash Temp/FAST/oldfall.sh
node Temp/WHOLE/fall.cjs Temp/shots/fast-fall-old --dots 1024 --M 512 --steps 32 --w 768 --share 4 --deep 5 --patch 4261 && rm -f Temp/shots/fast-fall-old/dealt.json && node Temp/WHOLE/stills.cjs Temp/shots/fast-fall-old woven Temp/shots/fast-fall-old 384 2 && rm -f Temp/shots/fast-fall-old/*.gz
