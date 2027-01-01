# ONE HOLE's kernels, C to WebAssembly to text: bash Temp/one-hole/kernel/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; T=$(mktemp -d)
one() { # name, constant, what it is, the .ts it goes to
  $C --target=wasm32 -O3 -msimd128 -mnontrapping-fptoint -ffp-contract=off -nostdlib -ffreestanding -mbulk-memory -c "Temp/one-hole/kernel/$1.c" -o "$T/$1.o"
  wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 "$T/$1.o" -o "$T/$1.wasm"
  node -e '
const [from, name, what, to, src] = process.argv.slice(1), fs = require("fs"), b = fs.readFileSync(from);
const t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
fs.writeFileSync(to, `/** ${what} as WebAssembly: our own few sums, no library. Made from \`Temp/one-hole/kernel/${src}.c\` by \`Temp/one-hole/kernel/build.sh\`; never edited by hand. */\nexport const ${name} =\n${t};\n`);
console.log(to, b.length, "bytes");' "$T/$1.wasm" "$2" "$3" "app/lib/backdrops/cyclical/$4" "$1"
}
one stars HOLE_STARS "The stars of a black hole's ring (\`one-hole.ts\`)" one-hole-kernel.ts
one bend HOLE_BEND "The bend round a black hole (\`one-hole.ts\`)" one-hole-bend-kernel.ts
# (The dust of THE DRAWING OUT is made by Temp/ending/build.sh now, from the dust.c there; the one here was its first.)
rm -r "$T"
