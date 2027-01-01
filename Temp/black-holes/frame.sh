# What check-cyclical's own frame costs with the older holes and with the new ones, by turns on one computer. sh Temp/black-holes/frame.sh
npm run -s checks -- --names check-cyclical.cjs > /dev/null 2>&1
F=Temp/cyclical-out/cyclical/one-hole.js
for k in 1 2 3; do for on in false true; do
  sed -i "s/ONE_HOLE = { on: [a-z]* }/ONE_HOLE = { on: $on }/" $F
  echo "COST frame, one hole $on ($(grep -c "ONE_HOLE = { on: $on }" $F)): $(node Temp/check-cyclical.cjs 2>/dev/null | grep -o 'processor mean.*')"
done; done
