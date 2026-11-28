/*
 * BROWSER's bar on a real page (0.9.0): the extension's own page, in a frame across the top of a page BROWSER sent its tab to. It says nothing
 * to the page and the page can't read it; every press goes to the worker, which acts only for a tab BROWSER marked, and never on a sign-in,
 * bank or payment page. It never asks for a name or a password: the one box is the address.
 */
import { LENS_WORDS, LENSES, wear } from './act.js';

const at = (id) => document.getElementById(id);
const say = (message) => chrome.runtime.sendMessage(message).catch(() => null);

for (const [id, name] of LENSES) {
  const option = document.createElement('option');
  option.value = id;
  option.textContent = name;
  option.title = LENS_WORDS[id];
  at('lens').append(option);
}

/** What the worker says of this tab's trip, shown: nothing at all once it is over, or on a page the bar must not be on. */
function show(now) {
  const gone = now === null || now.gone === true || typeof now.href !== 'string';
  at('bar').hidden = gone || now.folded === true;
  at('unfold').hidden = gone || now.folded !== true;
  if (gone) return;
  if (document.activeElement !== at('address')) at('address').value = now.href;
  at('lens').value = now.lens;
  at('house').hidden = now.house !== true;
}
const look = async () => show(await say({ see: 'bar' }));

at('bar').addEventListener('submit', async (event) => {
  event.preventDefault();
  const said = await say({ see: 'bar-go', address: at('address').value });
  if (said?.why === 'address') at('address').select();
});
at('back').addEventListener('click', () => void say({ see: 'bar-back', then: null }));
at('inside').addEventListener('click', () => void say({ see: 'bar-back', then: 'inside' }));
at('house').addEventListener('click', () => void say({ see: 'bar-back', then: 'house' }));
at('lens').addEventListener('change', async () => show(await say({ see: 'bar-lens', lens: at('lens').value })));
at('fold').addEventListener('click', async () => show(await say({ see: 'bar-fold', folded: true })));
at('unfold').addEventListener('click', async () => show(await say({ see: 'bar-fold', folded: false })));
at('address').addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    at('address').blur();
    void look();
  }
});

// A page that changes its address inside itself (a video clicked) is told by the worker's notes: the bar reads them again.
chrome.storage.session.onChanged.addListener((changes) => {
  if (Object.keys(changes).some((key) => key.startsWith('real:'))) void look();
});
void wear();
void look();
