// node Temp/swift-ground/make.cjs where : writes out/where.html, to be run by the small chip's tool or double clicked.
const fs = require('node:fs'), path = require('node:path'), { page } = require('./base.cjs');
const ONLY = [['near.ts', 'S.filter((v) => v.mesh > 0)', "S.filter((v) => v.mesh > 0 && (this as unknown as { only: string }).only !== 'pebble')"], ['near.ts', 'S.filter((v) => v.thin && (', "S.filter((v) => v.thin && (this as unknown as { only: string }).only !== 'stone' && ("]];
for (const n of process.argv.slice(2)) console.log(page(n, fs.readFileSync(path.join(__dirname, `${n}.js`), 'utf8').replace('/*WAYS*/', () => fs.readFileSync(path.join(__dirname, 'ways.js'), 'utf8')).replace('/*CALLUP*/', () => fs.readFileSync(path.join(__dirname, 'callup.js'), 'utf8')), ONLY));
