#!/bin/sh
# Both tables, the things and the sums of one run of the fall, side by side: sh Temp/land-record/tables.sh <name>
O=Temp/one-land/out/$1
node Temp/one-land/lay-over.cjs $O > $O/t1.txt & node Temp/one-land/minds.cjs $O > $O/t2.txt & node Temp/one-land/follow.cjs $O Temp/one-land/things.json > $O/follow.txt & node Temp/land-record/sums.cjs --was Temp/one-land/out/before/squares > $O/sums.txt & wait
node -e 'const fs=require("fs"),r=(n)=>fs.readFileSync(`Temp/one-land/out/${n}/t1.txt`,"utf8").trim().split("\n").map(JSON.parse),a=r("before"),b=r(process.argv[1]);b.forEach((v,k)=>console.log(`${(v.from/1000).toPrecision(3)} to ${(v.to/1000).toPrecision(3)} km: over 24 in ${a[k].over24} -> ${v.over24}; middle ${a[k].middle} -> ${v.middle}; mean ${v.mean}; water moved ${v.waterMoved}`))' $1
cat $O/t2.txt $O/sums.txt
