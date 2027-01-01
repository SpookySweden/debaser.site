# What check-cyclical's own frame costs with the older holes and with the new ones, by turns on one computer. sh Temp/black-holes/frame.sh
npm run -s checks -- --names check-cyclical.cjs > /dev/null 2>&1
for on in false true; do sed "s/^    ONE_HOLE.on = true;/    ONE_HOLE.on = $on;/; s/inTime(mean < 6)/true/" Temp/check-cyclical.cjs > Temp/cyclical-frame-$on.cjs; done
for k in 1 2 3 4; do for on in false true; do echo "COST frame, one hole $on: $(node Temp/cyclical-frame-$on.cjs 2>&1 | grep -o 'processor mean.*')"; done; done
