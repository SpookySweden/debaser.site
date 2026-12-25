# The kernel of a great hole's disc, C to WebAssembly to text: bash Temp/heart/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -ffp-contract=off -mnontrapping-fptoint -nostdlib -ffreestanding -fno-builtin -Wall -c Temp/heart/disc.c -o /tmp/disc.o
wasm-ld-$V --no-entry --export-memory --strip-all -z stack-size=16384 --max-memory=268435456 /tmp/disc.o -o /tmp/disc.wasm
node -e '
const b = require("fs").readFileSync("/tmp/disc.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/disc-kernel.ts", `/** The blocks of a great hole\x27s disc (\`disc.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/heart/disc.c\` by \`Temp/heart/build.sh\`; never edited by hand. */\nexport const DISC =\n${t};\n`);
console.log("KERNEL", b.length, "bytes"); console.log(t.split("\n").map((l) => "TEXT " + l).join("\n"));'
