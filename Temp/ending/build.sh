# The kernel of THE DRAWING OUT's dust, C to WebAssembly to text: bash Temp/ending/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -mnontrapping-fptoint -ffp-contract=off -nostdlib -ffreestanding -mbulk-memory -Wall -c Temp/ending/dust.c -o /tmp/end-dust.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/end-dust.o -o /tmp/end-dust.wasm
node -e '
const b = require("fs").readFileSync("/tmp/end-dust.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/cyclical/mass-dust-kernel.ts", `/** The dust of THE DRAWING OUT (\`mass-draw.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/ending/dust.c\` by \`Temp/ending/build.sh\`; never edited by hand. */\nexport const MASS_DUST =\n${t};\n`);
console.log("KERNEL", b.length, "bytes"); console.log(t.split("\n").map((l) => "TEXT " + l).join("\n"));'
