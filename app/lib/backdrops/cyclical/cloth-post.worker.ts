import { ClothPost, type PostAsked, type PostSent } from './cloth-post';

/** THE APPROACH's post on a thread of its own (see `./cloth-post.ts`). What it unpacks goes straight to the drawing thread, by the port the page hands over. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<{ port: MessagePort }>) => void) | null };
scope.onmessage = (first) => {
  const port = first.data.port;
  let post: ClothPost | null = null;
  const send = (sent: PostSent) => port.postMessage(sent, [sent.tile?.numbers.buffer, sent.tile?.balls.buffer, sent.stars?.numbers.buffer].filter((b) => b !== undefined) as ArrayBuffer[]);
  port.onmessage = (e: MessageEvent<PostAsked>) => { if (e.data.kind === 'from') post = new ClothPost(e.data.base, send); else post?.want(e.data.names); };
};
