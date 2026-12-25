# The kernel of what is round a great hole, C to WebAssembly to text: bash Temp/heart/build-around.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/heart/around.c -o /tmp/around.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/around.o -o /tmp/around.wasm
node -e '
const b = require("fs").readFileSync("/tmp/around.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/around-kernel.ts", `/** What is round a great hole (\`around-quick.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/heart/around.c\` by \`Temp/heart/build-around.sh\`; never edited by hand. */\nexport const ROUND =\n${t};\n`);
console.log("KERNEL", b.length, "bytes"); console.log(t.split("\n").map((l) => "TEXT " + l).join("\n"));'
