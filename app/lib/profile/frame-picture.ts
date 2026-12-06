import { findOriginal, recordMedia } from '../media/upload';
import { recordUses } from '../media/uses';
import { AVATAR_BUCKET, uploadAvatarDrawing, validateAvatarFile } from './avatar-upload';
import type { ProfileRepository } from './types';

/** The note a frame's own picture is filed with, so its line in the PICTURE history says where it came from. */
export const FRAME_PICTURE_NOTE = 'FILED FOR A PICTURE FRAME';

/**
 * A PICTURE FRAME's own [ FILE A PICTURE ] (Luke, 2026-12-06, SPEC-profile-pages.md: "1a 2b").
 *
 * The same road as the customiser's PICTURE tab, and the same limits: the catalogue's rule first (the same drawing
 * already on the site is used where it is, SPEC-media-catalogue.md decision 4), else the same upload into the same
 * bucket under the owner's own folder, which the bucket's policies already guard. The picture is then filed into the
 * PICTURE history WITHOUT becoming the main picture (`makeMain: false`), and recorded in the catalogue like any other.
 *
 * Answers the filed version's id, for the frame to hold. Throws with words the editor's bar shows.
 */
export async function filePictureForFrame(input: { file: File; userId: string; name: string; repository: ProfileRepository; nextVersion: number }): Promise<string> {
  const problem = validateAvatarFile(input.file);
  if (problem !== undefined) throw new Error(problem);

  const { fingerprint, original } = await findOriginal('image', input.file);
  let src = original?.src;
  if (src === undefined) {
    const uploaded = await uploadAvatarDrawing({ file: input.file, userId: input.userId, version: input.nextVersion });
    if (!uploaded.ok) throw new Error(uploaded.error);
    src = uploaded.src;
  }

  const filed = await input.repository.addAvatarVersion(input.userId, { src, alt: `${input.name} picture`, note: FRAME_PICTURE_NOTE, makeMain: false });
  // The newest version is the one just filed: the history is append-only and numbered.
  const entry = filed.avatar.versions.reduce((newest, version) => (version.version > newest.version ? version : newest));

  const recorded =
    original ??
    (await recordMedia({
      kind: 'image',
      file: input.file,
      fingerprint,
      bucket: src.startsWith('/') ? '' : AVATAR_BUCKET,
      path: src,
      src,
      title: `${input.name.toUpperCase()} // PICTURE v${entry.version}`,
      credit: input.name,
      uploader: { id: input.userId, displayName: input.name },
    }));
  if (recorded !== null && recorded.source !== 'sheet') {
    recordUses(
      [recorded],
      { useKind: 'profile_picture', useId: `${input.userId}:v${entry.version}`, href: `/profile/${encodeURIComponent(input.userId)}`, label: `${input.name.toUpperCase()}'S PROFILE PICTURE`, addedBy: input.userId },
      { mediaId: recorded.id },
    );
  }

  return entry.id;
}
