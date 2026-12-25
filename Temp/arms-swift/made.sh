# The clouds' kernel out of any source, as a .wasm: bash Temp/arms-swift/made.sh <clouds.c> <out.wasm>
set -e
T=$(mktemp -d); clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -Wno-unused-variable -c "$1" -o $T/a.o; $(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=536870912 $T/a.o -o "$2"; rm -r $T
