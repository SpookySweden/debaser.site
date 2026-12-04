import type { Metadata } from 'next';
import PhoneProfile from '../../../components/phone/PhoneProfile';
import PhoneScreen from '../../../components/phone/PhoneScreen';
import { profileTitle } from '../../../lib/profile/profile-title';

/** The person's name, never the id, as on the desktop profile (profile-title.ts). */
export async function generateMetadata({ params }: PageProps<'/m/profile/[userId]'>): Promise<Metadata> {
  const { userId } = await params;
  return { title: await profileTitle(userIdFrom(userId)) };
}

/** One profile on the phone (SPEC-android-app.md, step 9a): `/m/profile/<id>`, where a phone asking for /profile/<id> lands. */
export default async function PhoneProfilePage({ params }: PageProps<'/m/profile/[userId]'>) {
  const { userId } = await params;
  return (
    <PhoneScreen title="PROFILE">
      <PhoneProfile userId={userIdFrom(userId)} />
    </PhoneScreen>
  );
}

/** A broken address (a lone %) is taken as written rather than failing the page. */
function userIdFrom(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}
