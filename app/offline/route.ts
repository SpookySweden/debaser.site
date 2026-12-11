import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FALLBACK_THEME, THEME_TOKEN_NAMES } from '../lib/ui/themes';
import { themeBootScript } from '../lib/ui/theme-slot';

/**
 * The OFFLINE page (SPEC-listen-offline.md push 4, card R1205-23; Luke's B1, 2026-12-06): with no connection, any address
 * of the site opens this instead of the browser's grey error. It lists what the signed-in account keeps in this browser and
 * plays it. A browser saves it the first time something is kept (`app/lib/offline/offline-page.ts`); the site's one worker
 * (`public/sw.js`, `keptPageFor`) hands it over only when the site gives no answer at all, or when the asleep page's key opens it.
 *
 * It must work with nothing to fetch, so it is one self-contained page, as `/asleep` is: no stylesheet, script or font
 * file. Its script is `offline-page.js` beside this file, written in when the site is built. Its colours are the reader's
 * theme, else the visitor's.
 */
export const dynamic = 'force-static';

const STYLE = [
  '*{box-sizing:border-box}',
  '[hidden]{display:none!important}',
  "html,body{margin:0;min-height:100%}body{background:linear-gradient(45deg,var(--color-desktop-dither) 25%,transparent 25%,transparent 75%,var(--color-desktop-dither) 75%) 0 0/4px 4px,linear-gradient(45deg,var(--color-desktop-dither) 25%,transparent 25%,transparent 75%,var(--color-desktop-dither) 75%) 2px 2px/4px 4px,var(--color-desktop);color:var(--color-ink);font:13px/1.5 'Site Face',ui-monospace,monospace;display:flex;flex-direction:column;min-height:100vh;min-height:100dvh}",
  'main{flex:1;width:100%;max-width:52rem;margin:0 auto;padding:2rem 1rem;display:flex;flex-direction:column}',
  '.window{background:var(--color-sun-pale);border:2px solid var(--color-ink);border-radius:10px;padding:.5rem .75rem .75rem;display:flex;flex-direction:column;gap:.75rem}',
  // A title as the site's windows wear it: the words, a line either side.
  'h1{margin:0;font-size:16px;font-weight:400;line-height:1.5;color:var(--color-accent-ink);display:flex;align-items:center;gap:.5rem;text-align:center}',
  "h1::before,h1::after{content:'';flex:1;min-width:1rem;height:2px;background:var(--color-accent-ink)}",
  'h2{margin:0;font-size:13px;font-weight:700}',
  'p,ul{margin:0;padding:0;list-style:none}',
  '.say{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem .75rem}.say p{flex:1 1 20rem}',
  '.kept{border-top:1px dotted var(--color-ink);padding-top:.75rem;display:flex;flex-direction:column;gap:.75rem}',
  '#kept{display:flex;flex-direction:column;gap:.75rem}',
  '.head,.row{display:flex;align-items:center;gap:.75rem}.head .key{margin-left:auto}',
  '.row{padding:.125rem 0;border-bottom:1px dotted var(--color-ink)}.row .name{flex:1;min-width:0;overflow-wrap:anywhere}',
  '.row.on{background:var(--color-pointed);color:var(--color-ink-plate)}.row.on .fact{color:inherit}.row.on .key{color:inherit}',
  '.fact{white-space:nowrap;color:var(--color-ink-quiet)}',
  '.key{font:inherit;white-space:nowrap;padding:.25rem;min-height:28px;border:0;border-radius:6px;background:none;color:var(--color-accent-ink);cursor:pointer}',
  '.key:hover{background:var(--color-accent-ink);color:var(--color-paper)}.row.on .key:hover{color:var(--color-paper)}',
  '.key:active{transform:translateY(1px)}',
  '.key:focus-visible,input:focus-visible{outline:2px dotted var(--color-focus-ring);outline-offset:1px}',
  '.key[disabled]{cursor:not-allowed;opacity:.5;background:none;color:inherit}',
  '.main{background:var(--color-sun);color:var(--color-ink-plate)}',
  '#media{display:block;width:100%;max-height:60vh;background:var(--color-hardware);border:2px solid var(--color-ink);border-radius:10px}',
  // The bar along the foot, as the music bar: black, with yellow words.
  '#bar{position:sticky;bottom:0;background:var(--color-chrome-dark);border-top:2px solid var(--color-ink);padding:.5rem 1rem}',
  '#bar>div{max-width:52rem;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem}',
  '.screen{flex:1 1 14rem;min-width:0;background:var(--color-hardware);color:var(--color-sun);border:2px solid var(--color-ink);border-radius:8px;padding:.375rem .75rem}',
  '.screen #name{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.screen #time{color:var(--color-ink-bar)}',
  'input[type=range]{width:100%;margin:.25rem 0 0;accent-color:var(--color-sun)}#vol{width:6rem;margin:0;accent-color:var(--color-accent-ink)}',
  '.keys{display:flex;align-items:center;gap:.5rem}',
  '@media (max-width:600px){main{padding:.75rem .5rem}.key{min-height:44px}.row{flex-wrap:wrap;gap:0 .75rem}.row .name{flex-basis:100%}.row .key{margin-left:auto}.vol{display:none}}',
].join('');

function page(): string {
  const colours = THEME_TOKEN_NAMES.map((token) => `--color-${token}:${FALLBACK_THEME.tokens[token]};`).join('');
  const script = readFileSync(join(process.cwd(), 'app', 'offline', 'offline-page.js'), 'utf8');
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
    '<meta name="robots" content="noindex">',
    '<title>NO CONNECTION - DEBASER</title>',
    `<style>:root{${colours}color-scheme:${FALLBACK_THEME.scheme}}${STYLE}</style>`,
    `<script>${themeBootScript()}</script>`,
    '</head>',
    '<body data-offline-page>',
    '<main>',
    '<div class="window">',
    '<h1 id="title">NO CONNECTION</h1>',
    `<div class="say"><p id="why"><span id="cause">DEBASER CAN'T BE REACHED FROM HERE RIGHT NOW.</span><span id="plays"> WHAT YOU KEPT PLAYS WITHOUT IT.</span></p><button id="again" class="key" type="button">[ TRY AGAIN ]</button></div>`,
    '<video id="media" playsinline hidden></video>',
    '<div class="kept">',
    '<div class="say"><p id="total" hidden></p><button id="folder" class="key" type="button" hidden>[ OPEN YOUR FOLDER ]</button></div>',
    '<p id="none" hidden>NOTHING IS KEPT OFFLINE IN THIS BROWSER.</p>',
    '<div id="kept"></div>',
    '</div>',
    '</div>',
    '</main>',
    '<footer id="bar" aria-label="Player" hidden><div>',
    '<div class="screen"><span id="name">NOTHING PLAYING</span><span id="time">0:00 / -:--</span><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Where it is in the song" disabled></div>',
    '<div class="keys"><button id="prev" class="key" type="button" disabled>[ BACK ]</button><button id="play" class="key main" type="button">[ PLAY ]</button><button id="next" class="key" type="button" disabled>[ NEXT ]</button><button id="full" class="key" type="button" hidden>[ FULL SCREEN ]</button></div>',
    '<label class="keys vol">VOL <input id="vol" type="range" min="0" max="100" value="100"></label>',
    '</div></footer>',
    `<script>${script}</script>`,
    '</body>',
    '</html>',
  ].join('\n');
}

export function GET(): Response {
  return new Response(page(), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // The browser that keeps it keeps its own copy (offline-page.ts).
      'cache-control': 'no-store',
    },
  });
}
