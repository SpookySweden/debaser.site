import { ringsHand, type RingsAsked, type RingsMade } from './mass-rings-hand';

/** The ending's second helper thread (see `./mass-rings-hand.ts`): a picture's rings at a time, as they are asked. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<RingsAsked>) => void) | null; postMessage(msg: RingsMade, transfer: Transferable[]): void };
const hand = ringsHand();
scope.onmessage = (e) => {
  const made = hand(e.data);
<<<<<<< HEAD
  scope.postMessage(made, [made.x.buffer, made.y.buffer, made.z.buffer, made.light.buffer, made.ink.buffer, made.code.buffer, made.heat.buffer, made.share.buffer, ...(made.band === null ? [] : Object.values(made.band).filter((list) => typeof list !== 'number').map((list) => list.buffer))] as ArrayBuffer[]);
=======
  scope.postMessage(made, [made.x.buffer, made.y.buffer, made.z.buffer, made.light.buffer, made.ink.buffer, made.code.buffer, made.heat.buffer, made.share.buffer] as ArrayBuffer[]);
>>>>>>> origin/main
};
