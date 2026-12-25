import { LandHand, type LandAsked, type LandMade } from './land-helper';

/** A helper of the land's (see `./land-helper.ts`): one piece at a time, and between two it hears what is wanted now. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<LandAsked>) => void) | null; postMessage(m: LandMade, give: Transferable[]): void };
const hand = new LandHand((m, give) => scope.postMessage(m, give)), gate = new MessageChannel();
let going = false;
gate.port1.onmessage = () => { going = hand.goOn(); if (going) gate.port2.postMessage(0); };
scope.onmessage = (e) => { hand.take(e.data); if (!going) { going = true; gate.port2.postMessage(0); } };
