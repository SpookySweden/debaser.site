import QueuePlaylists from './QueuePlaylists';

/**
 * PLAYLISTS on a profile, beside LETTERS (SPEC-downloads-playlists.md part 1, card R1201-42; Luke, 2026-12-01: "in your
 * profile near letters, add a store for playlists").
 *
 * The rows are the QUEUE window's PLAYLISTS list itself, so the profile and the window can never disagree: each
 * playlist by name with what is in it, `[ ▶ PLAY ]` (your queue becomes it, asking first if something is waiting) and
 * `[ + QUEUE ]`, and the name opens it to its songs. Only the profile's owner sees the shelf for now: playlists are
 * private to their owner until the PUBLIC marker comes (the next push, a database change Luke OK'd), and then anyone
 * else sees the owner's public ones. Importing and downloading join this shelf later (parts 3 and 4).
 */
export default function ProfilePlaylists({ owner }: { owner: boolean }) {
  if (!owner) return null;
  return (
    <section aria-labelledby="profile-playlists" className="mt-4" data-profile-playlists>
      <div className="title-line text-accent-ink">
        <h2 id="profile-playlists">PLAYLISTS</h2>
      </div>
      <QueuePlaylists />
    </section>
  );
}
