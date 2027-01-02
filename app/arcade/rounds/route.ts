/**
 * ROUNDS (`rounds/README.md`), on a bare page of its own: none of the site's shell, whose moving sky and windows would take
 * the frames a 180-a-second game needs. Not linked from anywhere yet. The game itself is `public/rounds/` (built from
 * `rounds/`), the page only its frame.
 */
export const dynamic = 'force-static';

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>ROUNDS - DEBASER.SITE</title>
<link rel="stylesheet" href="/rounds/play.css">
<script type="module" src="/rounds/play.js"></script>
</head>
<body>
<canvas id="game" aria-label="ROUNDS, the game"></canvas>
<p id="help"><span><b>A D</b> run</span> <span><b>SPACE</b> jump, hold for higher</span> <span><b>N</b> next map</span> <span><b>R</b> start again</span> <span><b>H</b> this line</span></p>
<p id="says" role="status">Loading...</p>
</body>
</html>
`;

export function GET() {
  return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' } });
}
