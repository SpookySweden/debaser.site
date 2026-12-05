import DocView from '../../../components/DocView';
import PhoneLinks from '../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../components/phone/PhoneScreen';
import { isDocId } from '../../../lib/docs/rules';

// A document may be private, so its title is never put in the page's own head (as on the desktop).
export const metadata = { title: 'DOCS | DEBASER' };

/** One document on the phone (step 10b): `/m/docs/<id>`, the desktop's own live document, editor, carets and comments. */
export default async function PhoneDocPage({ params }: PageProps<'/m/docs/[id]'>) {
  const { id } = await params;
  const address = partFrom(id);

  return (
    <PhoneScreen title="DOCS">
      <PhoneLinks className="phone-docs">
        {isDocId(address) ? <DocView target={{ id: address }} /> : <p className="p-3 text-label font-bold text-ink">NO DOCUMENT HERE.</p>}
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
