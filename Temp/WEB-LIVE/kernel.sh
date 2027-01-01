# The kernel, built and timed: bash kernel.sh <near> <cells> second...
. "$(dirname "$0")/load.sh"
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; $C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c cloth.c -o /tmp/cloth.o && wasm-ld-$V --no-entry --export-memory --max-memory=4294967296 /tmp/cloth.o -o /tmp/cloth.wasm; ls -l /tmp/cloth.wasm
mkdir -p /tmp/s; for c in $2; do for n in $1; do python3 scene.py /tmp/s $n $c "${@:3}"; done; done
if [ "$TWO" ]; then python3 scene.py /tmp/s .75 $2 "${@:3}" > /dev/null 2>&1 || true; mkdir -p out; node --max-old-space-size=8000 time2.cjs /tmp/cloth.wasm out $(ls /tmp/s/*.scene | grep -v -- '-0.75.scene'); [ "$PAINT" ] && python3 painted.py out $2 $1 "${@:3}"; else for i in 1 2; do node --max-old-space-size=8000 time.cjs /tmp/cloth.wasm /tmp/s/*.scene; done; fi
