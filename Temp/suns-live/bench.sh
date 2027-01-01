# bash Temp/suns-live/bench.sh <young | middle | old> "<name>=<flags>" ... ; a name from another commit: "was@8940ea591="
set -e
cd "$(dirname "$0")/../.."
mkdir -p Temp/suns-live/out; W=$1; shift; N=""
bash Temp/every-speck/build.sh
for v in "$@"; do n=${v%%=*}; f=${v#*=}; src=Temp/every-speck/crowd.c; case $n in *@*) git show ${n#*@}:$src > Temp/suns-live/out/${n%%@*}.c; src=Temp/suns-live/out/${n%%@*}.c; n=${n%%@*};; esac
  clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -Wno-unused-variable -Wno-unused-function $f -c $src -o Temp/suns-live/out/$n.o; $(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=268435456 Temp/suns-live/out/$n.o -o Temp/suns-live/out/$n.wasm; N="$N $n"; done
node Temp/suns-live/bench.cjs $W $N
