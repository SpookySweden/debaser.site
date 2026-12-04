import PhoneLetter from '../../../components/phone/PhoneLetter';
import PhoneScreen from '../../../components/phone/PhoneScreen';

export const metadata = { title: 'LETTER | DEBASER' };

/** One letter on the phone (SPEC-android-app.md, step 8c): `/m/letters/<id>`, where `?letter=<id>` lands on a phone. */
export default async function PhoneLetterPage({ params }: PageProps<'/m/letters/[id]'>) {
  const { id } = await params;
  return (
    <PhoneScreen title="LETTER">
      <PhoneLetter letterId={letterIdFrom(id)} />
    </PhoneScreen>
  );
}

/** A broken address (a lone %) is taken as written rather than failing the page. */
function letterIdFrom(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}
