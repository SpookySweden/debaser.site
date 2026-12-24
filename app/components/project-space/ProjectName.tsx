import { nameColourWearsEdge } from '../../lib/profile/name-colours';
import SpriteSlot from '../SpriteSlot';
import { nameInkStyle } from '../NameColourWindow';

/** The drawing a project shows until it has a cover of its own. */
export const NO_COVER = '/assets/projects/no-cover.png';

/** A project's cover at 64 by 64: the picture its maker uploaded, or the empty slot. */
export function CoverSlot({ name, src }: { name: string; src?: string | null }) {
  if (src !== undefined && src !== null && src !== '') {
    // eslint-disable-next-line @next/next/no-img-element -- a small copy already made in the browser; the optimiser has nothing to do
    return <img src={src} alt={`${name}: cover`} width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 object-cover" data-project-cover="" />;
  }
  return <SpriteSlot src={NO_COVER} alt={`${name}: no cover picture yet`} width={64} height={64} title="No cover picture yet." />;
}

/** A project's name in its own ink: the site's name colours, each with its dark-theme partner that reads. */
export default function ProjectName({ name, colour }: { name: string; colour: string }) {
  if (colour === '') return <span className="text-accent-ink">{name}</span>;
  const edged = nameColourWearsEdge(colour);
  return (
    <span className={`name-ink ${edged ? 'name-edge' : ''}`} style={nameInkStyle(colour)}>
      {name}
    </span>
  );
}
