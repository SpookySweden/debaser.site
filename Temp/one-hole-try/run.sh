set -e; mkdir -p /tmp/try; cp Temp/one-hole-try/* /tmp/try/; git fetch -q origin claude/one-hole; git checkout -q -f 99dd63e00
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -mnontrapping-fptoint -ffp-contract=off -nostdlib -ffreestanding -c /tmp/try/four.c -o /tmp/four.o; wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/four.o -o /tmp/try/four.wasm; ls -l /tmp/try/four.wasm
node /tmp/try/try.cjs "$@"
