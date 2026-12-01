/*
 * The first-run page (0.9.7): opened once, on a first install only (worker.js, onInstalled "install"), never on an update. Every site is held
 * from install (Luke, 2026-12-01: "Every site from the start") and SIGN-IN COPY is on until switched off, so nothing asks; this page says what
 * that means in two lines and carries the SIGN-IN COPY switch, the same one as on the SITES page (storage `copy`). Nothing else.
 */
import { COPY_WORDS, KEY_WORDS } from './act.js';
import { everyHeld } from './sites.js';

const at = (id) => document.getElementById(id);
at('what').textContent = !(await everyHeld())
  ? 'YOUR BROWSER HAS NOT GIVEN IT EVERY SITE (ITS SITE ACCESS SETTING), SO NO SITE IS SHOWN UNTIL YOU PRESS [ ALLOW EVERY SITE ] OR ADD ONE BY NAME ON THE MACHINE\'S SITES PAGE. THEN BROWSER ON DEBASER.SITE CAN SHOW THAT SITE FROM YOUR OWN BROWSER, SIGNED IN AS YOU: IT COPIES ITS SIGN-IN INTO A COPY YOUR BROWSER KEEPS APART FOR DEBASER.SITE, SENT ONLY TO THAT SITE, NEVER TO DEBASER.SITE\'S SERVER.'
  : 'YOUR BROWSER\'S BOX SAYS "ALL WEBSITES" BECAUSE BROWSER ON DEBASER.SITE CAN SHOW ANY SITE FROM YOUR OWN BROWSER, SIGNED IN AS YOU: IT COPIES THAT SITE\'S SIGN-IN INTO A COPY YOUR BROWSER KEEPS APART FOR DEBASER.SITE, SENT ONLY TO THAT SITE, NEVER TO DEBASER.SITE\'S SERVER.';
at('never').textContent =
  'NEVER ON THE SIGN-IN, BANK AND PAYMENT SITES ON ITS LIST, NEVER YOUR PASSWORD, NEVER WHAT YOU TYPE INTO A PAGE. SWITCH SIGN-IN COPY OFF HERE, OR TAKE EVERY SITE BACK ON THE MACHINE\'S SITES PAGE.';

async function draw() {
  const copies = (await chrome.storage.local.get('copy')).copy !== false;
  const said = document.createElement('span');
  said.textContent = copies ? COPY_WORDS.on : COPY_WORDS.off;
  const key = document.createElement('button');
  key.textContent = copies ? '[ STOP COPYING ]' : '[ COPY SIGN-INS ]';
  key.title = copies ? KEY_WORDS.copyStop : KEY_WORDS.copy;
  key.addEventListener('click', async () => {
    if (copies) await chrome.runtime.sendMessage({ see: 'uncopy', site: null });
    await chrome.storage.local.set({ copy: !copies });
    await draw();
  });
  at('copy').replaceChildren(said, key);
}
await draw();
