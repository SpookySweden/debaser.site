/* Another law for the coarse web, without touching the page's file or lane C's: node -r ../WEAVE-RIBBON/law.cjs web.cjs ...   STICK=1 (how much what meets is slowed; the page: 4)  AGE=0.8 (share of the growth) */
'use strict';
const VIEW = require('../THE-VIEW/load.cjs'), was = VIEW.borrow, lib = VIEW.lib, one = (t, a, b) => { if (t.split(a).length !== 2) throw Error(`web-zoom.ts has changed: ${a}`); return t.replace(a, b); };
VIEW.borrow = (name, text) => was(name, name.endsWith('web-zoom.ts') && process.env.STICK ? one(text, 'stick: 4,', `stick: ${+process.env.STICK},`) : text);
VIEW.lib = (name) => { const m = lib(name); return name.endsWith('web-cloth.ts') && process.env.AGE ? { ...m, movesAt: (t) => m.movesAt(t) * +process.env.AGE } : m; };
