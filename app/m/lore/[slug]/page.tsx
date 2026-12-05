import type { Metadata } from 'next';
import ComicLoreLinks from '../../../components/comic/ComicLoreLinks';
import DocView from '../../../components/DocView';
import HistoryNote from '../../../components/HistoryNote';
import ProjectSectionNav from '../../../components/ProjectSectionNav';
import PhoneLinks from '../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../components/phone/PhoneScreen';
import { titleFromSlug } from '../../../lib/docs/rules';

/** The page's name, read off the slug, as on the desktop. */
export async function generateMetadata({ params }: PageProps<'/m/lore/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${titleFromSlug(partFrom(slug))} | LORE | DEBASER` };
}

/**
 * One lore page on the phone (step 10b): `/m/lore/<slug>`, what the desktop page draws in the same order: the strip, a
 * CHARACTER's first panel, the live document, where it APPEARS IN, and the read noted in FOR YOU's private history.
 */
export default async function PhoneLorePagePage({ params }: PageProps<'/m/lore/[slug]'>) {
  const { slug } = await params;
  const address = partFrom(slug);

  return (
    <PhoneScreen title="LORE">
      <PhoneLinks className="phone-docs phone-projects">
        <ProjectSectionNav current="lore" />
        <ComicLoreLinks slug={address} part="portrait" />
        <DocView target={{ slug: address }} />
        <ComicLoreLinks slug={address} part="appearances" />
        <HistoryNote kind="lore" refName={address} title={titleFromSlug(address)} words={address.split('-').filter((word) => word.length > 3)} />
      </PhoneLinks>
    </PhoneScreen>
  );
}

/** A broken address (a lone %) is taken as written rather than failing the page. */
function partFrom(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
