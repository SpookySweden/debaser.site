# The block's kernel, C to WebAssembly to text: bash Temp/block-kernel/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -mnontrapping-fptoint -ffp-contract=off -nostdlib -ffreestanding -mbulk-memory -c Temp/block-kernel/block.c -o /tmp/block.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/block.o -o /tmp/block.wasm
node -e '
const b = require("fs").readFileSync("/tmp/block.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/cyclical/block-kernel.ts", `/** The block slid by the hand and turning (\`block-slid.ts\`, \`block-turned.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/block-kernel/block.c\` by \`Temp/block-kernel/build.sh\`; never edited by hand. */\nexport const BLOCK_KERNEL =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
mkdir -p Temp/shots && cp app/lib/backdrops/cyclical/block-kernel.ts Temp/shots/block-kernel.ts
