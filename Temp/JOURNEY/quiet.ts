/* eslint-disable */
// THE JOURNEY's ride, first in every helper thread of the ride's copy: asked (`__ping`), it answers once it has done all that came before, and all that it told itself to go on with (short timers, messages to itself).
const S = self as any, wait = setTimeout.bind(globalThis), post = S.postMessage.bind(S);
let calls = 0;
(globalThis as any).setTimeout = (run: any, ms = 0, ...a: any[]) => { if (ms <= 200) calls += 1; return wait(run, ms, ...a); };
if (typeof MessagePort !== 'undefined') { const on = MessagePort.prototype.postMessage; MessagePort.prototype.postMessage = function (this: MessagePort, ...a: any[]) { calls += 1; return (on as any).apply(this, a); } as any; }
let told = 0;
S.addEventListener('message', (e: any) => {
  if (e.data?.type === '__sweep') { e.stopImmediatePropagation(); (globalThis as any).gc?.(); return; }
  if (e.data?.type !== '__ping') return;
  e.stopImmediatePropagation();
  const { id } = e.data, pong = () => post({ type: '__pong', id, its: (globalThis as any).__its ?? 'helper' });
  if (calls === told) return pong();
  // (It goes on by itself: at rest once two looks, some ms apart, find that it has told itself nothing more.)
  let was = calls, same = 0;
  const look = () => { if (calls === was) same += 1; else { was = calls; same = 0; } if (same >= 2) { told = calls; pong(); } else wait(look, 10); };
  wait(look, 0);
});
export {};
