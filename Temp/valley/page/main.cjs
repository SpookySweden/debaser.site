// THE VALLEY'S PAGE begins here. The valley is made in the browser from its number, once, and kept there; after that it is only read. `?film=1`: nothing moves by itself; Temp/valley/page/shot.cjs asks for each picture.
const V = require('./page.cjs'), Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), KN = require('../worlds.cjs'), place = KN.PLACES[Q.get('place')] ? Q.get('place') : 'wet', seed = Number(Q.get('number') ?? KN.PLACES[place].number);
const startHelper = () => new Worker(URL.createObjectURL(new Blob([window.HELPER], { type: 'text/javascript' }))), STORE = 'valley';
const box = () => new Promise((yes, no) => { const q = indexedDB.open(STORE, 1); q.onupgradeneeded = () => q.result.createObjectStore('made'); q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); });
const inBox = async (how, f) => { const db = await box(); try { return await new Promise((yes, no) => { const t = db.transaction('made', how), r = f(t.objectStore('made')); t.oncomplete = () => yes(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
const mapped = (o, f) => (ArrayBuffer.isView(o) ? f(o) : Array.isArray(o) ? o.map((v) => mapped(v, f)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mapped(v, f)])) : o);
const plain = (a) => { const b = new a.constructor(a.length); b.set(a); return b; }, sharedOf = (a) => { if (!self.crossOriginIsolated || a.byteLength < 1e5) return a; const b = new a.constructor(new SharedArrayBuffer(a.byteLength)); b.set(a); return b; };
async function valley(say) {
  if (Q.has('film') && !Q.has('make')) return V.unpack(await (await fetch(`kept.bin?place=${place}`)).arrayBuffer());
  const name = `${place} ${seed} ${window.STAMP}`; if (!Q.has('make')) try { const got = await inBox('readonly', (s) => s.get(name)); if (got) { say('This place is known here already.'); return mapped(got, sharedOf); } } catch { /* (This browser keeps nothing for us: it is made each time.) */ }
  const w = startHelper(), L = await new Promise((yes, no) => { w.onmessage = ({ data }) => { if (data.say) { say(`This place is being made: ${data.say.replace(/:.*/, '')}.`); return; } if (data.bad) no(new Error(data.bad)); else yes(data.got.L); }; w.postMessage({ id: 1, kind: 'make', seed, place }); }); w.terminate();
  if (!Q.has('film')) setTimeout(() => { inBox('readwrite', (s) => { const old = s.getAllKeys(); old.onsuccess = () => { for (const k of old.result) if (!String(k).endsWith(window.STAMP)) s.delete(k); }; return s.put(mapped(L, plain), name); }).catch(() => inBox('readwrite', (s) => { s.clear(); return s.put(mapped(L, plain), name); }).catch(() => {})); }, 15000); return L;
}
// The six places: a list at the side, and N for the next. Each is made from its number the first time, and kept.
const KEYS = Object.keys(KN.PLACES), go = (k) => { const q = new URLSearchParams(location.search); q.set('place', k); q.delete('make'); q.delete('number'); location.search = q.toString(); };
if (!Q.has('film')) { for (const k of KEYS) { const b = document.createElement('button'); b.textContent = KN.PLACES[k].name; if (k === place) b.setAttribute('aria-current', 'true'); b.onclick = () => { if (k !== place) go(k); }; $('worlds').append(b); } document.title = `One valley: ${KN.PLACES[place].name.toLowerCase()}`; addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey) go(KEYS[(KEYS.indexOf(place) + 1) % KEYS.length]); }); }
(async () => {
  const say = (t) => { $('say').textContent = t; }, t0 = performance.now();
  try {
    const L = await valley(say), t1 = performance.now(); say('The valley is made. One goes in.');
    const P = await V.open(L, startHelper, { count: Q.has('count'), helpers: Q.has('helpers') ? Number(Q.get('helpers')) : undefined }); if (!P) { say('This browser gives the page no graphics card (WebGL2 is off), so there is nothing it could draw with.'); return; }
    P.made = t1 - t0; P.begun = t0; window.valley = P; window.V = V; say(''); if (Q.has('film')) return; require('./walk.cjs')(P, V, Q);
  } catch (e) { say(`It stopped: ${e.message}`); throw e; }
})();
