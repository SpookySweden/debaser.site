'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { MUSIC_BUCKET } from '../lib/audio/catalogue';
import { useCatalogue } from '../lib/media/catalogue';
import { findOriginal, recordMedia, type MediaFingerprint } from '../lib/media/upload';
import { itemForSrc, pictureTiles, recordUses } from '../lib/media/uses';
import { AVATAR_BUCKET, uploadAvatarDrawing } from '../lib/profile/avatar-upload';
import { uploadSongFile } from '../lib/profile/song-upload';
import { profileNameColour } from '../lib/profile/name-colours';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import type { StoredProfileLook } from '../lib/profile/look';
import ProfileLookTab from './ProfileLookTab';
import { PLATE_MAIN } from '../lib/ui/controls';
import { validateBio, validateCountry, validateSongCredit, validateSongTitle, validateStatus } from '../lib/profile/visibility';
import {
  figureIsUnsaved,
  lookIsUnsaved,
  unsavedChanges,
  type UnsavedChange,
} from '../lib/profile/unsaved-changes';
import { useBenchFigure, useCharacterStore, useKeptFigure } from '../lib/character/store';
import { NEUTRAL_NAME } from '../lib/auth/neutral-name';
import { validateDisplayName } from '../lib/auth/validation';
import { useAuth } from './AuthProvider';
import NameColourWindow from './NameColourWindow';
import PopoutWindow from './PopoutWindow';
import UnsavedPrompt from './UnsavedPrompt';
import { ProfileIdentityTab } from './ProfileCustomiserOptionsTabs';
import PrivacySwitches from './PrivacySwitches';
import ProfileCustomiserPictureTab from './ProfileCustomiserPictureTab';
import ProfileCustomiserSongTab from './ProfileCustomiserSongTab';
import { ProfileTagsTab } from './ProfileCustomiserTagsTab';
import CharacterEditorPanel from './CharacterEditorPanel';
import { explain, NOTE, type Explanation } from '../lib/ui/explain';
import { isPhonePath } from '../lib/phone/paths';

type TabKey = 'profile' | 'character' | 'look' | 'privacy';

/** What the reader asked for that could lose unsaved work: shut the window, change tab, or go to the profile. */
type Intent = { kind: 'close' } | { kind: 'tab'; tab: TabKey } | { kind: 'view' };

/** What each tab holds, for the EXPLAIN box. */
const TAB_WORDS: Record<TabKey, Explanation> = {
  profile: { what: 'Shows the PROFILE tab: your picture, your track, your name, bio, country, status and name colour, and the tags people gave you.', why: 'What visitors see on your page.' },
  character: { what: 'Shows the CHAR tab: build characters, and pick which one lives on your profile and its mood.', why: 'The character also walks with you as your companion, if that is on.' },
  look: { what: 'Shows the LOOK tab: the theme, material and background your profile shows its visitors.', why: 'Visitors who choose THEIR LOOK see your page in it; your own settings stay yours.' },
  privacy: { what: 'Shows the PRIVACY tab: the switches for what other people may see of you.', why: 'Each switch saves the moment you press it.' },
};

const TABS: { key: TabKey; label: string }[] = [
  { key: 'profile', label: '[ PROFILE ]' },
  // Between the two, because it is the middle thing: the page gets dressed first, the switches at the end are
  // about who may look, and the figure is neither - it is something built rather than described.
  { key: 'character', label: '[ CHAR 🐰 ]' },
  // The page's look: dressing the page, so before the switches about who may look (SPEC-profile-pages.md, part 2).
  { key: 'look', label: '[ LOOK ]' },
  { key: 'privacy', label: '[ PRIVACY ]' },
];

/**
 * A heading inside the merged tab.
 *
 * The three panels that used to be three tabs still read as three things, without
 * the reader having to click between them to see the page they are dressing.
 *
 * `text-ink-bar`, not `text-paper`: the bar is Nigrosine here and Black in the dark theme, so its ink
 * cannot be a token that moves with the field - `paper` was White on Nigrosine (17.83:1) in one theme
 * and Nigrosine on Black (1.18:1) in the other. `Temp/check-themes.cjs` reads this literal's pair, and
 * that is what found it.
 */
const PANEL_BAR = 'bg-ena-deep px-2 py-1 text-label font-bold text-ink-bar';

function PanelHeading({ children, tip }: { children: React.ReactNode; tip?: string }) {
  return (
    <p title={tip} className={PANEL_BAR}>
      {children}
    </p>
  );
}

/**
 * A heading whose explanation folds open from its own bar.
 *
 * The `[ ? ]` used to sit alone on a line under the heading, which made the section look emptier than it was. Now
 * the whole bar is the fold's switch, with the `[ ? ]` at its right end in the bar's own ink (the accent ink would
 * not hold its contrast on this band in every theme), and the words open underneath it like `InfoFold`'s.
 */
function PanelHeadingWithHelp({ title, topic, children }: { title: string; topic: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary
        aria-label={`${title}: about ${topic}`}
        className={`${PANEL_BAR} flex cursor-pointer items-center justify-between focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring`}
      >
        <span>{title}</span>
        <span aria-hidden="true">
          <span className="group-open:hidden">[ ? ]</span>
          <span className="hidden group-open:inline">[ × ]</span>
        </span>
      </summary>
      <div className="mt-1 px-3 text-label text-ink-quiet">{children}</div>
    </details>
  );
}

/** How long `SAVED` stays in the foot after a save: long enough to read, then out of the way. */
const SAVED_FLASH_MS = 2000;

type ProfileCustomiserWindowProps = {
  userId: string;
  /** Called when the window is closed (ESC, the title bar, or a click behind it). */
  onClose: () => void;
  /** The tab it opens on (MAKE YOURS beside your name opens the workbench); one the layout doesn't offer falls back. */
  startTab?: TabKey;
};

/**
 * The customisation console for the public face of an account.
 *
 * Opened as a self-contained pop-up from the account page ("[ EDIT PROFILE ]"),
 * which is the only way in: the console is a window, not a page.
 * Nothing here writes to the board: it only styles the profile page visitors
 * reach from a username or a picture.
 */
export default function ProfileCustomiserWindow({ userId, onClose, startTab }: ProfileCustomiserWindowProps) {
  const { profile, repository, refresh } = usePublicProfile(userId);
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // On the phone layout the workbench is not offered: it needs a mouse and the window's whole width, and a sideways
  // phone editor is for later (Luke, 2026-12-04: "Full sideways editor, later"). The desktop is unchanged.
  const onPhone = isPhonePath(pathname);
  const shownTabs = onPhone ? TABS.filter((entry) => entry.key !== 'character' && entry.key !== 'look') : TABS;
  const profileHref = `/profile/${encodeURIComponent(userId)}`;

  const [tab, setTab] = useState<TabKey>(() =>
    startTab !== undefined && shownTabs.some((entry) => entry.key === startTab) ? startTab : 'profile',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /**
   * Counts saves while `SAVED` is showing; 0 means nothing to show. A counter rather than a flag, so a
   * second save inside the two seconds restarts the clock instead of being swallowed by the first.
   */
  const [savedTick, setSavedTick] = useState(0);

  useEffect(() => {
    if (savedTick === 0) return;
    const timer = window.setTimeout(() => setSavedTick(0), SAVED_FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [savedTick]);

  // Picture drafts.
  const [pendingSrc, setPendingSrc] = useState<string | null>(null);
  /** The fingerprint of a drawing just uploaded, so filing it as a version can record it. */
  const [pendingUpload, setPendingUpload] = useState<{ file: File; fingerprint: MediaFingerprint } | null>(null);
  const [pendingSongUpload, setPendingSongUpload] = useState<{ file: File; fingerprint: MediaFingerprint } | null>(null);
  // The catalogue: what the picture tab offers beside the sheets, and where an upload is recorded.
  const catalogue = useCatalogue();
  const cataloguePictures = useMemo(
    () => pictureTiles(catalogue.items).filter((tile) => tile.preview.width > 0 && Math.abs(tile.preview.width / tile.preview.height - 1) <= 0.1),
    [catalogue.items],
  );
  const [note, setNote] = useState('');
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  // Track drafts: the same shape as the picture's, one shelf over.
  const [songSrc, setSongSrc] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState('');
  const [songCredit, setSongCredit] = useState('');
  const [songNote, setSongNote] = useState('');
  const [songMessage, setSongMessage] = useState<string | null>(null);

  // Text drafts: null means "show what is stored". The privacy switches keep no draft: each saves as it is pressed.
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [countryDraft, setCountryDraft] = useState<string | null>(null);
  const [statusDraft, setStatusDraft] = useState<string | null>(null);
  const [nameColourDraft, setNameColourDraft] = useState<string | null>(null);
  // The LOOK tab's draft: null means "show what is stored" (or what the owner wears, when nothing is).
  const [lookDraft, setLookDraft] = useState<StoredProfileLook | null>(null);
  const [colourOpen, setColourOpen] = useState(false);

  /** Back to the key that opened it, so a keyboard reader carries on from where they were. */
  function closeColourWindow() {
    setColourOpen(false);
    window.requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-change-colour]')?.focus());
  }


  /**
   * What the reader asked for, held while the prompt is up.
   *
   * **The intent is stored, not re-derived when the prompt is answered.** A reader can press "switch tab", think
   * about it, and the `onStay` handler has to put them back where they were - so the tab they were *leaving* is
   * what has to be remembered, and `pendingIntent` carries both which action and where it was going.
   */
  const [pendingIntent, setPendingIntent] = useState<Intent | null>(null);

  /**
   * Everything unsaved, in tab order, recomputed on every render from the drafts.
   *
   * **Derived, never stored.** There is no `hasUnsavedChanges` flag to fall out of step with the drafts, for the
   * reason `interactionMode` is derived in the character store: two stored facts can disagree and one derived
   * fact cannot. The cost is a comparison over nine fields on each render, which is not a cost.
   *
   * **The two figure fingerprints are read here for the same reason**, and they are the fix for two bugs: the
   * character entry used to be a `figureTouched` boolean the panel latched on any skeleton change, so throwing
   * changes away - which *is* a skeleton change - re-marked the figure as edited and the prompt named it again
   * at once. A comparison has no such state to corrupt: if the bench equals what was kept, nothing is at risk.
   */
  const benchFigure = useBenchFigure();
  const keptFigure = useKeptFigure();

  // A colour since taken off the swatch counts as none, as it does everywhere a name is drawn: kept in the
  // form, it would be sent back with every save and refused, so that account could save nothing at all.
  const storedNameColour = profileNameColour(profile) ?? '';
  const stored = {
    displayName: profile.displayName,
    bio: profile.bio,
    country: profile.country,
    status: profile.status,
    nameColour: storedNameColour,
  };
  const textDrafts = { name: nameDraft, bio: bioDraft, country: countryDraft, status: statusDraft, nameColour: nameColourDraft };

  // What `[ SAVE ]` would keep. A picture or track waiting to be filed isn't: each has its own key.
  const aboutChanged = unsavedChanges(stored, { ...textDrafts, pendingPicture: null, pendingSong: null }).length > 0;

  const unsaved: UnsavedChange[] = [
    ...unsavedChanges(stored, { ...textDrafts, pendingPicture: pendingSrc, pendingSong: songSrc }),
    ...(() => {
      // The figure, compared with what was kept - the same model as every field above it, rather than a latch.
      const change = figureIsUnsaved({ bench: benchFigure, kept: keptFigure });
      return change === null ? [] : [change];
    })(),
    ...(() => {
      const change = lookIsUnsaved(profile.look ?? null, lookDraft);
      return change === null ? [] : [change];
    })(),
  ];

  const name = nameDraft ?? profile.displayName;
  const bio = bioDraft ?? profile.bio;
  const country = countryDraft ?? profile.country;
  const status = statusDraft ?? profile.status;
  // Empty means the default: usernames are drawn in the page's own black.
  const nameColour = nameColourDraft ?? storedNameColour;
  const bioProblem = validateBio(bio);
  const countryProblem = validateCountry(country);
  const statusProblem = validateStatus(status);
  // The account refuses some names. Asked before anything is written, or the profile takes a name the account won't.
  // Somebody who has not chosen a name yet does not choose one by saving something else.
  const nameToKeep = name.trim().length > 0 && name !== auth.user?.displayName && (nameDraft !== null || auth.user?.displayName !== NEUTRAL_NAME);
  const accountNameProblem = nameToKeep ? validateDisplayName(name) : undefined;

  /**
   * Every save goes through here: on success the foot says `SAVED` for a moment, and on failure the
   * problem stays on screen until the next try. There is no standing status line any more
   * (SPEC-efficiency.md, 2026-10-23) - a save that worked has nothing more to say than that.
   * Answers whether it worked.
   */
  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);

    try {
      await action();
      // Re-read the row into the tab's shared copy, so this window, the profile and the account page
      // all show the save at once. Waiting for Realtime left a new track invisible until a reload: the
      // song table is not on the feed, and the feed's own echo of the profile row can miss.
      await refresh();
      setSavedTick((tick) => tick + 1);
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'UNKNOWN ERROR');
      return false;
    } finally {
      setBusy(false);
    }
  }

  /**
   * Ask before doing something that would lose unsaved work, and do it straight away if there is none.
   *
   * **One gate for both exits**, because "close" and "switch tab" have identical rules and writing the check twice
   * is how the second one comes to disagree with the first. The caller says what it wants; this decides whether the
   * reader has to be asked.
   *
   * **A tab press for the tab already showing is not a change of tab**, so it never prompts - a reader pressing the
   * current tab is either checking which one they are on or missing the one beside it, and a warning for that would
   * be noise.
   */
  function guard(intent: Intent) {
    if (intent.kind === 'tab' && intent.tab === tab) return;
    if (unsaved.length === 0) {
      finish(intent);
      return;
    }

    setPendingIntent(intent);
  }

  /** Carry out what was asked, once it is safe to. */
  function finish(intent: Intent) {
    setPendingIntent(null);

    if (intent.kind === 'close') {
      onClose();
      return;
    }

    // Already on the profile (the key on its own title line opened this): closing is the whole trip.
    if (intent.kind === 'view') {
      onClose();
      if (pathname !== profileHref) router.push(profileHref);
      return;
    }

    setTab(intent.tab);
  }

  /**
   * Throw every draft away, and put the workbench back where it was kept.
   *
   * **This is what `[ DISCARD ]` promises, and it was a lie until this existed.** The prompt said the work
   * would be lost, the reader agreed, and `finish()` merely cleared the prompt and carried on with the drafts
   * intact - so the one control whose entire purpose is to discard discarded nothing. A confirmation dialogue that
   * does not do what it says is worse than no dialogue, because it teaches the reader that the words on the
   * buttons are decoration.
   *
   * **Every field, not just the ones the prompt happened to list.** The prompt lists what `unsavedChanges` found,
   * and that function is deliberately conservative - it ignores a draft that matches what is stored. So a reader
   * who typed their old bio back would be shown one fewer row than there are drafts. Discarding resets all of them
   * regardless, because "throw away my changes" means the drafts, not the rows in a list.
   *
   * **The figure goes back to exactly the one last kept**, not to the blob the editor opens on: if a saved character
   * was loaded and then edited, throwing the edits away has to put the *saved* figure back. The store holds that
   * figure (`keptFigure`), so it is restored here, directly. It used to be signalled to the character panel with a
   * counter - which only worked while the CHAR tab was showing. Discarding on the way to another tab left the bench
   * edited, and the prompt came back the moment the reader returned.
   */
  function discardEverything() {
    setNameDraft(null);
    setBioDraft(null);
    setCountryDraft(null);
    setStatusDraft(null);
    setNameColourDraft(null);
    setLookDraft(null);

    // The uploads, both halves: the file that was staged and the note written about it.
    setPendingSrc(null);
    setNote('');
    setUploadMessage(null);
    setSongSrc(null);
    setSongTitle('');
    setSongCredit('');
    setSongNote('');
    setSongMessage(null);

    useCharacterStore.getState().revert();

    setError(null);
  }

  /**
   * Save whatever the prompt can save, then continue.
   *
   * **Only the identity and privacy drafts, and only when they are valid.** The picture and track are *uploaded*
   * rather than saved - the file is already somewhere and filing it is a separate press on a separate tab - so
   * "save what can be saved" cannot silently file them. A save that does not happen, refused or failed, leaves the
   * window open with the edits in it: the prompt goes, so the reason can be read, and nothing is carried out.
   */
  async function saveThenFinish() {
    const intent = pendingIntent;
    if (intent === null) return;

    const invalid = bioProblem ?? countryProblem ?? statusProblem ?? accountNameProblem;
    if (invalid !== undefined) {
      setPendingIntent(null);
      setError(`NOT SAVED. ${invalid}`);
      return;
    }

    const profileChanges = unsaved.filter((change) => change.tab === 'profile');
    const lookChanged = unsaved.some((change) => change.tab === 'look');

    const saved = await run(async () => {
      if (profileChanges.length > 0) {
        await repository.saveProfile(userId, { ...(nameDraft === null ? {} : { displayName: name }), bio, country, status, nameColour });

        if (nameToKeep) {
          const result = await auth.updateDisplayName(name);
          if (!result.ok) throw new Error(result.error);
        }

        setNameDraft(null);
        setBioDraft(null);
        setCountryDraft(null);
        setStatusDraft(null);
        setNameColourDraft(null);
      }
      if (lookChanged && lookDraft !== null) {
        await repository.saveProfile(userId, { look: lookDraft });
        setLookDraft(null);
      }
    });

    if (!saved) {
      setPendingIntent(null);
      setError((why) => `NOT SAVED. ${why ?? ''}`);
      return;
    }

    finish(intent);
  }

  async function handleUpload(file: File) {
    setUploadMessage(null);
    setError(null);

    setBusy(true);

    try {
      // The catalogue's rule first (SPEC-media-catalogue.md, decision 4): the same drawing already
      // filed anywhere on the site is the same file, so its address is used and nothing is uploaded.
      const { fingerprint, original } = await findOriginal('image', file);
      if (original !== null) {
        setPendingSrc(original.src);
        setPendingUpload(null);
        setUploadMessage(`ALREADY ON THE SITE AS "${original.title}". NOT FILED YET.`);
        return;
      }

      // Which store it lands in is the upload module's business: Supabase Storage
      // when profiles live there, the project's own assets folder otherwise.
      const result = await uploadAvatarDrawing({
        file,
        userId,
        version: profile.avatar.versions.length + 1,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setPendingSrc(result.src);
      setPendingUpload({ file, fingerprint });
      setUploadMessage(`${result.note} NOT FILED YET.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleFileVersion() {
    if (pendingSrc === null) return;

    await run(async () => {
      await repository.addAvatarVersion(userId, {
        src: pendingSrc,
        note,
        alt: `${name} profile picture`,
      });

      // Recorded in the catalogue as a picture of this account's, with the page as its use. A
      // drawing picked from the catalogue (or a sheet) already has its row; only the use is new.
      const recorded =
        pendingUpload === null
          ? (itemForSrc(catalogue.items, pendingSrc) ?? null)
          : await recordMedia({
              kind: 'image',
              file: pendingUpload.file,
              fingerprint: pendingUpload.fingerprint,
              bucket: pendingSrc.startsWith('/') ? '' : AVATAR_BUCKET,
              path: pendingSrc,
              src: pendingSrc,
              title: `${name.toUpperCase()} // PICTURE v${profile.avatar.versions.length + 1}`,
              credit: name,
              uploader: { id: userId, displayName: name },
            });
      if (recorded !== null && recorded.source !== 'sheet') {
        recordUses([recorded], { useKind: 'profile_picture', useId: `${userId}:v${profile.avatar.versions.length + 1}`, href: `/profile/${encodeURIComponent(userId)}`, label: `${name.toUpperCase()}'S PROFILE PICTURE`, addedBy: userId }, { mediaId: recorded.id });
      }

      setPendingSrc(null);
      setPendingUpload(null);
      setNote('');
    });
  }

  /**
   * Files the track: the audio is uploaded (Supabase Storage, or the project's own
   * assets folder through the mock route), then the version is written. The upload
   * happens on choosing the file rather than on filing it, so the version number in
   * the file name is the one it will be filed as.
   */
  async function handleSongUpload(file: File) {
    setSongMessage(null);
    setError(null);

    setBusy(true);

    try {
      // The same bytes already on the shelf or in the catalogue: the original plays from here too.
      const { fingerprint, original } = await findOriginal('audio', file);
      if (original !== null) {
        setSongSrc(original.src);
        setPendingSongUpload(null);
        if (songTitle.trim().length === 0) setSongTitle(original.title);
        if (songCredit.trim().length === 0) setSongCredit(original.credit);
        setSongMessage(`ALREADY ON THE SITE AS "${original.title}". NOT FILED YET.`);
        return;
      }

      const result = await uploadSongFile({ file, userId, version: profile.song.versions.length + 1 });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setPendingSongUpload({ file, fingerprint });
      setSongSrc(result.src);
      if (songTitle.trim().length === 0) setSongTitle(file.name.replace(/\.[a-z0-9]+$/i, '').toUpperCase());
      setSongMessage(`${result.note} NOT FILED YET.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleFileSongVersion() {
    if (songSrc === null) return;

    const titleProblem = validateSongTitle(songTitle);
    if (titleProblem !== undefined) {
      setError(titleProblem);
      return;
    }

    const creditProblem = validateSongCredit(songCredit);
    if (creditProblem !== undefined) {
      setError(creditProblem);
      return;
    }

    await run(async () => {
      await repository.addSongVersion(userId, {
        src: songSrc,
        title: songTitle,
        credit: songCredit,
        note: songNote,
      });

      const recorded =
        pendingSongUpload === null
          ? (itemForSrc(catalogue.items, songSrc) ?? null)
          : await recordMedia({
              kind: 'audio',
              file: pendingSongUpload.file,
              fingerprint: pendingSongUpload.fingerprint,
              bucket: songSrc.startsWith('/') ? '' : MUSIC_BUCKET,
              path: songSrc,
              src: songSrc,
              title: songTitle,
              credit: songCredit,
              uploader: { id: userId, displayName: name },
            });
      if (recorded !== null) {
        recordUses([recorded], { useKind: 'profile_song', useId: `${userId}:v${profile.song.versions.length + 1}`, href: `/profile/${encodeURIComponent(userId)}`, label: `${name.toUpperCase()}'S PROFILE TRACK`, addedBy: userId }, { mediaId: recorded.id });
      }

      setSongSrc(null);
      setPendingSongUpload(null);
      setSongTitle('');
      setSongCredit('');
      setSongNote('');
      setSongMessage(null);
    });
  }

  async function handleSaveIdentity() {
    if (bioProblem !== undefined) {
      setError(bioProblem);
      return;
    }

    if (countryProblem !== undefined) {
      setError(countryProblem);
      return;
    }

    if (statusProblem !== undefined) {
      setError(statusProblem);
      return;
    }

    if (accountNameProblem !== undefined) {
      setError(accountNameProblem);
      return;
    }

    await run(async () => {
      await repository.saveProfile(userId, { ...(nameDraft === null ? {} : { displayName: name }), bio, country, status, nameColour });

      // The public name and the account name stay in step, so posts and the
      // profile page never disagree about who wrote something.
      if (nameToKeep) {
        const result = await auth.updateDisplayName(name);
        if (!result.ok) throw new Error(result.error);
      }

      setNameDraft(null);
      setBioDraft(null);
      setCountryDraft(null);
      setStatusDraft(null);
      setNameColourDraft(null);
    });
  }

  async function handleSetAllHidden(hidden: boolean) {
    await run(async () => {
      for (const tag of profile.tags) await repository.setTagVisibility(userId, tag.id, hidden);
    });
  }

  const panel = (
    <div className="space-y-3 text-ink">
      <div className="flex flex-wrap gap-1">
        {shownTabs.map((entry) => (
          <button
            key={entry.key}
            type="button"
            onClick={() => guard({ kind: 'tab', tab: entry.key })}
            {...explain(TAB_WORDS[entry.key].what, TAB_WORDS[entry.key].why, NOTE.asks)}
            className={`cursor-pointer px-3 py-1 text-key max-sm:min-h-tap ${
              tab === entry.key ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      {onPhone ? (
        <p className="text-label text-ink" data-phone-char-desktop>
          Your character (CHAR) is built on the desktop site: DESKTOP on the top line takes you there.
        </p>
      ) : null}

      {/* The tab that dresses the page: the name and bio, then the picture and track, then the
          tags other people gave. They were three tabs; seeing them together is what
          makes the page they add up to visible while you work on it. */}
      {tab === 'profile' ? (
        <div className="space-y-3">
          <PanelHeading>ABOUT</PanelHeading>
          <ProfileIdentityTab
            profile={profile}
            name={name}
            bio={bio}
            country={country}
            status={status}
            nameColour={nameColour}
            onNameChange={setNameDraft}
            onBioChange={setBioDraft}
            onCountryChange={setCountryDraft}
            onStatusChange={setStatusDraft}
            onChangeColour={() => setColourOpen(true)}
            bioProblem={bioProblem}
            countryProblem={countryProblem}
            statusProblem={statusProblem}
          />

          {/* HOW IT WORKS: behind a [ ? ] on the heading's bar (SPEC-less-text.md), not a hover tip a phone never shows. */}
          <PanelHeadingWithHelp title="PICTURE" topic="picture versions">
            FILING MAKES A NEW VERSION (P{profile.avatar.versions.length + 1}). OLD ONES STAY IN THE HISTORY WITH THEIR COMMENTS. A
            PICTURE FROM THE SEARCH IS SHOWN FROM GIPHY OR WIKIMEDIA, NOT COPIED HERE: IF THEY REMOVE IT, IT GOES FROM YOUR PROFILE.
          </PanelHeadingWithHelp>
          <ProfileCustomiserPictureTab
            profile={profile}
            pendingSrc={pendingSrc}
            cataloguePictures={cataloguePictures}
            onSelectSrc={(src) => {
              setPendingSrc(src);
              setPendingUpload(null);
              setUploadMessage(null);
            }}
            note={note}
            onNoteChange={setNote}
            onUpload={(file) => void handleUpload(file)}
            onFileVersion={() => void handleFileVersion()}
            onCropChange={async (patch) => {
              await run(() => repository.saveProfile(userId, { avatarCrop: patch }));
            }}
            onRestore={(versionId) => void run(() => repository.restoreAvatarVersion(userId, versionId))}
            busy={busy}
            uploadMessage={uploadMessage}
          />

          <PanelHeading>TRACK</PanelHeading>
          <ProfileCustomiserSongTab
            profile={profile}
            pendingSrc={songSrc}
            title={songTitle}
            credit={songCredit}
            note={songNote}
            onTitleChange={setSongTitle}
            onCreditChange={setSongCredit}
            onNoteChange={setSongNote}
            onUpload={(file) => void handleSongUpload(file)}
            onFileVersion={() => void handleFileSongVersion()}
            onRestore={(versionId) => void run(() => repository.restoreSongVersion(userId, versionId))}
            busy={busy}
            uploadMessage={songMessage}
          />

          <PanelHeading>TAGS</PanelHeading>
          <ProfileTagsTab
            profile={profile}
            busy={busy}
            onSetHidden={(tagId, hidden) => void run(() => repository.setTagVisibility(userId, tagId, hidden))}
            onRemove={(tagId) => void run(() => repository.removeTag(userId, tagId))}
            onSetAllHidden={(hidden) => void handleSetAllHidden(hidden)}
          />
        </div>
      ) : null}

      {/* The character workbench, on a tab of its own between the dressing and the switches.
          It is the one thing in this console that is not *describing* the account but building an
          artefact to sit beside it, and a workbench needs the window's whole width - the two
          orthographic viewports and the layer list do not fit in a tab that is already three panels
          deep. See ./CharacterEditorPanel.tsx. */}
      {tab === 'character' ? (
        <div className="space-y-3">
          <CharacterEditorPanel />
        </div>
      ) : null}

      {tab === 'look' ? (
        <div className="p-3">
          <ProfileLookTab
            stored={profile.look ?? null}
            draft={lookDraft}
            onDraft={setLookDraft}
            busy={busy}
            onSave={async (look) => {
              const saved = await run(() => repository.saveProfile(userId, { look }));
              if (saved) setLookDraft(null);
            }}
            onClear={async () => {
              const saved = await run(() => repository.saveProfile(userId, { look: null }));
              if (saved) setLookDraft(null);
            }}
          />
        </div>
      ) : null}

      {/* Its own tab: these switches are about what other people get to see, not about
          the page you are dressing. The same ones as the PRIVACY tab on /account, saved as they are pressed. */}
      {tab === 'privacy' ? (
        <div className="p-3">
          <PrivacySwitches userId={userId} />
        </div>
      ) : null}

      {/* A problem stays on screen until the next try; a success is the `SAVED` in the foot. Pinned to the
          bottom of the window, because `[ SAVE ]` can be pressed from anywhere in this long scroll. */}
      {error === null ? null : (
        <p className="sticky bottom-0 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar">PROBLEM: {error}</p>
      )}
    </div>
  );

  /**
   * The prompt, when something is unsaved and the window is trying to shut.
   *
   * **A window of its own rather than a panel inside this one**, which is the shape the brief asks for and the
   * right one for a second reason: the customiser's body scrolls and is three panels deep, so a decision about
   * losing work would arrive below the fold of a document the reader is already part-way down. A pop-up is in
   * front of everything by construction, and it stacks correctly because `PopoutWindow` portals to `<body>`.
   */
  const prompt =
    pendingIntent === null ? null : (
      <UnsavedPrompt
        changes={unsaved}
        intent={pendingIntent.kind === 'close' ? 'close' : pendingIntent.kind === 'view' ? 'leave' : 'switch-tab'}
        onStay={() => setPendingIntent(null)}
        onDiscard={() => {
          // Discard first, then carry out what was asked: the order matters, because `finish` closes the window
          // or moves the tab and there would be nothing left to reset if the drafts were cleared afterwards.
          discardEverything();
          finish(pendingIntent);
        }}
        // Offered only when there is something a save can actually keep - see `saveThenFinish`.
        onSave={unsaved.some((change) => change.tab !== 'character') ? saveThenFinish : undefined}
      />
    );

  return (
    <>
      <PopoutWindow
        title="EDIT PROFILE"
        // ESC reaches every open window. While the colour window is up it is that one's to answer.
        onClose={() => {
          if (!colourOpen) guard({ kind: 'close' });
        }}
        // Clicking the desktop does not close this one: it holds unsaved work, and a mis-aimed press is not a
        // decision to discard it. Every other window keeps the behaviour - see `PopoutWindow`.
        dismissOnBackdrop={false}
        // The workbench is a canvas window - a tool strip, two views and two panels - and needs the room. The other
        // tabs are forms and stay at a reading width.
        maxWidth={tab === 'character' ? 'max-w-6xl' : 'max-w-3xl'}
        // Empty on purpose: no title-bar tip. PopoutWindow's fallback ("CLICK THE DESKTOP TO CLOSE") would be
        // wrong here, where a click behind the window does not close it.
        status=""
        actions={
          <>
            {/* The foot sits outside the scrolling body, so `SAVED` is seen whichever section was saved.
                Its box is laid out whether or not the word is in it, so the key beside it never moves. */}
            <span aria-live="polite" className="inline-block w-12 text-right text-label text-ink">
              {savedTick > 0 ? 'SAVED' : ''}
            </span>
            {/* Here rather than under the bio, so it's in reach from anywhere in the scroll. It goes quiet until
                there's something for it to keep, so it doesn't look like it would file a picture or a track. */}
            {tab === 'profile' ? (
              <button type="button" onClick={() => void handleSaveIdentity()} disabled={busy || !aboutChanged} className={PLATE_MAIN} {...explain('Saves your name, bio, country, status and name colour.', 'Pictures and tracks are kept with their own FILE AS key, not this one.', NOTE.others)}>
                {busy ? '[ WORKING... ]' : '[ SAVE ]'}
              </button>
            ) : null}
            {/* Through the same gate as closing: a plain link here used to leave the page and lose
                unsaved work without asking. Still a real link, so a middle-click opens a new tab. */}
            <a
              href={profileHref}
              onClick={(event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                guard({ kind: 'view' });
              }}
              className="key px-1 py-1 max-sm:inline-flex max-sm:min-h-tap max-sm:items-center"
              {...explain('Closes the editor and goes to your profile page, as visitors see it.', 'To check how your changes look.', NOTE.asks)}
            >
              [ VIEW PROFILE ]
            </a>
          </>
        }
      >
        {panel}
      </PopoutWindow>

      {colourOpen ? (
        <NameColourWindow
          hex={nameColour}
          sample={name.trim().length === 0 ? profile.displayName : name}
          onChoose={setNameColourDraft}
          onClose={closeColourWindow}
        />
      ) : null}

      {prompt}
    </>
  );
}
