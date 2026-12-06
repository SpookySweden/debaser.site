import type { Metadata } from 'next';
import PublicProfileWindow from '../../components/PublicProfileWindow';
import SiteWindow from '../../components/SiteWindow';
import { profileLookBootScript } from '../../lib/profile/look-boot';
import { serverProfileLook } from '../../lib/profile/look-server';
import { profileTitle } from '../../lib/profile/profile-title';

type ProfilePageProps = {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ look?: string | string[] }>;
};

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { userId } = await params;
  const id = decodeURIComponent(userId);

  return {
    // The person's name, never the id; plain words for a hidden or unknown account (profile-title.ts).
    title: await profileTitle(id),
    description: 'Public profile: picture history, bio, tags given by other users and comments.',
  };
}

/**
 * The page a username or a picture opens from the board.
 *
 * Everything it shows comes from the profile store, so it is the same picture,
 * bio and visibility the owner set in the customiser. Guests reach it without
 * signing in; only the owner sees what is hidden.
 */
export default async function ProfilePage({ params, searchParams }: ProfilePageProps) {
  const { userId } = await params;
  const id = decodeURIComponent(userId);
  // The owner's look, read here so the page opens in it (SPEC-profile-pages.md, push 3b). `?look=` is a test seam for the
  // mock data source only, IGNORED on supabase (the live site): see ../../lib/profile/look-server.ts.
  const look = await serverProfileLook(id, (await searchParams).look);
  // With the owner's id: a reader this browser remembers blocking them gets nothing put on (R1206-21).
  const boot = profileLookBootScript(look, id);

  return (
    <>
      {/* First in the page, before the window: the owner's look on <html> before the first frame (../../lib/profile/look-boot.ts). */}
      {boot === null ? null : <script dangerouslySetInnerHTML={{ __html: boot }} />}
      <SiteWindow title="DEBASER_OS - v1.0 [PUBLIC PROFILE]" active="forum">
      <h1 className="sr-only">DEBASER.SITE // PUBLIC PROFILE</h1>

      <PublicProfileWindow userId={id} firstLook={look} />
      </SiteWindow>
    </>
  );
}
