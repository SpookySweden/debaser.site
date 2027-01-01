# The kernel of a gas world's far tops, C to WebAssembly to text: bash Temp/gas-way/build-tops.sh (any Linux with clang and its wasm-ld)
# (Made with clang and wasm-ld 18: byte for byte the same again, looked at on GitHub, 2026-12-25. 19, 20 and 21 give other bytes for the same sums: say so if you change over.)
set -e
clang --target=wasm32 -O3 -msimd128 -nostdlib -ffreestanding -Wall -c Temp/gas-way/tops.c -o /tmp/gas-tops.o
wasm-ld --no-entry --export-memory --strip-all -z stack-size=4096 --max-memory=268435456 /tmp/gas-tops.o -o /tmp/gas-tops.wasm
node -e '
const b = require("fs").readFileSync("/tmp/gas-tops.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/gas/tops-kernel.ts", `/** The far tops of a gas world (\`tops.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/gas-way/tops.c\` by \`Temp/gas-way/build-tops.sh\`; never edited by hand. */\nexport const TOPS =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
