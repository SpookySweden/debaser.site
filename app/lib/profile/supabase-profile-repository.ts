import { getSupabaseBrowserClient } from '../supabase/client';
import { forgetAccountList } from '../auth/account-list-cache';
import { shownName } from '../auth/neutral-name';
import { DEFAULT_AVATAR_CROP, mergeAvatarCrop, normalizeAvatarCrop } from './avatar-crop';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { isNameColour } from './name-colours';
import { normalizeCountryCode } from './countries';
import { mergeLiveStates, type LivePresence, type LiveState, type PresenceRecord } from './presence';
import {
  tagArrivesApproved,
  validateAvatarNote,
  validateBio,
  validateCountry,
  validateStatus,
  validateNameColour,
  validateProfileComment,
  validateSongCredit,
  validateSongTitle,
  validateTagLabel,
  withVisibilityDefaults,
} from './visibility';
import type {
  AddAvatarVersionInput,
  AddProfileCommentInput,
  AddSongVersionInput,
  AvatarVersion,
  GiveTagInput,
  GivenTag,
  ProfileComment,
  ProfileCommentEntry,
  ProfileLook,
  ProfilePatch,
  ProfileRepository,
  PublicProfile,
  SongVersion,
} from './types';
import { layoutSaveProblem, lookSaveProblem, storedLayout } from './layout';

/**
 * Profile storage in Supabase - the production implementation of
 * `ProfileRepository`. It stays dormant until the tables in `supabase/schema.sql`
 * exist and `NEXT_PUBLIC_PROFILE_DATA_SOURCE=supabase` is set (see ./repository.ts).
 *
 * Tables this code expects (all created by that script, with the RLS rules the
 * mock store keeps by construction):
 *
 *   profiles                 id, display_name, name_colour, bio, country_code,
 *                            show_tags, show_profile_comments, show_avatar_comments,
 *                            current_version_id, last_seen_at, is_online, updated_at
 *   profile_avatar_versions  id, user_id, version, src, alt, note,
 *                            restored_from_version, created_at
 *   profile_tags             id, user_id, label, colour, given_by, given_by_label,
 *                            given_at, hidden
 *   profile_comments         id, user_id, kind, avatar_version_id, author_id,
 *                            author_label, body, created_at
 *
 * Two differences from the mock store, both on purpose:
 *
 *   - Validation runs here as it does there (bio, country flag, swatch, notes, tags,
 *     comments), so a hand-written request cannot get past the rules the forms keep.
 *   - Realtime is one channel for the whole page rather than one per name: every
 *     name on the board reads a profile, and a channel each would eat Supabase's
 *     per-connection limit for no gain.
 */

const PROFILES_TABLE = 'profiles';
const VERSIONS_TABLE = 'profile_avatar_versions';
const SONGS_TABLE = 'profile_song_versions';
const TAGS_TABLE = 'profile_tags';
const COMMENTS_TABLE = 'profile_comments';
const PRESENCE_TABLE = 'profile_presence';

/**
 * One read per profile: the row plus everything that hangs off it. The columns are named, because a visitor with no session
 * is granted fewer of them and a read naming one it may not have fails whole (20261105*_profile_columns_and_authors.sql).
 */
const PROFILE_COLUMNS_FOR_ANYONE =
  'id, display_name, name_colour, bio, status, show_tags, show_profile_comments, show_avatar_comments, show_song_comments, hide_listening, current_version_id, avatar_crop, avatar_crop_x, avatar_crop_y, current_song_version_id, profile_layout, profile_look, song_autoplay';
const PROFILE_COLUMNS_WITH_A_SESSION = 'country_code, updated_at, show_online, privacy_seen, room_chat_on_discuss, show_name_to_visitors';
const PROFILE_CHILDREN = `${VERSIONS_TABLE}(*), ${SONGS_TABLE}(*), ${TAGS_TABLE}(*), ${COMMENTS_TABLE}(*)`;

const PRESENCE_COLUMNS = 'user_id, last_seen_at, is_online';

type SongRow = {
  id: string;
  version: number;
  src: string;
  title: string;
  credit: string;
  note: string;
  restored_from_version: number | null;
  created_at: string;
};

type VersionRow = {
  id: string;
  version: number;
  src: string;
  alt: string;
  note: string;
  restored_from_version: number | null;
  created_at: string;
};

type TagRow = {
  id: string;
  label: string;
  colour: string | null;
  given_by: string | null;
  given_by_label: string;
  given_at: string;
  hidden: boolean;
};

type CommentRow = {
  id: string;
  kind: 'profile' | 'avatar' | 'song';
  avatar_version_id: string | null;
  song_version_id: string | null;
  author_id: string | null;
  author_label: string;
  body: string;
  created_at: string;
  /**
   * The owner's pin (section 19 of supabase/schema.sql). Optional in this shape so a project
   * that has not run that section yet answers `undefined` rather than breaking the whole read
   * of the profile: an unpinned comment and a profile that does not know about pins look the
   * same, which is what it should do.
   */
  pinned?: boolean | null;
  pinned_at?: string | null;
  /** A moderator's hide (20261120090000_moderation.sql). */
  hidden_at?: string | null;
  hidden_reason?: string | null;
};

type ProfileRow = {
  id: string;
  display_name: string;
  name_colour: string | null;
  bio: string;
  /**
   * An ISO 3166-1 alpha-2 code, or an empty string for no flag. Optional in the type for the same
   * reason `status` is: a database without `20260930000029_profile_country_flag.sql` has no such
   * column, and a select that named it would fail the whole read. A row that came back without one
   * reads as no country.
   */
  country_code?: string | null;
  /**
   * The owner's own one-liner. Optional in the type for the same reason `created_by` is optional on a
   * message row: a database without `20260930000026_profile_status.sql` has no such column, and a select
   * that named it would fail the whole read. A row that came back without one reads as unwritten.
   */
  status?: string | null;
  show_tags: boolean;
  show_profile_comments: boolean;
  show_avatar_comments: boolean;
  show_song_comments: boolean;
  /** 20261031130000_music_listens.sql; optional so a database without it reads as listening shown. */
  hide_listening?: boolean | null;
  /** Only with a session, like `country_code`. A visitor's read leaves them out, and gets no lamp anyway. */
  show_online?: boolean | null;
  room_chat_on_discuss?: boolean | null;
  show_name_to_visitors?: boolean | null;
  privacy_seen?: boolean | null;
  current_version_id: string | null;
  /**
   * The picture's crop (20261030120000_profile_avatar_crop.sql). Optional for the same reason
   * `status` is: a row from a database without that migration reads as the default crop.
   */
  avatar_crop?: boolean | null;
  avatar_crop_x?: number | null;
  avatar_crop_y?: number | null;
  current_song_version_id: string | null;
  /** 20261205115353_profile_pages.sql; optional so a database without it reads as default layout, no look, autoplay off. */
  profile_layout?: unknown;
  profile_look?: unknown;
  song_autoplay?: boolean | null;
  /** Only with a session, like `country_code`: a visitor's read leaves it out. */
  updated_at?: string | null;
  profile_avatar_versions?: VersionRow[] | null;
  profile_song_versions?: SongRow[] | null;
  profile_tags?: TagRow[] | null;
  profile_comments?: CommentRow[] | null;
};

type PresenceRow = {
  user_id: string;
  last_seen_at: string | null;
  is_online: boolean;
};

function toVersion(row: VersionRow): AvatarVersion {
  return {
    id: row.id,
    version: row.version,
    src: row.src,
    alt: row.alt,
    note: row.note,
    createdAt: row.created_at,
    ...(row.restored_from_version === null ? {} : { restoredFromVersion: row.restored_from_version }),
  };
}

function toSong(row: SongRow): SongVersion {
  return {
    id: row.id,
    version: row.version,
    src: row.src,
    title: row.title,
    credit: row.credit,
    note: row.note,
    createdAt: row.created_at,
    ...(row.restored_from_version === null ? {} : { restoredFromVersion: row.restored_from_version }),
  };
}

function toTag(row: TagRow): GivenTag {
  return {
    id: row.id,
    label: row.label,
    ...(row.colour === null ? {} : { colour: row.colour }),
    givenBy: { id: row.given_by, displayName: row.given_by_label },
    givenAt: row.given_at,
    hidden: row.hidden,
  };
}

function toProfile(row: ProfileRow): PublicProfile {
  const versions = (row.profile_avatar_versions ?? []).map(toVersion).sort((a, b) => a.version - b.version);
  const versionById = new Map(versions.map((version) => [version.id, version]));
  const songs = (row.profile_song_versions ?? []).map(toSong).sort((a, b) => a.version - b.version);
  const songById = new Map(songs.map((version) => [version.id, version]));

  return {
    userId: row.id,
    displayName: row.display_name.length > 0 ? shownName(row.display_name) : 'Anonymous',
    // Only a swatch hex is kept, exactly as the mock store does: a hand-edited
    // colour cannot smuggle an arbitrary hex onto a username.
    ...(row.name_colour !== null && isNameColour(row.name_colour) ? { nameColour: row.name_colour } : {}),
    bio: row.bio,
    // Through the list, so a row that was written before the flag existed - when this column held a
    // free-text place line - cannot put a sentence where a country goes.
    country: normalizeCountryCode(typeof row.country_code === 'string' ? row.country_code : ''),
    status: typeof row.status === 'string' ? row.status : '',
    avatar: { versions, currentVersionId: row.current_version_id },
    avatarCrop: normalizeAvatarCrop({ on: row.avatar_crop ?? undefined, x: row.avatar_crop_x ?? undefined, y: row.avatar_crop_y ?? undefined }),
    song: { versions: songs, currentVersionId: row.current_song_version_id },
    visibility: withVisibilityDefaults({
      showTags: row.show_tags,
      showProfileComments: row.show_profile_comments,
      showAvatarComments: row.show_avatar_comments,
      showSongComments: row.show_song_comments,
      showListening: row.hide_listening !== true,
      showOnline: row.show_online === true,
      // Only a signed-in read is granted it; anybody else reads the default.
      roomChatOnDiscuss: row.room_chat_on_discuss !== false,
      showNameToVisitors: row.show_name_to_visitors === true,
    }),
    tags: (row.profile_tags ?? []).map(toTag).sort((a, b) => Date.parse(a.givenAt) - Date.parse(b.givenAt)),
    comments: (row.profile_comments ?? [])
      .map((comment): ProfileComment => {
        const attached = comment.avatar_version_id === null ? undefined : versionById.get(comment.avatar_version_id);
        const attachedSong = comment.song_version_id === null ? undefined : songById.get(comment.song_version_id);

        return {
          id: comment.id,
          kind: comment.kind,
          author: { id: comment.author_id, displayName: comment.author_label },
          body: comment.body,
          createdAt: comment.created_at,
          ...(attached === undefined
            ? {}
            : { avatarVersionId: attached.id, avatarVersionNumber: attached.version }),
          ...(attachedSong === undefined
            ? {}
            : { songVersionId: attachedSong.id, songVersionNumber: attachedSong.version }),
          ...(comment.hidden_at == null ? {} : { hidden: { reason: comment.hidden_reason ?? '' } }),
          ...(comment.pinned === true ? { pinned: true } : {}),
          ...(comment.pinned_at === null || comment.pinned_at === undefined
            ? {}
            : { pinnedAt: comment.pinned_at }),
        };
      })
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
    updatedAt: row.updated_at ?? '',
    privacySeen: row.privacy_seen === true,
    // A layout the rules refuse reads as none: the page draws the default rather than a broken one.
    layout: storedLayout(row.profile_layout),
    look: typeof row.profile_look === 'object' && row.profile_look !== null && !Array.isArray(row.profile_look) ? (row.profile_look as ProfileLook) : null,
    songAutoplay: row.song_autoplay === true,
  };
}

function toPresence(row: PresenceRow): PresenceRecord {
  return {
    userId: row.user_id,
    lastSeenAt: row.last_seen_at ?? new Date().toISOString(),
    online: row.is_online,
  };
}

class SupabaseProfileRepository implements ProfileRepository {
  readonly source = 'supabase' as const;

  private client() {
    const client = getSupabaseBrowserClient();

    if (client === null) {
      throw new Error('Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
    }

    return client;
  }

  /** One shape of error reaches the UI, so a screen can print it as-is. */
  private fail(message: string | undefined): never {
    throw new Error((message ?? 'THE PROFILE STORE DID NOT ANSWER.').toUpperCase());
  }

  private async requireProfile(userId: string): Promise<PublicProfile> {
    const profile = await this.getProfile(userId);
    if (profile === null) this.fail('THAT PROFILE IS NOT THERE.');

    return profile;
  }

  /** What a profile read asks for: the same for one account and for several, so the two can never drift apart. */
  private async profileSelect(client: ReturnType<SupabaseProfileRepository['client']>): Promise<string> {
    const { data: session } = await client.auth.getSession();
    const columns = session.session === null ? PROFILE_COLUMNS_FOR_ANYONE : `${PROFILE_COLUMNS_FOR_ANYONE}, ${PROFILE_COLUMNS_WITH_A_SESSION}`;

    return `${columns}, ${PROFILE_CHILDREN}`;
  }

  async getProfile(userId: string): Promise<PublicProfile | null> {
    const client = this.client();
    const { data, error } = await client
      .from(PROFILES_TABLE)
      .select(await this.profileSelect(client))
      .eq('id', userId)
      .maybeSingle();

    if (error !== null) this.fail(error.message);

    return data === null ? null : toProfile(data as unknown as ProfileRow);
  }

  async getProfiles(userIds: readonly string[]): Promise<Map<string, PublicProfile | null>> {
    const ids = [...new Set(userIds)];
    const found = new Map<string, PublicProfile | null>(ids.map((id) => [id, null]));
    if (ids.length === 0) return found;

    const client = this.client();
    const { data, error } = await client
      .from(PROFILES_TABLE)
      .select(await this.profileSelect(client))
      .in('id', ids);

    if (error !== null) this.fail(error.message);

    for (const row of (data ?? []) as unknown as ProfileRow[]) {
      if (found.has(row.id)) found.set(row.id, toProfile(row));
    }

    return found;
  }

  /**
   * Writes the parts of the profile the patch names, and nothing else.
   *
   * `upsert` rather than `update`: an account that predates the new-user trigger
   * has no row yet, and the owner's write is the moment to make one - the same
   * thing the mock store does when it first writes to a user id.
   */
  async saveProfile(userId: string, patch: ProfilePatch): Promise<PublicProfile> {
    if (patch.bio !== undefined) {
      const problem = validateBio(patch.bio);
      if (problem !== undefined) throw new Error(problem);
    }

    if (patch.country !== undefined) {
      const problem = validateCountry(patch.country);
      if (problem !== undefined) throw new Error(problem);
    }

    if (patch.status !== undefined) {
      const problem = validateStatus(patch.status);
      if (problem !== undefined) throw new Error(problem);
    }

    if (patch.nameColour !== undefined) {
      const problem = validateNameColour(patch.nameColour);
      if (problem !== undefined) throw new Error(problem);
    }

    if (patch.layout !== undefined) {
      const problem = layoutSaveProblem(patch.layout);
      if (problem !== undefined) throw new Error(problem);
    }

    if (patch.look !== undefined) {
      const problem = lookSaveProblem(patch.look);
      if (problem !== undefined) throw new Error(problem);
    }

    const update: Record<string, unknown> = {};

    if (patch.displayName !== undefined && patch.displayName.trim().length > 0) {
      update.display_name = patch.displayName.trim();
    }
    if (patch.bio !== undefined) update.bio = patch.bio.trim();
    if (patch.country !== undefined) update.country_code = normalizeCountryCode(patch.country);
    if (patch.status !== undefined) update.status = patch.status.trim();
    // An empty string is a real choice: it means "back to the page's own black".
    if (patch.nameColour !== undefined) update.name_colour = patch.nameColour.length === 0 ? null : patch.nameColour;

    if (patch.visibility !== undefined) {
      // Merged onto what is stored, not onto the defaults: a patch that only
      // switches one thing on must not switch the other two off.
      const current = (await this.getProfile(userId))?.visibility;
      const visibility = withVisibilityDefaults({ ...current, ...patch.visibility });

      update.show_tags = visibility.showTags;
      update.show_profile_comments = visibility.showProfileComments;
      update.show_avatar_comments = visibility.showAvatarComments;
      update.show_song_comments = visibility.showSongComments;
      update.hide_listening = !visibility.showListening;
      update.show_online = visibility.showOnline;
      update.room_chat_on_discuss = visibility.roomChatOnDiscuss;
      // Only when it is the one being turned: another switch never writes it.
      if (patch.visibility.showNameToVisitors !== undefined) update.show_name_to_visitors = patch.visibility.showNameToVisitors === true;
    }

    if (patch.privacySeen !== undefined) update.privacy_seen = patch.privacySeen;
    // Only the clean copy is stored: the known fields of each block, nothing a request added.
    if (patch.layout !== undefined) update.profile_layout = storedLayout(patch.layout);
    if (patch.look !== undefined) update.profile_look = patch.look;
    if (patch.songAutoplay !== undefined) update.song_autoplay = patch.songAutoplay === true;

    if (patch.avatarCrop !== undefined) {
      // Merged onto what is stored, like visibility: dragging the square leaves the switch alone.
      const current = (await this.getProfile(userId))?.avatarCrop ?? DEFAULT_AVATAR_CROP;
      const crop = mergeAvatarCrop(current, patch.avatarCrop);

      update.avatar_crop = crop.on;
      update.avatar_crop_x = crop.x;
      update.avatar_crop_y = crop.y;
    }

    if (Object.keys(update).length > 0) {
      const { error } = await this.client()
        .from(PROFILES_TABLE)
        .upsert({ id: userId, ...update }, { onConflict: 'id' });

      if (error !== null) this.fail(error.message);
    }

    // The account list carries the name: the owner's own save must not leave the old one held (R1130-53).
    forgetAccountList();

    return this.requireProfile(userId);
  }

  /**
   * The picture on display, whoever filed it. A new drawing has its own middle, so the crop's square
   * goes back there; whether the crop is on stays as the owner left it.
   */
  private async setCurrentVersion(userId: string, versionId: string): Promise<void> {
    const { error } = await this.client()
      .from(PROFILES_TABLE)
      .upsert(
        { id: userId, current_version_id: versionId, avatar_crop_x: DEFAULT_AVATAR_CROP.x, avatar_crop_y: DEFAULT_AVATAR_CROP.y },
        { onConflict: 'id' },
      );

    if (error !== null) this.fail(error.message);
  }

  async addAvatarVersion(userId: string, input: AddAvatarVersionInput): Promise<PublicProfile> {
    const noteProblem = validateAvatarNote(input.note ?? '');
    if (noteProblem !== undefined) throw new Error(noteProblem);
    if (input.src.trim().length === 0) throw new Error('NO PICTURE WAS CHOSEN.');

    const { data, error } = await this.client()
      .from(VERSIONS_TABLE)
      .select('version')
      .eq('user_id', userId)
      .order('version', { ascending: false })
      .limit(1);

    if (error !== null) this.fail(error.message);

    const highest = (data ?? [])[0] as { version: number } | undefined;
    const version = (highest?.version ?? 0) + 1;

    const { data: inserted, error: insertError } = await this.client()
      .from(VERSIONS_TABLE)
      .insert({
        user_id: userId,
        version,
        src: input.src.trim(),
        alt: input.alt === undefined || input.alt.length === 0 ? `Profile picture v${version}` : input.alt,
        note: (input.note ?? '').trim(),
      })
      .select('id')
      .single();

    if (insertError !== null) this.fail(insertError.message);

    // A PICTURE FRAME's own picture goes into the history only: the main picture (and the lists that show it) stay.
    if (input.makeMain !== false) {
      await this.setCurrentVersion(userId, (inserted as { id: string }).id);
      // A new picture, or an old one restored (restoreAvatarVersion comes through here): nothing held may predate it.
      forgetAccountList();
    }

    return this.requireProfile(userId);
  }

  /** Restoring files a new version that copies the old drawing's file. */
  async restoreAvatarVersion(userId: string, versionId: string): Promise<PublicProfile> {
    const { data, error } = await this.client()
      .from(VERSIONS_TABLE)
      .select('*')
      .eq('id', versionId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error !== null) this.fail(error.message);
    if (data === null) throw new Error('THAT VERSION IS NOT IN THE HISTORY.');

    const previous = data as VersionRow;

    return this.addAvatarVersion(userId, {
      src: previous.src,
      alt: previous.alt,
      note: `RESTORED FROM V${previous.version}${previous.note.length === 0 ? '' : ` :: ${previous.note}`}`,
    });
  }

  /** The track on display, whoever filed it. */
  private async setCurrentSongVersion(userId: string, versionId: string): Promise<void> {
    const { error } = await this.client()
      .from(PROFILES_TABLE)
      .upsert({ id: userId, current_song_version_id: versionId }, { onConflict: 'id' });

    if (error !== null) this.fail(error.message);
  }

  async addSongVersion(userId: string, input: AddSongVersionInput): Promise<PublicProfile> {
    const titleProblem = validateSongTitle(input.title);
    if (titleProblem !== undefined) throw new Error(titleProblem);

    const creditProblem = validateSongCredit(input.credit ?? '');
    if (creditProblem !== undefined) throw new Error(creditProblem);

    const noteProblem = validateAvatarNote(input.note ?? '');
    if (noteProblem !== undefined) throw new Error(noteProblem);

    if (input.src.trim().length === 0) throw new Error('NO TRACK WAS CHOSEN.');

    const { data, error } = await this.client()
      .from(SONGS_TABLE)
      .select('version')
      .eq('user_id', userId)
      .order('version', { ascending: false })
      .limit(1);

    if (error !== null) this.fail(error.message);

    const highest = (data ?? [])[0] as { version: number } | undefined;
    const version = (highest?.version ?? 0) + 1;

    const { data: inserted, error: insertError } = await this.client()
      .from(SONGS_TABLE)
      .insert({
        user_id: userId,
        version,
        src: input.src.trim(),
        title: input.title.trim(),
        credit: (input.credit ?? '').trim(),
        note: (input.note ?? '').trim(),
      })
      .select('id')
      .single();

    if (insertError !== null) this.fail(insertError.message);

    await this.setCurrentSongVersion(userId, (inserted as { id: string }).id);

    return this.requireProfile(userId);
  }

  /** Restoring files a new version that copies the old track's file. */
  async restoreSongVersion(userId: string, versionId: string): Promise<PublicProfile> {
    const { data, error } = await this.client()
      .from(SONGS_TABLE)
      .select('*')
      .eq('id', versionId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error !== null) this.fail(error.message);
    if (data === null) throw new Error('THAT TRACK IS NOT IN THE HISTORY.');

    const previous = data as SongRow;

    return this.addSongVersion(userId, {
      src: previous.src,
      title: previous.title,
      credit: previous.credit,
      note: `RESTORED FROM V${previous.version}`,
    });
  }

  async giveTag(userId: string, input: GiveTagInput): Promise<PublicProfile> {
    const problem = validateTagLabel(input.label);
    if (problem !== undefined) throw new Error(problem);

    const { error } = await this.client()
      .from(TAGS_TABLE)
      .insert({
        user_id: userId,
        label: input.label.trim(),
        colour: input.colour ?? null,
        // A guest's tag is filed with no author and shown as Anonymous - the same
        // shape the board uses for a guest post.
        given_by: input.givenBy.id,
        given_by_label: input.givenBy.displayName.length > 0 ? input.givenBy.displayName : 'Anonymous',
        // The house account's tags arrive approved - the admin does not wait on
        // anybody - and everything else waits for the owner (see ./visibility.ts).
        hidden: !tagArrivesApproved(input.givenBy),
      });

    if (error !== null) this.fail(error.message);

    return this.requireProfile(userId);
  }

  async setTagVisibility(userId: string, tagId: string, hidden: boolean): Promise<PublicProfile> {
    const client = this.client();
    const { error } = await client.from(TAGS_TABLE).update({ hidden }).eq('id', tagId).eq('user_id', userId);
    if (error !== null) this.fail(error.message);

    // Approving a tag the owner gave themselves retires their other self-given ones:
    // a page may show exactly one of its own (see ./visibility.ts).
    if (!hidden) {
      const { data } = await client.from(TAGS_TABLE).select('id, given_by').eq('user_id', userId);

      for (const row of (data ?? []) as { id: string; given_by: string | null }[]) {
        if (row.id === tagId || row.given_by !== userId) continue;

        const { error: retireError } = await client
          .from(TAGS_TABLE)
          .update({ hidden: true })
          .eq('id', row.id)
          .eq('user_id', userId);

        if (retireError !== null) this.fail(retireError.message);
      }
    }

    return this.requireProfile(userId);
  }

  async removeTag(userId: string, tagId: string): Promise<PublicProfile> {
    const { error } = await this.client().from(TAGS_TABLE).delete().eq('id', tagId).eq('user_id', userId);
    if (error !== null) this.fail(error.message);

    return this.requireProfile(userId);
  }

  async addComment(userId: string, input: AddProfileCommentInput): Promise<PublicProfile> {
    const problem = validateProfileComment(input.body);
    if (problem !== undefined) throw new Error(problem);

    // A comment on the picture - or on the song beside it - is filed against a version:
    // the one the reader was looking at, or whichever is on display now.
    let versionId: string | null = null;
    let songVersionId: string | null = null;

    if (input.kind === 'avatar' || input.kind === 'song') {
      const profile = await this.getProfile(userId);

      if (input.kind === 'avatar') {
        versionId = input.avatarVersionId ?? profile?.avatar.currentVersionId ?? null;
      } else {
        songVersionId = input.songVersionId ?? profile?.song.currentVersionId ?? null;
      }
    }

    const { error } = await this.client()
      .from(COMMENTS_TABLE)
      .insert({
        user_id: userId,
        kind: input.kind,
        avatar_version_id: versionId,
        song_version_id: songVersionId,
        author_id: input.author.id,
        author_label: input.author.displayName.length > 0 ? input.author.displayName : 'Anonymous',
        body: input.body.trim(),
      });

    if (error !== null) this.fail(error.message);

    return this.requireProfile(userId);
  }

  /**
   * Every comment the store holds that this reader may see, newest first, with the page it was left
   * on (see ProfileRepository.listCommentFeed).
   *
   * Two reads rather than a join: the comments, then the pages they belong to. What comes back is
   * what the row-level policy allows - a comment is readable by the account whose page carries it,
   * by whoever wrote it, and otherwise when the page's own switch for that aspect is on - so the
   * board shows what the profile page would show a visitor and nothing wider. A third read, only
   * when a comment is attached to a picture, names the version so two drawings are two threads.
   */
  async listCommentFeed(limit = 200): Promise<ProfileCommentEntry[]> {
    // `*` rather than a column list, for the same reason the profile page reads its comments the
    // same way: a project that has not run the sections which added `pinned`, `pinned_at` or
    // `song_version_id` must still hand back the comments it does have, not an error about the ones
    // it does not. Every column below is therefore read as absent-able.
    const { data: commentRows, error } = await this.client()
      .from(COMMENTS_TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error !== null) this.fail(error.message);

    const rows = (commentRows ?? []) as (CommentRow & { user_id: string })[];
    const userIds = [...new Set(rows.map((row) => row.user_id))];

    if (userIds.length === 0) return [];

    const { data: pageRows, error: pageError } = await this.client()
      .from(PROFILES_TABLE)
      .select('id,display_name,show_profile_comments,show_avatar_comments,show_song_comments')
      .in('id', userIds);

    if (pageError !== null) this.fail(pageError.message);

    const pages = new Map((pageRows ?? []).map((row) => [row.id, row]));
    const versionIds = [
      ...new Set(rows.map((row) => row.avatar_version_id).filter((id): id is string => id != null)),
    ];
    const numbers = new Map<string, number>();

    if (versionIds.length > 0) {
      const { data: versionRows } = await this.client().from(VERSIONS_TABLE).select('id,version').in('id', versionIds);

      for (const version of versionRows ?? []) numbers.set(version.id, version.version);
    }

    return rows
      .filter((row) => {
        const page = pages.get(row.user_id);
        if (page === undefined) return false;

        // The same switches the profile page itself reads, per aspect.
        if (row.kind === 'avatar') return page.show_avatar_comments;
        if (row.kind === 'song') return page.show_song_comments;

        return page.show_profile_comments;
      })
      .map((row) => {
        const version = row.avatar_version_id == null ? undefined : numbers.get(row.avatar_version_id);

        return {
          comment: {
            id: row.id,
            kind: row.kind,
            author: { id: row.author_id, displayName: row.author_label },
            body: row.body,
            createdAt: row.created_at,
            ...(row.avatar_version_id == null
              ? {}
              : {
                  avatarVersionId: row.avatar_version_id,
                  ...(version === undefined ? {} : { avatarVersionNumber: version }),
                }),
            ...(row.song_version_id == null ? {} : { songVersionId: row.song_version_id }),
            ...(row.hidden_at == null ? {} : { hidden: { reason: row.hidden_reason ?? '' } }),
            ...(row.pinned === true ? { pinned: true } : {}),
            ...(row.pinned_at == null ? {} : { pinnedAt: row.pinned_at }),
          },
          userId: row.user_id,
          displayName: shownName(pages.get(row.user_id)?.display_name) ?? '',
        };
      });
  }

  /**
   * Pin, or unpin, a comment the page carries.
   *
   * One update, and only the two columns the pin owns: `pinned` and the moment it was taken. The
   * words stay as their author filed them - the database's guard trigger (section 19) refuses a
   * write from anybody but the author that touches anything else, so an owner can lift a remark
   * to the front of the feed without being able to rewrite it.
   *
   * No `kind` in the filter, deliberately: the feed carries the page's own comments and the
   * picture's and the track's, so any of the three can be pinned. `user_id` is still the
   * filter, so the owner can only pin a comment on their own page, and a filter that matches
   * nothing is an error rather than a silent success - the screen should say so rather than
   * pretend.
   */
  async setCommentPin(userId: string, commentId: string, pinned: boolean): Promise<PublicProfile> {
    const { data, error } = await this.client()
      .from(COMMENTS_TABLE)
      .update({ pinned, pinned_at: pinned ? new Date().toISOString() : null })
      .eq('id', commentId)
      .eq('user_id', userId)
      .select('id');

    if (error !== null) this.fail(error.message);
    if ((data ?? []).length === 0) throw new Error('THAT COMMENT IS NOT ON THIS PROFILE.');

    return this.requireProfile(userId);
  }

  /**
   * The heartbeat: this browser saying the account is still at the keyboard.
   *
   * The stamp is written from here rather than from SQL so the value that comes
   * back is the one that was stored; the row's own owner policy is what allows the
   * write at all.
   */
  async markSeen(userId: string): Promise<PresenceRecord> {
    const { data, error } = await this.client()
      .from(PRESENCE_TABLE)
      .upsert({ user_id: userId, last_seen_at: new Date().toISOString(), is_online: true }, { onConflict: 'user_id' })
      .select(PRESENCE_COLUMNS)
      .single();

    if (error !== null) this.fail(error.message);

    return toPresence(data as PresenceRow);
  }

  /**
   * The goodbye: the tab is closing, or the visitor signed out.
   *
   * `last_seen_at` keeps the moment they were last around - that is what turns the
   * dot yellow rather than red - and saying goodbye twice never pushes it forward.
   */
  async markOffline(userId: string): Promise<PresenceRecord> {
    const previous = await this.getPresence(userId);

    const { data, error } = await this.client()
      .from(PRESENCE_TABLE)
      .upsert(
        {
          user_id: userId,
          is_online: false,
          last_seen_at: previous === null || previous.online ? new Date().toISOString() : previous.lastSeenAt,
        },
        { onConflict: 'user_id' },
      )
      .select(PRESENCE_COLUMNS)
      .single();

    if (error !== null) this.fail(error.message);

    return toPresence(data as PresenceRow);
  }

  async getPresence(userId: string): Promise<PresenceRecord | null> {
    const { data, error } = await this.client()
      .from(PRESENCE_TABLE)
      .select(PRESENCE_COLUMNS)
      .eq('user_id', userId)
      .maybeSingle();

    if (error !== null) this.fail(error.message);

    return data === null ? null : toPresence(data as PresenceRow);
  }

  /**
   * No ids means everybody the table knows, which is what the directory wants. The hidden test accounts
   * are in it on purpose: this is every lamp by id (a test account's own lamp, a `?challenge=<id>` link),
   * and the lists of who is online are drawn from `listedAccounts` (app/lib/auth/hidden.ts), not from here.
   */
  async listPresence(userIds?: string[]): Promise<PresenceRecord[]> {
    const query = this.client().from(PRESENCE_TABLE).select(PRESENCE_COLUMNS);
    const { data, error } =
      userIds === undefined || userIds.length === 0 ? await query : await query.in('user_id', userIds);

    if (error !== null) this.fail(error.message);

    return ((data ?? []) as PresenceRow[]).map(toPresence);
  }

  /** One channel for the whole page; see the note at the top of this file. */
  subscribe(listener: (profile: PublicProfile) => void): () => void {
    profileListeners.add(listener);
    openProfileChannel(this);

    return () => {
      profileListeners.delete(listener);
      if (profileListeners.size === 0) closeProfileChannel();
    };
  }

  subscribePresence(listener: (records: PresenceRecord[]) => void): () => void {
    presenceListeners.add(listener);
    openPresenceChannel(this);

    return () => {
      presenceListeners.delete(listener);
      if (presenceListeners.size === 0) closePresenceChannel();
    };
  }

  subscribeLive(listener: (live: LivePresence | null) => void): () => void {
    liveListeners.add(listener);
    openLiveChannel();
    listener(liveSnapshot);

    return () => {
      liveListeners.delete(listener);
      if (liveListeners.size === 0) scheduleLiveClose();
    };
  }

  trackLive(userId: string, state: LiveState): void {
    liveTracked = { user_id: userId, state };
    openLiveChannel();
    if (liveJoined && liveChannel !== null) void liveChannel.track(liveTracked).catch(() => undefined);
  }

  untrackLive(): void {
    liveTracked = null;
    if (liveJoined && liveChannel !== null) void liveChannel.untrack().catch(() => undefined);
  }
}

// -----------------------------------------------------------------------------
// Realtime plumbing
// -----------------------------------------------------------------------------

/**
 * The listeners, and the one channel each family of events runs on.
 *
 * Keeping them out here rather than on the instance is what makes the channel
 * shared: the repository is a singleton, but a channel per `usePublicProfile`
 * would still be one per name on the page - and a board of forty posts reads
 * forty names.
 */
const profileListeners = new Set<(profile: PublicProfile) => void>();
const presenceListeners = new Set<(records: PresenceRecord[]) => void>();

let profileChannel: RealtimeChannel | null = null;
let presenceChannel: RealtimeChannel | null = null;

/** Which profile a change belongs to: the row itself, or the owner of a child row. */
function changedProfileId(table: string, payload: unknown): string | null {
  const change = payload as { old?: Record<string, unknown>; new?: Record<string, unknown> };
  const row = { ...(change.old ?? {}), ...(change.new ?? {}) };
  const candidate = table === PROFILES_TABLE ? row.id : (row.user_id ?? row.id);

  return typeof candidate === 'string' ? candidate : null;
}

function openProfileChannel(repository: SupabaseProfileRepository): void {
  if (profileChannel !== null) return;

  const client = getSupabaseBrowserClient();
  if (client === null) return;

  const respond = (table: string) => (payload: unknown) => {
    const id = changedProfileId(table, payload);
    if (id === null) return;

    void repository
      .getProfile(id)
      .then((profile) => {
        if (profile === null) return;
        for (const listener of profileListeners) listener(profile);
      })
      .catch(() => undefined);
  };

  profileChannel = client
    .channel('profile-directory')
    .on('postgres_changes', { event: '*', schema: 'public', table: PROFILES_TABLE }, respond(PROFILES_TABLE))
    .on('postgres_changes', { event: '*', schema: 'public', table: VERSIONS_TABLE }, respond(VERSIONS_TABLE))
    .on('postgres_changes', { event: '*', schema: 'public', table: SONGS_TABLE }, respond(SONGS_TABLE))
    .on('postgres_changes', { event: '*', schema: 'public', table: TAGS_TABLE }, respond(TAGS_TABLE))
    .on('postgres_changes', { event: '*', schema: 'public', table: COMMENTS_TABLE }, respond(COMMENTS_TABLE))
    .subscribe();
}

function closeProfileChannel(): void {
  const client = getSupabaseBrowserClient();
  if (client === null || profileChannel === null) return;

  void client.removeChannel(profileChannel);
  profileChannel = null;
}

function openPresenceChannel(repository: SupabaseProfileRepository): void {
  if (presenceChannel !== null) return;

  const client = getSupabaseBrowserClient();
  if (client === null) return;

  presenceChannel = client
    .channel('profile-presence')
    .on('postgres_changes', { event: '*', schema: 'public', table: PRESENCE_TABLE }, () => {
      // Changes a few seconds apart are read once (PERF): every signed-in tab stamps the table each minute, and each stamp
      // used to send every other signed-in tab to read the whole table at once.
      if (presenceReread !== null) return;
      presenceReread = setTimeout(() => {
        presenceReread = null;
        void repository
          .listPresence()
          .then((records) => {
            for (const listener of presenceListeners) listener(records);
          })
          .catch(() => undefined);
      }, PRESENCE_REREAD_MS);
    })
    .subscribe();
}

/** How long presence changes are gathered before the table is read again. */
const PRESENCE_REREAD_MS = 3000;
let presenceReread: ReturnType<typeof setTimeout> | null = null;

function closePresenceChannel(): void {
  const client = getSupabaseBrowserClient();
  if (client === null || presenceChannel === null) return;

  if (presenceReread !== null) clearTimeout(presenceReread);
  presenceReread = null;
  void client.removeChannel(presenceChannel);
  presenceChannel = null;
}

/**
 * The live room: one Realtime Presence channel for the whole site.
 *
 * Every signed-in tab joins it (`PresenceProvider` opens it only with a session), so every such tab hears who
 * comes and goes, and `track`s itself as `{ user_id, state }`. Realtime keeps one entry per tab and drops it the
 * moment that tab's connection closes (a dropped network takes the server's own timeout, about a minute),
 * which is what makes a closed tab's lamp turn red in a second or two rather than ageing out.
 *
 * The channel is private: the realtime.messages rules in 20261105124800_presence_table_and_private_wires.sql
 * let accounts in and nobody else. A rejoin after a dropped connection starts with nothing tracked, so the
 * tab says its state again on every SUBSCRIBED.
 */
const LIVE_TOPIC = 'site-presence';
/** A last listener leaving waits this long before closing, so a remount (Strict Mode) reuses it. */
const LIVE_CLOSE_DELAY_MS = 1000;

const liveListeners = new Set<(live: LivePresence | null) => void>();
let liveChannel: RealtimeChannel | null = null;
let liveJoined = false;
let liveSnapshot: LivePresence | null = null;
let liveTracked: { user_id: string; state: LiveState } | null = null;
let liveCloseTimer: ReturnType<typeof setTimeout> | null = null;

function emitLive(next: LivePresence | null): void {
  liveSnapshot = next;
  for (const listener of liveListeners) listener(next);
}

function isLiveState(value: unknown): value is LiveState {
  return value === 'active' || value === 'away';
}

function openLiveChannel(): void {
  if (liveCloseTimer !== null) {
    clearTimeout(liveCloseTimer);
    liveCloseTimer = null;
  }
  if (liveChannel !== null) return;

  const client = getSupabaseBrowserClient();
  if (client === null) return;

  const channel = client.channel(LIVE_TOPIC, { config: { private: true } });
  channel.on('presence', { event: 'sync' }, () => {
    if (channel !== liveChannel) return;
    const entries = Object.values(channel.presenceState())
      .flat()
      .flatMap((meta) => {
        const { user_id: userId, state } = meta as { user_id?: unknown; state?: unknown };
        return typeof userId === 'string' && isLiveState(state) ? [{ userId, state }] : [];
      });

    emitLive(mergeLiveStates(entries));
  });
  channel.subscribe((status) => {
    // A channel closed on its way out must not speak for the one that replaced it.
    if (channel !== liveChannel) return;
    if (status === 'SUBSCRIBED') {
      liveJoined = true;
      if (liveTracked !== null) void channel.track(liveTracked).catch(() => undefined);
      return;
    }

    // Timed out, errored or closed: the lamps fall back to the stored record until it rejoins.
    liveJoined = false;
    emitLive(null);
  });
  liveChannel = channel;
}

function scheduleLiveClose(): void {
  if (liveCloseTimer !== null) clearTimeout(liveCloseTimer);

  liveCloseTimer = setTimeout(() => {
    liveCloseTimer = null;
    const client = getSupabaseBrowserClient();
    if (client === null || liveChannel === null || liveListeners.size > 0) return;

    void client.removeChannel(liveChannel);
    liveChannel = null;
    liveJoined = false;
    liveSnapshot = null;
  }, LIVE_CLOSE_DELAY_MS);
}

let supabaseProfileRepository: SupabaseProfileRepository | null = null;

export function getSupabaseProfileRepository(): ProfileRepository {
  if (supabaseProfileRepository === null) supabaseProfileRepository = new SupabaseProfileRepository();

  return supabaseProfileRepository;
}
