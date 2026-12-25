# The afterglow's kernel, C to WebAssembly to text: bash Temp/afterglow/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -nostdlib -ffreestanding -c Temp/afterglow/glow.c -o /tmp/glow.o
wasm-ld-$V --no-entry --export-memory --strip-all -z stack-size=4096 --max-memory=268435456 /tmp/glow.o -o /tmp/glow.wasm
node -e '
const b = require("fs").readFileSync("/tmp/glow.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/packed-kernel.ts", `/** The afterglow (\`packed.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/afterglow/glow.c\` by \`Temp/afterglow/build.sh\`; never edited by hand. */\nexport const GLOW =\n${t};\n`);
console.log("KERNEL", b.length, "bytes"); console.log(t.split("\n").map((l) => "TEXT " + l).join("\n"));'
