/**
 * CARDBOT's log reader on a thread of its own (SPEC-cardbot.md, push 2, check A1): the loop is `./reader.ts`; this file only
 * takes the picked folder from the page and hands back what the reader finds. Permission presses stay on the page.
 */
import { startReader, type Reader, type ToReader } from './reader';

let reader: Reader | null = null;

self.onmessage = (event: MessageEvent<ToReader>) => {
  reader?.stop();
  reader = null;
  if (event.data.type === 'follow') reader = startReader(event.data.folder, event.data.picked, (message) => self.postMessage(message));
};
