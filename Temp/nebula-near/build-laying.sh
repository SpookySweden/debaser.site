# The kernel that lays a kept picture's depths, C to WebAssembly to text: bash Temp/nebula-near/build-laying.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; O=$(mktemp -d)
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -mnontrapping-fptoint -c Temp/nebula-near/laying.c -o $O/laying.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 $O/laying.o -o $O/laying.wasm
node -e '
const b = require("fs").readFileSync(process.argv[1]), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/nebula/laying-kernel.ts", `/** A picture kept in depths, laid (\`laying.ts\`), as WebAssembly: our own few sums, no library. Made from \`Temp/nebula-near/laying.c\` by \`Temp/nebula-near/build-laying.sh\`; never edited by hand. */\nexport const LAYING =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");' $O/laying.wasm
rm -r $O
