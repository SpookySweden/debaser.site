import PhoneScreen from '../../../components/phone/PhoneScreen';
import PhoneThread from '../../../components/phone/forum/PhoneThread';

export const metadata = { title: 'FORUM | DEBASER' };

/** One post on the phone (SPEC-android-app.md, step 8a): `/m/thread/<id>`, a reply at `#comment-<id>`. */
export default async function PhoneThreadPage({ params }: PageProps<'/m/thread/[id]'>) {
  const { id } = await params;
  return (
    <PhoneScreen title="FORUM">
      <PhoneThread threadId={threadIdFrom(id)} />
    </PhoneScreen>
  );
}

/** A broken address (a lone %) is taken as written rather than failing the page. */
function threadIdFrom(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}
