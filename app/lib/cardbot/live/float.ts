/**
 * [ FLOAT ] (SPEC-cardbot.md, 1c, push 3): the same LIVE lists in a small window that stays on top of other windows,
 * through the browser's Picture-in-Picture for pages (`documentPictureInPicture`, Chrome and Edge 116 and later). It opens
 * only from a press, once each time; the page then draws into it (a React portal). The site's stylesheets and the
 * page's theme (the attributes on <html> and <body>) are copied in, so the float looks like the window it came from.
 */

type FloatHost = { requestWindow(options: { width: number; height: number }): Promise<Window> };

export const FLOAT_SIZE = { width: 420, height: 640 };

function host(): FloatHost | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { documentPictureInPicture?: FloatHost }).documentPictureInPicture ?? null;
}

/** Whether this browser can float a page at all. */
export function canFloat(): boolean {
  return host() !== null;
}

/** The longest the float waits for its linked sheets before it is drawn into anyway. */
const LOOK_WAIT_MS = 3000;

/** Copies the page's look into the float; resolves once every linked sheet has loaded (or failed, or the wait ran out). */
function copyLook(into: Window): Promise<void> {
  const from = document;
  const to = into.document;
  const loading: Promise<void>[] = [];
  for (const sheet of [...from.styleSheets]) {
    // A sheet from a file is linked by its full address, so the fonts and pictures it names are found from that file
    // (the float's own page is blank: a copied rule's relative font address would point nowhere).
    if (sheet.href) {
      const link = to.createElement('link');
      link.rel = 'stylesheet';
      link.href = sheet.href;
      // Drawn into only once it has loaded: until then the float shows plain black on white (the drive caught it).
      loading.push(new Promise((done) => {
        link.addEventListener('load', () => done(), { once: true });
        link.addEventListener('error', () => done(), { once: true });
      }));
      to.head.appendChild(link);
      continue;
    }
    try {
      const style = to.createElement('style');
      style.textContent = [...sheet.cssRules].map((rule) => rule.cssText).join('\n');
      to.head.appendChild(style);
    } catch {
      // A sheet written into the page that it may not read: left out.
    }
  }
  for (const attr of [...from.documentElement.attributes]) to.documentElement.setAttribute(attr.name, attr.value);
  for (const attr of [...from.body.attributes]) to.body.setAttribute(attr.name, attr.value);
  to.title = 'CARDBOT';
  return Promise.race([
    Promise.all(loading).then(() => undefined),
    new Promise<void>((done) => setTimeout(done, LOOK_WAIT_MS)),
  ]);
}

/** Opens the float (call from a press). Null when the browser can't or refuses; `closed` runs when it goes away. */
export async function openFloat(closed: () => void): Promise<Window | null> {
  const h = host();
  if (!h) return null;
  try {
    const win = await h.requestWindow(FLOAT_SIZE);
    win.addEventListener('pagehide', closed, { once: true });
    await copyLook(win);
    // Shut by the person while its look was still loading: nothing to draw into.
    return win.closed ? null : win;
  } catch {
    return null;
  }
}
