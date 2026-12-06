// Read-only look (coordinator's yes, 2026-12-06): does U.GG publish champion-against-champion numbers beside the overview
// files the builds read? Same host (stats2.u.gg, static.bigbrain.gg), one champion, prints only the shape and a sample.
const versions = await (await fetch('https://static.bigbrain.gg/assets/lol/riot_patch_update/prod/ugg/ugg-api-versions.json')).json();
const patch = '16_23';
const kinds = versions[patch] ?? {};
console.log('kinds of file U.GG lists for', patch, ':', Object.keys(kinds).join(', '));
const version = kinds.matchups ?? null;
if (!version) process.exit(0);
const url = `https://stats2.u.gg/lol/1.5/matchups/${patch}/ranked_solo_5x5/103/${version}.json`;
const res = await fetch(url);
console.log('matchups file', res.status, res.headers.get('content-length') ?? '?', 'bytes');
if (!res.ok) process.exit(0);
const data = await res.json();
const describe = (v, depth = 0) => {
  if (depth > 4) return '...';
  if (Array.isArray(v)) return `[${v.length}: ${describe(v[0], depth + 1)}]`;
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    return `{${keys.length} keys e.g. ${keys.slice(0, 4).join(',')} -> ${describe(v[keys[0]], depth + 1)}}`;
  }
  return typeof v;
};
console.log('shape:', describe(data));
const world = data['12']?.['10']?.[0] ?? null; // world, emerald+ if the overview's codes hold here
console.log('world / emerald+ first block sample:', JSON.stringify(world)?.slice(0, 600));
