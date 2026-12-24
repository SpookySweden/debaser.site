// THE VALLEY'S PAGE begins here. `?film=1`: nothing moves by itself; Temp/valley/page/shot.cjs asks for each picture.
const V = require('./page.cjs'), Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const startHelper = () => new Worker(URL.createObjectURL(new Blob([window.HELPER], { type: 'text/javascript' })));
(async () => {
  const say = (t) => { $('say').textContent = t; };
  const t0 = performance.now(), b = await (await fetch('kept.bin')).arrayBuffer(), L = V.unpack(b); say('');
  const P = await V.open(L, startHelper, { helpers: Q.has('helpers') ? Number(Q.get('helpers')) : undefined }); if (!P) { say('This browser gives the page no graphics card (WebGL2).'); return; }
  P.t0 = t0; window.valley = P; window.V = V; if (Q.has('film')) return;
  require('./walk.cjs')(P, V);
})();
