'use client';

import type { WebStreamItem } from '../../lib/web/dedupe';
import { rowAddresses } from '../../lib/web/row-addresses';
import { useCardPicture } from '../../lib/web/use-card-picture';

/** A small 16:9 box at the start of a row; empty when there is nothing to show, so the rows stay in line. */
const BOX = 'h-9 w-16 shrink-0 self-center border border-ink-plate bg-paper object-cover';

function ItemPicture({ item }: { item: WebStreamItem }) {
  const { src, failed } = useCardPicture(item, rowAddresses(item).thumb);
  // eslint-disable-next-line @next/next/no-img-element -- the platform's own picture or SERVER's copy, as MEDIA's rows show them
  return src === null ? <span className={BOX} /> : <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={failed} className={BOX} />;
}

/** With PICTURES on, what starts a row: a result's picture (checked addresses only), one of the site's own files, or nothing. */
export default function RowPicture({ item, picture }: { item?: WebStreamItem; picture?: string }) {
  if (item !== undefined) return <ItemPicture item={item} />;
  // eslint-disable-next-line @next/next/no-img-element -- one of this site's own files
  return picture ? <img src={picture} alt="" loading="lazy" className={BOX} /> : <span className={BOX} />;
}
