import { nameColourWearsEdge } from '../../lib/profile/name-colours';
import SpriteSlot from '../SpriteSlot';
import { nameInkStyle } from '../NameColourWindow';

/** The drawing a project shows until it has a cover of its own (cover uploads are P3). */
export const NO_COVER = '/assets/projects/no-cover.png';

export function CoverSlot({ name }: { name: string }) {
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
