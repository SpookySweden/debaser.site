# several pictures, in three runs side by side: bash Temp/NEBULAE/some.sh <tree> <out> "scene opts" ...   (then one sheet, sheet.png, COLS wide)
T=$1; O=$2; shift 2; N=0; F=""; A=(); B=(); C=()
for a in "$@"; do N=$((N+1)); F="$F $O/s$N.png"; case $((N % 3)) in 1) A+=("$a name=s$N");; 2) B+=("$a name=s$N");; 0) C+=("$a name=s$N");; esac; done
P="node Temp/NEBULAE/pictures.cjs $T $O many"
$P "${A[@]}" & [ ${#B[@]} -gt 0 ] && $P "${B[@]}" & [ ${#C[@]} -gt 0 ] && $P "${C[@]}" & wait
node Temp/NEBULAE/sheet.cjs $O/sheet.png ${COLS:-2} $F
