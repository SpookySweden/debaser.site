const versions = await (await fetch('https://static.bigbrain.gg/assets/lol/riot_patch_update/prod/ugg/ugg-api-versions.json')).json();
const v = versions['16_23'];
for (const kind of ['matchups', 'counters']) {
  const data = await (await fetch(`https://stats2.u.gg/lol/1.5/${kind}/16_23/ranked_solo_5x5/103/${v[kind]}.json`)).json();
  const world = data['12'];
  const rank = world?.['17'];
  const lanes = rank ? Object.keys(rank) : [];
  const mid = rank?.['5'];
  console.log(kind, 'world ranks', world ? Object.keys(world).join(',') : 'none', '| emerald+ lanes', lanes.join(','));
  console.log(' mid block:', JSON.stringify(mid)?.slice(0, 500));
}
