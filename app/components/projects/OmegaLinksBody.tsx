import { OMEGA_LINKS } from '../../lib/projects/omega';
import { explain } from '../../lib/ui/explain';
import OmegaSectionNav from './OmegaSectionNav';

/** CYCLICAL OMEGA's LINKS shelf: reading on other sites, each in a new tab. */
export default function OmegaLinksBody() {
  return (
    <>
      <OmegaSectionNav current="links" />
      <ul>
        {OMEGA_LINKS.map((link) => (
          <li key={link.id} className="rule-pixel flex flex-wrap items-baseline gap-x-2 gap-y-1 p-2 text-label font-bold">
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-key underline hover:bg-pointed max-sm:inline-flex max-sm:min-h-tap max-sm:items-center" {...explain('Opens this reading in a new tab.', 'It is on another site.')}>
              {link.label}
            </a>
            <span className="text-ink">:: {link.summary}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
