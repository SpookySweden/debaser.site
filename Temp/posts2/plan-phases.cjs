/* The plans of the phase sheets: node Temp/posts2/plan-phases.cjs <old|young> <folder> <name> r1,r2,r3,r4,r5   writes plan-phases-<age>.json (one still a phase, with words) and plan-moves-<age>.json (three rolls a phase) */
'use strict';
const fs = require('node:fs'), [, , age, dir, name, rolls] = process.argv, R = rolls.split(',').map(Number), f = (n) => `${dir}/${name}-in-${String(n).padStart(2, '0')}.png`;
const SAYS = {
  young: [['1  THE WHOLE', 'POST', ['Near: nothing, it is calm', 'Middle: its arms, rose births', 'Far: black all round', 'Job: where do I go in?']],
    ['2  THE COAST', 'WAY', ['Near: torn dark clouds', 'Middle: arms like headlands', 'Far: the heart and its jet', 'Job: it rises to meet me']],
    ['3  BETWEEN THE ARMS', 'WAY', ['Near: rose and blue clouds', 'Middle: dark lanes, clusters', 'Far: the band all round', 'Job: it closes round me']],
    ['4  A NEIGHBOURHOOD', 'POST', ['Near: bright suns, each its own', 'Middle: one rose cloud', 'Far: the band, now over me', 'Job: which sun?']],
    ['5  ON TO ONE SUN', 'WAY', ['Near: suns go by', 'Middle: the cloud, grown great', 'Far: the band, level again', 'Job: the rest stays behind']]],
  old: [['1  THE WHOLE', 'POST', ['Near: nothing, it is calm', 'Middle: arms of single suns', 'Far: black all round', 'Job: where do I go in?']],
    ['2  THE COAST', 'WAY', ['Near: first suns go by', 'Middle: thin dark lanes', 'Far: the heart and its jet', 'Job: it rises to meet me']],
    ['3  BETWEEN THE ARMS', 'WAY', ['Near: red giants, a black cloud', 'Middle: suns in clouds', 'Far: the heart, small', 'Job: it closes round me']],
    ['4  A NEIGHBOURHOOD', 'POST', ['Near: great suns, red and gold', 'Middle: one old cluster', 'Far: the heart, low and wide', 'Job: which sun?']],
    ['5  ON TO ONE SUN', 'WAY', ['Near: suns go by', 'Middle: suns between black clouds', 'Far: the heart, now hidden', 'Job: the rest stays behind']]] }[age];
const A = age === 'old' ? 'AN OLD GALAXY' : 'A YOUNG GALAXY';
fs.writeFileSync(`Temp/posts2/plan-phases-${age}.json`, JSON.stringify({ title: `INTO ${A}: FIVE PLACES`, under: 'One way in, by the wheel. Bench pictures, straight out of the engine.', dot: 1.4, columns: 1, side: 470, rows: SAYS.map(([n, kind, says], k) => ({ name: n, kind, says, files: [f(R[k])] })) }));
fs.writeFileSync(`Temp/posts2/plan-moves-${age}.json`, JSON.stringify({ title: `${A}: ONE SECOND IN EACH PLACE`, under: 'Three rolls of the wheel, left to right: about one second of a hand.', dot: 1.27, columns: 3, rows: SAYS.map(([n], k) => ({ name: n, kind: 'WAY', says: [], over: [n], files: [0, 1, 2].map((d) => f(R[k] + d)) })) }));
