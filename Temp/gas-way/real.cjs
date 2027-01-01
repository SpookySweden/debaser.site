// REAL HELPER THREADS for the near clouds in a page that runs the packed code (`Temp/hearth/pack.cjs`): said once here for rolling.cjs, browser.cjs, helpers.cjs and measure.cjs.
'use strict';
/** What a thread is made of: the packed code (`as`: its name there), and the hand. */
const threadOf = (code, as) => `${code.replaceAll('window.', 'self.')};{const take=self.${as}('starfieldplus/gas/ring-hand.ts').ringHand((m)=>self.postMessage(m,m.room===null?[]:[m.room]));self.onmessage=(e)=>take(e.data);}`;
/** In the page: gives copy `as` its two threads, made from the text kept under `window.THREADS[as]`. (An older copy has none: then nothing.) */
const startIn = (as) => `{let R=null;try{R=window.${as}('starfieldplus/gas/rings.ts')}catch{}if(R!==null){const url=URL.createObjectURL(new Blob([window.THREADS.${as}],{type:'text/javascript'}));R.ringThread.start=()=>new Worker(url);}}`;
/** Puts copy `as` of the packed code and its threads into a playwright page. */
async function put(page, code, as) {
  await page.addScriptTag({ content: code });
  await page.evaluate(([as, text]) => { (window.THREADS ??= {})[as] = text; }, [as, threadOf(code, as)]);
  await page.evaluate(startIn(as));
}
module.exports = { threadOf, startIn, put };
