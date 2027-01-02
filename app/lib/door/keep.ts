import { getProfileRepository } from '../profile/repository';
import { DEFAULT_AVATAR_SRC, MAX_AVATAR_BYTES } from '../profile/avatar-catalogue';
import { uploadAvatarDrawing } from '../profile/avatar-upload';
import { NAME_COLOURS } from '../profile/name-colours';
import { MAX_SONG_CREDIT_LENGTH, MAX_SONG_TITLE_LENGTH, type PublicProfile } from '../profile/types';
import { currentAvatarVersion, currentSongVersion } from '../profile/visibility';
import { chatImageUrl } from '../watch/chat-images';
import { DYES, dyeFor, type Me, type Picture, type Song } from './try-store';

/** What was chosen at the door, kept on the profile as the site keeps everything there: a picture and a song are each a new version. */

/** A door's colour and the colour a name can have on the site: one for one, each the nearest of its kind. */
const COLOUR_OF: Record<(typeof DYES)[number], string> = { daffodil: 'daffodil', 'brilliant-pink': 'brilliant-pink', emerald: 'emerald', tangerine: 'orange', 'light-blue': 'sky', candy: 'orchid', flavine: 'flavine', 'light-red': 'red', mint: 'green', cyan: 'teal', peach: 'brown', white: 'black' };
/** The names' colours that are no door's own. */
const NEAR: Record<string, (typeof DYES)[number]> = { nigrosine: 'flavine', 'royal-blue': 'daffodil', rose: 'light-red', gold: 'daffodil', violet: 'candy' };
export const colourOfDye = (dye: string): string => NAME_COLOURS.find((each) => each.id === COLOUR_OF[dye as keyof typeof COLOUR_OF])?.hex ?? '';
export function dyeOfColour(hex: string | undefined, name: string): string {
  const id = NAME_COLOURS.find((each) => each.hex === hex)?.id;
  return id === undefined ? dyeFor(name) : (DYES.find((dye) => COLOUR_OF[dye] === id) ?? NEAR[id] ?? dyeFor(name));
}

/** A profile as the door draws a person. */
export function meOf(profile: PublicProfile, name: string): Me {
  const face = currentAvatarVersion(profile)?.src;
  const song = currentSongVersion(profile);
  return {
    name,
    dye: dyeOfColour(profile.nameColour, name),
    picture: face === undefined || face === DEFAULT_AVATAR_SRC ? null : { src: face, small: face, moves: /\.gif$/i.test(face), title: '', by: '' },
    words: profile.status,
    song: song === undefined ? null : { title: song.title || 'A song', credit: song.credit, cover: null, hear: song.src },
    kept: true,
  };
}

const KINDS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
/** The picture itself, to keep here. One from GIPHY stays where it is, as in the chats: its makers ask for that. */
export async function copyOf(picture: Picture): Promise<File | null> {
  if (chatImageUrl(picture.src) !== null) return null;
  const answer = await fetch(picture.src, { signal: AbortSignal.timeout(20000) }).catch(() => null);
  const body = answer?.ok === true ? await answer.blob() : null;
  return body !== null && KINDS.includes(body.type) && body.size <= MAX_AVATAR_BYTES ? new File([body], 'face', { type: body.type }) : null;
}

export async function keepPicture(userId: string, picture: Picture, versions: number): Promise<void> {
  const repository = getProfileRepository();
  const note = [picture.title, picture.by].filter((each) => each !== '').join(', ').slice(0, 120);
  // One that is the site's already (put back by UNDO) needs no second copy.
  const here = picture.src.startsWith('/assets/') || /\/storage\/v1\/object\/public\/avatars\//.test(picture.src) || chatImageUrl(picture.src) !== null;
  let src = picture.src;
  if (!here) {
    const file = await copyOf(picture);
    if (file === null) throw new Error('That picture did not come. Take another.');
    const sent = await uploadAvatarDrawing({ file, userId, version: versions + 1 });
    if (!sent.ok) throw new Error(sent.error);
    src = sent.src;
  }
  await repository.addAvatarVersion(userId, { src, note });
}

export async function keepSong(userId: string, song: Song): Promise<void> {
  if (song.hear === null) throw new Error('That song has no sound. Take another.');
  await getProfileRepository().addSongVersion(userId, { src: song.hear, title: song.title.slice(0, MAX_SONG_TITLE_LENGTH), credit: song.credit.slice(0, MAX_SONG_CREDIT_LENGTH) });
}

const NEW_FOR_MS = 15 * 60 * 1000;
/**
 * Whether this account was made just now by this walk. Somebody who has an account already and came by the new people's way (the same
 * Google account), or whose lost account came back to them, keeps everything they have.
 */
export const isNew = (createdAt: string, profile: PublicProfile, at = Date.now()): boolean =>
  at - Date.parse(createdAt) < NEW_FOR_MS && profile.avatar.versions.length === 0 && profile.song.versions.length === 0 && profile.tags.some((tag) => tag.label === 'NEW HERE');
