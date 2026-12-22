import { FALLBACK_THEME, THEME_TOKEN_NAMES } from '../lib/ui/themes';
import { themeBootScript } from '../lib/ui/theme-slot';
import { OFFLINE_PAGE, OFFLINE_STORE, OFFLINE_WHOSE } from '../lib/offline/offline-names';

/**
 * The asleep page (R1205-27; Luke, 2026-12-05, Q14 in SPEC-android-app.md: "Yes, with the pings (Recommended)"). When
 * SERVER is off, a phone that has opened DEBASER before is shown this instead of the browser's grey error. The ping
 * worker (public/sw.js) keeps this one page and nothing else, and hands it over only when the site cannot be reached.
 *
 * It must work with the site switched off, so it is one self-contained page: no stylesheet, no script or font file to
 * fetch. Its colours are the reader's own theme (the same boot script every page runs, `themeBootScript`), else the
 * visitor's default theme written in below. It says when the site last answered (the worker notes it), has a TRY AGAIN
 * key, and asks the site quietly every 30 seconds, coming back by itself once it answers. The DEBASER Android app never
 * gets it: the app shows its own DEBASER_OS IS ASLEEP screen (the worker is not registered there).
 *
 * When the phone itself has no connection (the browser says it is offline), the same page says so instead of blaming
 * SERVER, and asks the site the moment the connection comes back. With SERVER off behind the tunnel, Cloudflare's own
 * asleep page (cloudflare/asleep, 503) answers first; the worker shows this one, in the reader's theme, in its place.
 *
 * In a browser that keeps music offline (SPEC-listen-offline.md push 5), and only there, it has one more key,
 * [ PLAY WHAT YOU KEPT ]: the OFFLINE page (app/offline), told which address to open once the site is back.
 */
export const dynamic = 'force-static';

const STORE = 'debaser-asleep-v1';
const LAST = '/asleep/last';
const RETRY_MS = 30000;
/** How long one ask may take before it counts as no answer. */
const ASK_MS = 10000;
const ASLEEP_TITLE = 'DEBASER_OS IS ASLEEP';
const ASLEEP_WHY = 'THE COMPUTER THE SITE RUNS ON IS SWITCHED OFF FOR NOW. EVERYTHING IS STILL THERE FOR WHEN IT WAKES.';
const OFFLINE_TITLE = 'THIS PHONE IS OFFLINE';
const OFFLINE_WHY = 'DEBASER CANNOT BE REACHED WITHOUT A CONNECTION. IT OPENS AGAIN AS SOON AS THIS PHONE IS BACK ONLINE.';

function page(): string {
  const fallback = THEME_TOKEN_NAMES.map((token) => `--color-${token}:${FALLBACK_THEME.tokens[token]};`).join('');
  const style = [
    `:root{${fallback}color-scheme:${FALLBACK_THEME.scheme}}`,
    '*{box-sizing:border-box}',
    "html,body{margin:0;min-height:100%;background:var(--color-paper);color:var(--color-ink);font-family:ui-monospace,Menlo,Consolas,monospace}",
    'main{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;justify-content:center;gap:1.25rem;padding:2rem 1.5rem;max-width:32rem;margin:0 auto}',
    'h1{margin:0;font-size:1.5rem;letter-spacing:.04em;line-height:1.2}',
    'p{margin:0;font-size:1rem;line-height:1.5}',
    '.quiet{color:var(--color-ink-quiet)}',
    'button{align-self:flex-start;font:inherit;font-size:1rem;letter-spacing:.04em;padding:.75rem 1rem;min-height:44px;cursor:pointer;background:var(--color-sun);color:var(--color-ink-plate);border:2px solid var(--color-ink)}',
    'button:focus-visible{outline:3px solid var(--color-focus-ring);outline-offset:2px}',
    'button[disabled]{cursor:wait}',
  ].join('');
  const script = [
    '(function(){',
    `var STORE=${JSON.stringify(STORE)},LAST=${JSON.stringify(LAST)},RETRY=${RETRY_MS};`,
    `var WORDS={asleep:[${JSON.stringify(ASLEEP_TITLE)},${JSON.stringify(ASLEEP_WHY)}],offline:[${JSON.stringify(OFFLINE_TITLE)},${JSON.stringify(OFFLINE_WHY)}]};`,
    // The phone offline is not SERVER off: say which, and change it when the connection does.
    "function say(){var w=navigator.onLine===false?WORDS.offline:WORDS.asleep;document.getElementById('title').textContent=w[0];document.getElementById('why').textContent=w[1];document.documentElement.setAttribute('data-asleep-why',navigator.onLine===false?'offline':'asleep')}",
    "var key=document.getElementById('again'),line=document.getElementById('last'),busy=false;",
    // When the site last answered, as the worker noted it: in the phone's own time.
    "if(window.caches){caches.open(STORE).then(function(c){return c.match(LAST)}).then(function(r){return r?r.text():null}).then(function(t){var n=Number(t);if(!t||!n)return;var d=new Date(n);line.textContent='IT LAST ANSWERED '+d.toLocaleString(undefined,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).toUpperCase()+'.';line.hidden=false}).catch(function(){})}",
    // Awake again once the site answers its version: then the page asked for loads (/asleep itself, opened straight,
    // goes to the phone's front page instead, or it would reload itself for ever). A site that takes the call and never
    // answers is given up on after ASK_MS, so the key and the 30-second round never stick.
    `var ASK_MS=${ASK_MS};`,
    "function wake(){if(location.pathname==='/asleep'||location.pathname.indexOf('/asleep/')===0)location.replace('/m');else location.reload()}",
    "function ask(){if(busy)return;busy=true;key.disabled=true;key.textContent='[ ASKING... ]';var stop=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(stop)stop.abort()},ASK_MS);fetch('/api/version',{cache:'no-store',signal:stop?stop.signal:undefined}).then(function(r){if(r.ok){wake();return}throw 0}).catch(function(){clearTimeout(timer);busy=false;key.disabled=false;key.textContent='[ TRY AGAIN ]'})}",
    // Something kept in this browser by whoever is signed in: the key to it. Nothing is made here (a keep that is not there stays so).
    `var STORE_O=${JSON.stringify(OFFLINE_STORE)},PAGE_O=${JSON.stringify(OFFLINE_PAGE)},WHOSE_O=${JSON.stringify(OFFLINE_WHOSE)},kept=document.getElementById('kept');`,
    "if(window.caches&&window.indexedDB){caches.has(STORE_O).then(function(has){return has?caches.open(STORE_O):null}).then(function(c){return c?Promise.all([c.match(PAGE_O),c.match(WHOSE_O)]):[]}).then(function(f){return f[0]&&f[1]?f[1].text():null}).then(function(who){if(!who)return;var db=indexedDB.open('debaser.keep.v1');db.onupgradeneeded=function(){db.transaction.abort()};db.onerror=function(e){e.preventDefault()};db.onsuccess=function(){try{var got=db.result.transaction('index').objectStore('index').get(who);got.onsuccess=function(){db.result.close();kept.hidden=!(Array.isArray(got.result)&&got.result.length>0)}}catch(e){db.result.close()}}}).catch(function(){})}",
    "kept.addEventListener('click',function(){location.href=PAGE_O+'#'+location.pathname+location.search+location.hash});",
    "say();window.addEventListener('offline',say);window.addEventListener('online',function(){say();ask()});key.addEventListener('click',ask);setInterval(ask,RETRY);",
    '})();',
  ].join('');
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
    '<meta name="robots" content="noindex">',
    '<title>DEBASER IS ASLEEP</title>',
    `<style>${style}</style>`,
    `<script>${themeBootScript()}</script>`,
    '</head>',
    '<body>',
    '<main data-asleep>',
    `<h1 id="title">${ASLEEP_TITLE}</h1>`,
    `<p id="why">${ASLEEP_WHY}</p>`,
    '<p id="last" class="quiet" hidden></p>',
    '<button id="again" type="button">[ TRY AGAIN ]</button>',
    '<button id="kept" type="button" hidden>[ PLAY WHAT YOU KEPT ]</button>',
    '<p class="quiet">THIS PAGE TRIES BY ITSELF EVERY 30 SECONDS AND OPENS THE SITE AS SOON AS IT ANSWERS.</p>',
    '</main>',
    `<script>${script}</script>`,
    '</body>',
    '</html>',
  ].join('');
}

export function GET(): Response {
  return new Response(page(), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // The worker keeps its own copy; the browser's cache never needs one.
      'cache-control': 'no-store',
    },
  });
}
