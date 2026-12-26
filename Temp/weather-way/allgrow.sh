#!/bin/bash
# All land the lane's bench looks at, grown once: stills, the way, standing below; then the near things.
cd "$(dirname "$0")/../.."; node Temp/weather-way/grow.cjs 8900000,1800000,400000,200000,110000,40000 && node Temp/weather-way/grow.cjs 20000,15000,12000,8000,5000,4000,3300,3000,2500,1700,1500,500 && node -e "
const W=require('./Temp/round-ground/world.cjs'),{need}=require('./Temp/round-ground/need.cjs'),Y=require('./Temp/weather-way/way.cjs'),fs=require('fs'),path=require('path');(async()=>{const C=W.code(),q={...W.river(),back:6000};fs.writeFileSync(path.join(W.OUT,'way-squares-0.json'),JSON.stringify(await need(C,Y.eyes(C,q,40),{say:console.log})));W.rest()})()" && node Temp/round-ground/things.cjs
