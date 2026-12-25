/* What galaxies have left (gas, young suns) at some moments of the cycle: node Temp/arms/left.cjs */
'use strict';
const { side, dotOf, into, ROOT } = require('../hearth/kit.cjs');
const [age, f, nth] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4] ?? 0)];
globalThis.__left = null; const me = side(ROOT, { hearth: true, f, plants: [['starfieldplus/hearth-live.ts', '  const map = look?.lit ?? look?.map ?? null;', '  const map = look?.lit ?? look?.map ?? null; globalThis.__left = [ask.gas, ask.young, look?.mist?.glow];']] }); me.L('starfieldplus/posts.ts').POSTS.on = true;
const g = into(me, dotOf(me, 'spiral', nth, age === 'old' ? ['fading', 'ember', 'spent', 'burning'] : ['young', 'burning'])); for (let k = 0; k < 90; k += 1) { me.act('wheel-out'); me.step(); me.draw(); } console.log('LEFT', age, f, nth, globalThis.__left, g.age);
