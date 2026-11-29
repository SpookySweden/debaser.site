/*
 * Firefox only (0.9.1; Luke, 2026-11-29: "Allow it (Recommended)"). Firefox has no `externally_connectable`, so debaser.site's page can't speak
 * to the extension directly as it does in Edge and Chrome. The Firefox copy's manifest puts this on debaser.site's pages, in the top frame only
 * (the Edge and Chrome copy never runs it). It passes on what the page posts to ITSELF, and nothing from anywhere else: a message from a frame
 * inside the page (a video in a post, the floating player) has another source and is dropped at the first line. Each answer goes back to the
 * page alone, at the page's own address. It reads nothing of the page, and passes on nothing the page didn't post.
 */
if (window === window.top) {
  const lines = new Map();
  const toPage = (said) => window.postMessage({ debaser: 'from-extension', ...said }, location.origin);
  // As data, never as the page's own objects: what goes on is a copy.
  const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
  addEventListener('message', (event) => {
    if (event.source !== window || event.origin !== location.origin) return;
    const said = event.data;
    if (typeof said !== 'object' || said === null || said.debaser !== 'to-extension' || !Number.isSafeInteger(said.n)) return;
    const n = said.n;
    if (said.kind === 'say') {
      chrome.runtime.sendMessage({ see: 'site', message: copy(said.message) }).then(
        (answer) => toPage({ kind: 'answer', n, answer: copy(answer) }),
        () => toPage({ kind: 'answer', n, answer: null }),
      );
    } else if (said.kind === 'connect' && !lines.has(n)) {
      const port = chrome.runtime.connect({ name: 'site:browser' });
      lines.set(n, port);
      port.onMessage.addListener((message) => toPage({ kind: 'line', n, message: copy(message) }));
      port.onDisconnect.addListener(() => {
        lines.delete(n);
        toPage({ kind: 'gone', n });
      });
    } else if (said.kind === 'post') lines.get(n)?.postMessage(copy(said.message));
    else if (said.kind === 'disconnect') {
      lines.get(n)?.disconnect();
      lines.delete(n);
    }
  });
}
