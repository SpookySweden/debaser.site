# The kernel that goes over whole sheets, C to WebAssembly to text: bash Temp/nebula-near/build-sheets.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; O=$(mktemp -d)
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -mnontrapping-fptoint -c Temp/nebula-near/sheets.c -o $O/sheets.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 $O/sheets.o -o $O/sheets.wasm
node -e '
const b = require("fs").readFileSync(process.argv[1]), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/nebula/sheets-kernel.ts", `/** Whole sheets gone over (\`sheets.ts\`), as WebAssembly: our own few sums, no library. Made from \`Temp/nebula-near/sheets.c\` by \`Temp/nebula-near/build-sheets.sh\`; never edited by hand. */\nexport const SHEETS_WASM =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");' $O/sheets.wasm
rm -r $O
