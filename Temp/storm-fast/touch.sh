#!/bin/sh
# This tree's changed files, put into the compiled copy (a second, not ten).
cd "$(dirname "$0")/../.."
node -e "const fs=require('fs');const d='app/lib/backdrops/starfieldplus/';const o='Temp/storm-inside/out/tree/backdrops/starfieldplus/';const n=fs.readdirSync(d).filter(f=>f.endsWith('.ts')&&fs.existsSync(o+f.replace(/ts$/,'js'))&&fs.statSync(d+f).mtimeMs>fs.statSync(o+f.replace(/ts$/,'js')).mtimeMs).map(f=>'starfieldplus/'+f.slice(0,-3));require('./Temp/storm-inside/bench.cjs').touch('Temp/storm-inside/out/tree/backdrops',...n);console.log('compiled',n.join(' '))"
