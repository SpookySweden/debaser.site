/**
 * The icons a site's front page names, best first: a PNG before anything else (it needs no .ico decoder), then `/favicon.ico`,
 * then whatever else it names. Only addresses are read; SVG is never asked for. Pure. SERVER ONLY.
 */

/** Only the head matters, and only this much of it is looked at. */
const LOOKED_AT = 256 * 1024;
const LINKS_MOST = 40;
const TRIED_MOST = 3;

type Named = { address: string; png: boolean; size: number };

const attribute = (tag: string, name: string): string => {
  const found = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]{0,2000})"|'([^']{0,2000})'|([^\\s"'>]{1,2000}))`, 'i').exec(tag);
  return (found?.[1] ?? found?.[2] ?? found?.[3] ?? '').replace(/&amp;/g, '&').trim();
};

function named(html: string, page: string): Named[] {
  const icons: Named[] = [];
  for (const [tag] of html.slice(0, LOOKED_AT).matchAll(/<link\b[^<>]{0,3000}>/gi)) {
    if (icons.length >= LINKS_MOST) break;
    if (!/(?:^|\s)(?:icon|apple-touch-icon(?:-precomposed)?)(?:\s|$)/i.test(attribute(tag, 'rel'))) continue;
    const href = attribute(tag, 'href');
    const type = attribute(tag, 'type').toLowerCase();
    if (href === '' || type === 'image/svg+xml' || /\.svg(?:[?#]|$)/i.test(href)) continue;
    let address: URL;
    try {
      address = new URL(href, page);
    } catch {
      continue;
    }
    if (address.protocol !== 'https:' && address.protocol !== 'http:') continue;
    const size = Number(/(\d{1,4})x\d{1,4}/i.exec(attribute(tag, 'sizes'))?.[1] ?? 0);
    icons.push({ address: address.href, png: type === 'image/png' || /\.png(?:[?#]|$)/i.test(address.pathname), size });
  }
  return icons;
}

/** Nearest the 64 we keep: 32 to 192 beats a huge one, and a size not said counts as small. */
const fit = ({ size }: Named): number => (size === 0 ? 1 : size < 32 ? 0 : size <= 192 ? 3 : 2);

export function iconCandidates(html: string, page: string): string[] {
  const icons = named(html, page).sort((a, b) => fit(b) - fit(a) || b.size - a.size);
  const list = [...icons.filter((icon) => icon.png).map((icon) => icon.address).slice(0, TRIED_MOST - 1), new URL('/favicon.ico', page).href, ...icons.filter((icon) => !icon.png).map((icon) => icon.address)];
  return [...new Set(list)].slice(0, TRIED_MOST);
}
