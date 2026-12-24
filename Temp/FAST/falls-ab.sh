# The fall's kernel before and after its transform was mended, in turns on one computer: bash Temp/FAST/falls-ab.sh
o="--dots 1024 --steps 32 --w 768 --share 4 --deep 5 --patch 4261"; cp Temp/FAST/fall.wasm /tmp/new.wasm; git show b37452f~1:Temp/FAST/fall.wasm > /tmp/was.wasm; cmp -s /tmp/new.wasm /tmp/was.wasm && echo "SAME FILE"
for M in 512 256; do for r in 1 2; do for k in was new; do cp /tmp/$k.wasm Temp/FAST/fall.wasm; echo "$k $M $(node Temp/FAST/fallfast.cjs Temp/shots/ab-$k-$M $o --M $M | grep GATHERED)"; done; done; done; lscpu | grep "Model name"
