/**
 * The champions' names by number, from Data Dragon's newest champion list (Riot's own files, which the browser already
 * reads), for ASK's quick matcher on the server ("ahri mid"). Server-side only; kept in memory by the route.
 */

import { safeFetchJson, type FetchLike } from '../../web/safe-fetch';
import { DDRAGON_HOST } from '../static-data';

export async function readChampionNames(fetchImpl?: FetchLike): Promise<Record<string, string>> {
  const versions = await safeFetchJson(`https://${DDRAGON_HOST}/api/versions.json`, { allowedHosts: [DDRAGON_HOST], fetchImpl, maxBytes: 512 * 1024 });
  const patch = Array.isArray(versions) ? versions.find((v): v is string => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)) : undefined;
  if (!patch) throw new Error('no patch');
  const book = (await safeFetchJson(`https://${DDRAGON_HOST}/cdn/${patch}/data/en_GB/champion.json`, { allowedHosts: [DDRAGON_HOST], fetchImpl, maxBytes: 4 * 1024 * 1024 })) as { data?: Record<string, { key?: unknown; name?: unknown }> } | null;
  const names: Record<string, string> = {};
  for (const entry of Object.values(book?.data ?? {})) {
    const id = Number(entry?.key);
    if (Number.isInteger(id) && id > 0 && typeof entry?.name === 'string') names[String(id)] = entry.name;
  }
  if (Object.keys(names).length === 0) throw new Error('no champions');
  return names;
}
