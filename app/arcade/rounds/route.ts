/**
 * ROUNDS (`rounds/README.md`), on a bare page of its own: none of the site's shell, whose moving sky and windows would take
 * the frames a 180-a-second game needs. Not linked from anywhere yet. The game itself is `public/rounds/` (built from
 * `rounds/`), the page only its frame.
 */
export const dynamic = 'force-static';

/** Both are public values that every page's script holds already; the key only says which service it is. */
const attribute = (value: string | undefined) => (value ?? '').replace(/[^\w.:/-]/g, '');
const SERVICE = `data-url="${attribute(process.env.NEXT_PUBLIC_SUPABASE_URL)}" data-key="${attribute(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)}"`;

/**
 * Browsers keep a script for four hours and ask for rounds.wasm anew each time, so after an update an old page met a new
 * game and misread it. By the commit in their addresses they always belong together (`play.js` hands it on to the game).
 */
const VERSION = `?v=${attribute(process.env.DEBASER_BUILD_COMMIT).slice(0, 12) || 'local'}`;
const MODULES = ['far.js', 'meet.js', 'look.js', 'host.js', 'effects.js', 'grade.js', 'art/arts.js', 'sound.js', 'sounds.js'];
const IMPORTS = JSON.stringify({ imports: Object.fromEntries(MODULES.map((name) => [`/rounds/${name}`, `/rounds/${name}${VERSION}`])) });

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="rounds-service" content="greeting" ${SERVICE}>
<title>ROUNDS - DEBASER.SITE</title>
<link rel="stylesheet" href="/rounds/play.css${VERSION}">
<script type="importmap">${IMPORTS}</script>
<script type="module" src="/rounds/play.js${VERSION}"></script>
</head>
<body>
<canvas id="game" aria-label="ROUNDS, the game"></canvas>
<div id="score"></div>
<div id="hand" role="group" aria-label="Choose a card" hidden></div>
<p id="help"><span><b>A D</b> run</span> <span><b>SPACE</b> jump, hold for higher</span> <span><b>LEFT MOUSE</b> shoot</span> <span><b>RIGHT MOUSE</b> block</span> <span><b>1 2</b> players, the second on a gamepad</span> <span><b>C</b> take a card, alone</span> <span><b>N</b> next map</span> <span><b>R</b> start again</span> <span><b>M</b> sound</span> <span><b>H</b> this line</span></p>
<div id="menu">
<button id="alone" type="button">ALONE</button>
<button id="full" type="button">FULL GAME, 2 PLAYERS HERE</button>
<button id="online" type="button">FULL GAME, ONLINE</button>
<small>ROUNDS is a game by Landfall, rebuilt here with their permission.</small>
</div>
<div id="invite" hidden>
<label for="link">Send this link to one person. The game begins when they open it.</label>
<input id="link" readonly>
<button id="copy" type="button">COPY</button>
</div>
<label id="who" hidden>YOUR NAME <input maxlength="16" autocomplete="nickname" spellcheck="false"></label>
<p id="says" role="status">Loading...</p>
</body>
</html>
`;

export function GET() {
  return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' } });
}
