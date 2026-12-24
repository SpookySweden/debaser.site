/**
 * CYCLICAL OMEGA's reference shelf and links (Luke, 2026-12-24: "i need these added to a playlist on the website for me to
 * view as referance, in a new project for cyclical omega"). The videos are YouTube's, played by the site's own player.
 *
 * ADDING A VIDEO IS ONE LINE in `OMEGA_VIDEOS`: the id from its address (youtube.com/watch?v=<id>), its title, who made it,
 * its length in seconds (leave `seconds` out if unknown) and one line on what to look at. The order here is the order
 * PLAY ALL plays them in.
 */
import type { WatchLink } from '../watch/types';
import { youtubeWatchUrl } from '../watch/links';
import type { ArchiveLink } from './links';

export type ReferenceVideo = { id: string; title: string; maker: string; seconds?: number; look: string };

export const OMEGA_VIDEOS: ReferenceVideo[] = [
  { id: 'rENyyRwxpHo', title: 'Laniakea: Our home supercluster', maker: 'nature video', seconds: 251, look: 'Look at how lines make something invisible easy to see.' },
  { id: '8Are9dDbW24', title: 'Universe Size Comparison | Cosmic Eye', maker: 'Scientificus', seconds: 180, look: 'Look for the moment one picture hands over to the next.' },
  { id: '17jymDn0W6U', title: 'The Known Universe', maker: 'American Museum of Natural History', seconds: 391, look: 'Look at whether you ever lose home.' },
  { id: '08LBltePDZw', title: 'A Flight Through the Universe', maker: 'Sloan Digital Sky Survey / Berkeley Lab', seconds: 110, look: 'About 400,000 real galaxies: look at how plain specks give depth.' },
];

/** The video as the queue and the player take it, under its own name. */
export function videoLink(video: ReferenceVideo): WatchLink {
  return { url: youtubeWatchUrl(video.id), kind: 'youtube', title: video.title };
}

export const OMEGA_LINKS: ArchiveLink[] = [
  {
    id: 'one-zoom',
    label: 'ONE ZOOM FROM THE WEB OF GALAXIES TO A VILLAGE',
    href: 'https://nalum.itch.io/sceal-na-cruinne/devlog/1884651/scal-na-cruinne-one-zoom-from-the-web-of-galaxies-to-the-village',
    summary: 'A devlog to read.',
  },
];

/** The project's shelves, for its own page and the strip over each shelf. */
export const OMEGA_SECTIONS = [
  { id: 'reference', label: 'REFERENCE', href: '/projects/cyclical-omega/reference', summary: 'What we look at while we build it.', unit: 'VIDEO', count: OMEGA_VIDEOS.length },
  { id: 'links', label: 'LINKS', href: '/projects/cyclical-omega/links', summary: 'Reading worth keeping.', unit: 'LINK', count: OMEGA_LINKS.length },
] as const;
