# before and after of one galaxy's life, and its sheets: all.sh <kind> <name> <minutes> <cycle> <"old now"> <px>
export NODE_PATH='C:\DRIVES\G\debaser.site\node_modules'
cd "$(dirname "$0")"
kind=$1; name=$2; mins=$3; n=$4; which=${5:-old now}; px=${6:-2}
for t in $which; do
  node life.cjs $t pics $mins $kind $px out $n
  FRAMES=3 ONLY=whole WHOLE=${WHOLE:-0.27} node life.cjs $t pics $mins $kind $px in $n
  ONLY=within node life.cjs $t pics $mins $kind $px in $n
done
cd pics; ms=${mins//,/ }; c=$(echo $ms | wc -w)
for v in outside whole within; do node ../sheet.cjs sheet-$name-$v.png $c 640 $(for t in before after; do for m in $ms; do echo $name-$v-minute-$m-$t.png; done; done); done
