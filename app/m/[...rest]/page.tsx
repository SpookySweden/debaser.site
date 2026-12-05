import DesktopOnlyCard from '../../components/phone/DesktopOnlyCard';
import PhoneScreen from '../../components/phone/PhoneScreen';
import { destinationForPhonePath } from '../../lib/phone/destinations';

/**
 * Every phone address with no screen of its own (SPEC-android-app.md): the destination's "desktop only for now" card, or,
 * for an address no place owns, the card saying there is nothing there (step 12). When a build step draws a screen, its
 * folder takes the address and this page stops seeing it.
 */
/** The tab says which place it is, as the desktop page's own title does. */
export async function generateMetadata({ params }: PageProps<'/m/[...rest]'>) {
  const { rest } = await params;
  const place = destinationForPhonePath(`/m/${rest.join('/')}`);
  return { title: `${place?.label ?? 'NOT HERE'} | DEBASER` };
}

export default async function PhoneNotYet({ params }: PageProps<'/m/[...rest]'>) {
  const { rest } = await params;
  const pathname = `/m/${rest.join('/')}`;
  const place = destinationForPhonePath(pathname);

  return (
    <PhoneScreen title={place?.label ?? 'NOT HERE'}>
      <DesktopOnlyCard label={place?.label} desktop={place?.desktop} />
    </PhoneScreen>
  );
}
