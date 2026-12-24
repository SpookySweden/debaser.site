'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfileCustomiserWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
const react_1 = require("react");
const catalogue_1 = require("../lib/audio/catalogue");
const catalogue_2 = require("../lib/media/catalogue");
const upload_1 = require("../lib/media/upload");
const uses_1 = require("../lib/media/uses");
const avatar_upload_1 = require("../lib/profile/avatar-upload");
const song_upload_1 = require("../lib/profile/song-upload");
const name_colours_1 = require("../lib/profile/name-colours");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const ProfileLookTab_1 = __importDefault(require("./ProfileLookTab"));
const controls_1 = require("../lib/ui/controls");
const visibility_1 = require("../lib/profile/visibility");
const unsaved_changes_1 = require("../lib/profile/unsaved-changes");
const store_1 = require("../lib/character/store");
const validation_1 = require("../lib/auth/validation");
const AuthProvider_1 = require("./AuthProvider");
const NameColourWindow_1 = __importDefault(require("./NameColourWindow"));
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const UnsavedPrompt_1 = __importDefault(require("./UnsavedPrompt"));
const ProfileCustomiserOptionsTabs_1 = require("./ProfileCustomiserOptionsTabs");
const PrivacySwitches_1 = __importDefault(require("./PrivacySwitches"));
const ProfileCustomiserPictureTab_1 = __importDefault(require("./ProfileCustomiserPictureTab"));
const ProfileCustomiserSongTab_1 = __importDefault(require("./ProfileCustomiserSongTab"));
const ProfileCustomiserTagsTab_1 = require("./ProfileCustomiserTagsTab");
const CharacterEditorPanel_1 = __importDefault(require("./CharacterEditorPanel"));
const explain_1 = require("../lib/ui/explain");
const paths_1 = require("../lib/phone/paths");
/** What each tab holds, for the EXPLAIN box. */
const TAB_WORDS = {
    profile: { what: 'Shows the PROFILE tab: your picture, your track, your name, bio, country, status and name colour, and the tags people gave you.', why: 'What visitors see on your page.' },
    character: { what: 'Shows the CHAR tab: build characters, and pick which one lives on your profile and its mood.', why: 'The character also walks with you as your companion, if that is on.' },
    look: { what: 'Shows the LOOK tab: the theme, material and background your profile shows its visitors.', why: 'Visitors who choose THEIR LOOK see your page in it; your own settings stay yours.' },
    privacy: { what: 'Shows the PRIVACY tab: the switches for what other people may see of you.', why: 'Each switch saves the moment you press it.' },
};
const TABS = [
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
function PanelHeading({ children, tip }) {
    return ((0, jsx_runtime_1.jsx)("p", { title: tip, className: PANEL_BAR, children: children }));
}
/**
 * A heading whose explanation folds open from its own bar.
 *
 * The `[ ? ]` used to sit alone on a line under the heading, which made the section look emptier than it was. Now
 * the whole bar is the fold's switch, with the `[ ? ]` at its right end in the bar's own ink (the accent ink would
 * not hold its contrast on this band in every theme), and the words open underneath it like `InfoFold`'s.
 */
function PanelHeadingWithHelp({ title, topic, children }) {
    return ((0, jsx_runtime_1.jsxs)("details", { className: "group", children: [(0, jsx_runtime_1.jsxs)("summary", { "aria-label": `${title}: about ${topic}`, className: `${PANEL_BAR} flex cursor-pointer items-center justify-between focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring`, children: [(0, jsx_runtime_1.jsx)("span", { children: title }), (0, jsx_runtime_1.jsxs)("span", { "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("span", { className: "group-open:hidden", children: "[ ? ]" }), (0, jsx_runtime_1.jsx)("span", { className: "hidden group-open:inline", children: "[ \u00D7 ]" })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1 px-3 text-label text-ink-quiet", children: children })] }));
}
/** How long `SAVED` stays in the foot after a save: long enough to read, then out of the way. */
const SAVED_FLASH_MS = 2000;
/**
 * The customisation console for the public face of an account.
 *
 * Opened as a self-contained pop-up from the account page ("[ EDIT PROFILE ]"),
 * which is the only way in: the console is a window, not a page.
 * Nothing here writes to the board: it only styles the profile page visitors
 * reach from a username or a picture.
 */
function ProfileCustomiserWindow({ userId, onClose, startTab }) {
    const { profile, repository, refresh } = (0, use_public_profile_1.usePublicProfile)(userId);
    const auth = (0, AuthProvider_1.useAuth)();
    const router = (0, navigation_1.useRouter)();
    const pathname = (0, navigation_1.usePathname)();
    // On the phone layout the workbench is not offered: it needs a mouse and the window's whole width, and a sideways
    // phone editor is for later (Luke, 2026-12-04: "Full sideways editor, later"). The desktop is unchanged.
    const onPhone = (0, paths_1.isPhonePath)(pathname);
    const shownTabs = onPhone ? TABS.filter((entry) => entry.key !== 'character' && entry.key !== 'look') : TABS;
    const profileHref = `/profile/${encodeURIComponent(userId)}`;
    const [tab, setTab] = (0, react_1.useState)(() => startTab !== undefined && shownTabs.some((entry) => entry.key === startTab) ? startTab : 'profile');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    /**
     * Counts saves while `SAVED` is showing; 0 means nothing to show. A counter rather than a flag, so a
     * second save inside the two seconds restarts the clock instead of being swallowed by the first.
     */
    const [savedTick, setSavedTick] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        if (savedTick === 0)
            return;
        const timer = window.setTimeout(() => setSavedTick(0), SAVED_FLASH_MS);
        return () => window.clearTimeout(timer);
    }, [savedTick]);
    // Picture drafts.
    const [pendingSrc, setPendingSrc] = (0, react_1.useState)(null);
    /** The fingerprint of a drawing just uploaded, so filing it as a version can record it. */
    const [pendingUpload, setPendingUpload] = (0, react_1.useState)(null);
    const [pendingSongUpload, setPendingSongUpload] = (0, react_1.useState)(null);
    // The catalogue: what the picture tab offers beside the sheets, and where an upload is recorded.
    const catalogue = (0, catalogue_2.useCatalogue)();
    const cataloguePictures = (0, react_1.useMemo)(() => (0, uses_1.pictureTiles)(catalogue.items).filter((tile) => tile.preview.width > 0 && Math.abs(tile.preview.width / tile.preview.height - 1) <= 0.1), [catalogue.items]);
    const [note, setNote] = (0, react_1.useState)('');
    const [uploadMessage, setUploadMessage] = (0, react_1.useState)(null);
    // Track drafts: the same shape as the picture's, one shelf over.
    const [songSrc, setSongSrc] = (0, react_1.useState)(null);
    const [songTitle, setSongTitle] = (0, react_1.useState)('');
    const [songCredit, setSongCredit] = (0, react_1.useState)('');
    const [songNote, setSongNote] = (0, react_1.useState)('');
    const [songMessage, setSongMessage] = (0, react_1.useState)(null);
    // Text drafts: null means "show what is stored". The privacy switches keep no draft: each saves as it is pressed.
    const [nameDraft, setNameDraft] = (0, react_1.useState)(null);
    const [bioDraft, setBioDraft] = (0, react_1.useState)(null);
    const [countryDraft, setCountryDraft] = (0, react_1.useState)(null);
    const [statusDraft, setStatusDraft] = (0, react_1.useState)(null);
    const [nameColourDraft, setNameColourDraft] = (0, react_1.useState)(null);
    // The LOOK tab's draft: null means "show what is stored" (or what the owner wears, when nothing is).
    const [lookDraft, setLookDraft] = (0, react_1.useState)(null);
    const [colourOpen, setColourOpen] = (0, react_1.useState)(false);
    /** Back to the key that opened it, so a keyboard reader carries on from where they were. */
    function closeColourWindow() {
        setColourOpen(false);
        window.requestAnimationFrame(() => document.querySelector('[data-change-colour]')?.focus());
    }
    /**
     * What the reader asked for, held while the prompt is up.
     *
     * **The intent is stored, not re-derived when the prompt is answered.** A reader can press "switch tab", think
     * about it, and the `onStay` handler has to put them back where they were - so the tab they were *leaving* is
     * what has to be remembered, and `pendingIntent` carries both which action and where it was going.
     */
    const [pendingIntent, setPendingIntent] = (0, react_1.useState)(null);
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
    const benchFigure = (0, store_1.useBenchFigure)();
    const keptFigure = (0, store_1.useKeptFigure)();
    // A colour since taken off the swatch counts as none, as it does everywhere a name is drawn: kept in the
    // form, it would be sent back with every save and refused, so that account could save nothing at all.
    const storedNameColour = (0, name_colours_1.profileNameColour)(profile) ?? '';
    const stored = {
        displayName: profile.displayName,
        bio: profile.bio,
        country: profile.country,
        status: profile.status,
        nameColour: storedNameColour,
    };
    const textDrafts = { name: nameDraft, bio: bioDraft, country: countryDraft, status: statusDraft, nameColour: nameColourDraft };
    // What `[ SAVE ]` would keep. A picture or track waiting to be filed isn't: each has its own key.
    const aboutChanged = (0, unsaved_changes_1.unsavedChanges)(stored, { ...textDrafts, pendingPicture: null, pendingSong: null }).length > 0;
    const unsaved = [
        ...(0, unsaved_changes_1.unsavedChanges)(stored, { ...textDrafts, pendingPicture: pendingSrc, pendingSong: songSrc }),
        ...(() => {
            // The figure, compared with what was kept - the same model as every field above it, rather than a latch.
            const change = (0, unsaved_changes_1.figureIsUnsaved)({ bench: benchFigure, kept: keptFigure });
            return change === null ? [] : [change];
        })(),
        ...(() => {
            const change = (0, unsaved_changes_1.lookIsUnsaved)(profile.look ?? null, lookDraft);
            return change === null ? [] : [change];
        })(),
    ];
    const name = nameDraft ?? profile.displayName;
    const bio = bioDraft ?? profile.bio;
    const country = countryDraft ?? profile.country;
    const status = statusDraft ?? profile.status;
    // Empty means the default: usernames are drawn in the page's own black.
    const nameColour = nameColourDraft ?? storedNameColour;
    const bioProblem = (0, visibility_1.validateBio)(bio);
    const countryProblem = (0, visibility_1.validateCountry)(country);
    const statusProblem = (0, visibility_1.validateStatus)(status);
    // The account refuses some names. Asked before anything is written, or the profile takes a name the account won't.
    const accountNameProblem = name.trim().length > 0 && name !== auth.user?.displayName ? (0, validation_1.validateDisplayName)(name) : undefined;
    /**
     * Every save goes through here: on success the foot says `SAVED` for a moment, and on failure the
     * problem stays on screen until the next try. There is no standing status line any more
     * (SPEC-efficiency.md, 2026-10-23) - a save that worked has nothing more to say than that.
     * Answers whether it worked.
     */
    async function run(action) {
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
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'UNKNOWN ERROR');
            return false;
        }
        finally {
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
    function guard(intent) {
        if (intent.kind === 'tab' && intent.tab === tab)
            return;
        if (unsaved.length === 0) {
            finish(intent);
            return;
        }
        setPendingIntent(intent);
    }
    /** Carry out what was asked, once it is safe to. */
    function finish(intent) {
        setPendingIntent(null);
        if (intent.kind === 'close') {
            onClose();
            return;
        }
        // Already on the profile (the key on its own title line opened this): closing is the whole trip.
        if (intent.kind === 'view') {
            onClose();
            if (pathname !== profileHref)
                router.push(profileHref);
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
        store_1.useCharacterStore.getState().revert();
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
        if (intent === null)
            return;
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
                await repository.saveProfile(userId, { displayName: name, bio, country, status, nameColour });
                if (name.trim().length > 0 && name !== auth.user?.displayName) {
                    const result = await auth.updateDisplayName(name);
                    if (!result.ok)
                        throw new Error(result.error);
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
    async function handleUpload(file) {
        setUploadMessage(null);
        setError(null);
        setBusy(true);
        try {
            // The catalogue's rule first (SPEC-media-catalogue.md, decision 4): the same drawing already
            // filed anywhere on the site is the same file, so its address is used and nothing is uploaded.
            const { fingerprint, original } = await (0, upload_1.findOriginal)('image', file);
            if (original !== null) {
                setPendingSrc(original.src);
                setPendingUpload(null);
                setUploadMessage(`ALREADY ON THE SITE AS "${original.title}". NOT FILED YET.`);
                return;
            }
            // Which store it lands in is the upload module's business: Supabase Storage
            // when profiles live there, the project's own assets folder otherwise.
            const result = await (0, avatar_upload_1.uploadAvatarDrawing)({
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
        }
        finally {
            setBusy(false);
        }
    }
    async function handleFileVersion() {
        if (pendingSrc === null)
            return;
        await run(async () => {
            await repository.addAvatarVersion(userId, {
                src: pendingSrc,
                note,
                alt: `${name} profile picture`,
            });
            // Recorded in the catalogue as a picture of this account's, with the page as its use. A
            // drawing picked from the catalogue (or a sheet) already has its row; only the use is new.
            const recorded = pendingUpload === null
                ? ((0, uses_1.itemForSrc)(catalogue.items, pendingSrc) ?? null)
                : await (0, upload_1.recordMedia)({
                    kind: 'image',
                    file: pendingUpload.file,
                    fingerprint: pendingUpload.fingerprint,
                    bucket: pendingSrc.startsWith('/') ? '' : avatar_upload_1.AVATAR_BUCKET,
                    path: pendingSrc,
                    src: pendingSrc,
                    title: `${name.toUpperCase()} // PICTURE v${profile.avatar.versions.length + 1}`,
                    credit: name,
                    uploader: { id: userId, displayName: name },
                });
            if (recorded !== null && recorded.source !== 'sheet') {
                (0, uses_1.recordUses)([recorded], { useKind: 'profile_picture', useId: `${userId}:v${profile.avatar.versions.length + 1}`, href: `/profile/${encodeURIComponent(userId)}`, label: `${name.toUpperCase()}'S PROFILE PICTURE`, addedBy: userId }, { mediaId: recorded.id });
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
    async function handleSongUpload(file) {
        setSongMessage(null);
        setError(null);
        setBusy(true);
        try {
            // The same bytes already on the shelf or in the catalogue: the original plays from here too.
            const { fingerprint, original } = await (0, upload_1.findOriginal)('audio', file);
            if (original !== null) {
                setSongSrc(original.src);
                setPendingSongUpload(null);
                if (songTitle.trim().length === 0)
                    setSongTitle(original.title);
                if (songCredit.trim().length === 0)
                    setSongCredit(original.credit);
                setSongMessage(`ALREADY ON THE SITE AS "${original.title}". NOT FILED YET.`);
                return;
            }
            const result = await (0, song_upload_1.uploadSongFile)({ file, userId, version: profile.song.versions.length + 1 });
            if (!result.ok) {
                setError(result.error);
                return;
            }
            setPendingSongUpload({ file, fingerprint });
            setSongSrc(result.src);
            if (songTitle.trim().length === 0)
                setSongTitle(file.name.replace(/\.[a-z0-9]+$/i, '').toUpperCase());
            setSongMessage(`${result.note} NOT FILED YET.`);
        }
        finally {
            setBusy(false);
        }
    }
    async function handleFileSongVersion() {
        if (songSrc === null)
            return;
        const titleProblem = (0, visibility_1.validateSongTitle)(songTitle);
        if (titleProblem !== undefined) {
            setError(titleProblem);
            return;
        }
        const creditProblem = (0, visibility_1.validateSongCredit)(songCredit);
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
            const recorded = pendingSongUpload === null
                ? ((0, uses_1.itemForSrc)(catalogue.items, songSrc) ?? null)
                : await (0, upload_1.recordMedia)({
                    kind: 'audio',
                    file: pendingSongUpload.file,
                    fingerprint: pendingSongUpload.fingerprint,
                    bucket: songSrc.startsWith('/') ? '' : catalogue_1.MUSIC_BUCKET,
                    path: songSrc,
                    src: songSrc,
                    title: songTitle,
                    credit: songCredit,
                    uploader: { id: userId, displayName: name },
                });
            if (recorded !== null) {
                (0, uses_1.recordUses)([recorded], { useKind: 'profile_song', useId: `${userId}:v${profile.song.versions.length + 1}`, href: `/profile/${encodeURIComponent(userId)}`, label: `${name.toUpperCase()}'S PROFILE TRACK`, addedBy: userId }, { mediaId: recorded.id });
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
            await repository.saveProfile(userId, { displayName: name, bio, country, status, nameColour });
            // The public name and the account name stay in step, so posts and the
            // profile page never disagree about who wrote something.
            if (name.trim().length > 0 && name !== auth.user?.displayName) {
                const result = await auth.updateDisplayName(name);
                if (!result.ok)
                    throw new Error(result.error);
            }
            setNameDraft(null);
            setBioDraft(null);
            setCountryDraft(null);
            setStatusDraft(null);
            setNameColourDraft(null);
        });
    }
    async function handleSetAllHidden(hidden) {
        await run(async () => {
            for (const tag of profile.tags)
                await repository.setTagVisibility(userId, tag.id, hidden);
        });
    }
    const panel = ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3 text-ink", children: [(0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-1", children: shownTabs.map((entry) => ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => guard({ kind: 'tab', tab: entry.key }), ...(0, explain_1.explain)(TAB_WORDS[entry.key].what, TAB_WORDS[entry.key].why, explain_1.NOTE.asks), className: `cursor-pointer px-3 py-1 text-key max-sm:min-h-tap ${tab === entry.key ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'}`, children: entry.label }, entry.key))) }), onPhone ? ((0, jsx_runtime_1.jsx)("p", { className: "text-label text-ink", "data-phone-char-desktop": true, children: "Your character (CHAR) is built on the desktop site: DESKTOP on the top line takes you there." })) : null, tab === 'profile' ? ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)(PanelHeading, { children: "ABOUT" }), (0, jsx_runtime_1.jsx)(ProfileCustomiserOptionsTabs_1.ProfileIdentityTab, { profile: profile, name: name, bio: bio, country: country, status: status, nameColour: nameColour, onNameChange: setNameDraft, onBioChange: setBioDraft, onCountryChange: setCountryDraft, onStatusChange: setStatusDraft, onChangeColour: () => setColourOpen(true), bioProblem: bioProblem, countryProblem: countryProblem, statusProblem: statusProblem }), (0, jsx_runtime_1.jsxs)(PanelHeadingWithHelp, { title: "PICTURE", topic: "picture versions", children: ["FILING MAKES A NEW VERSION (P", profile.avatar.versions.length + 1, "). OLD ONES STAY IN THE HISTORY WITH THEIR COMMENTS. A PICTURE FROM THE SEARCH IS SHOWN FROM GIPHY OR WIKIMEDIA, NOT COPIED HERE: IF THEY REMOVE IT, IT GOES FROM YOUR PROFILE."] }), (0, jsx_runtime_1.jsx)(ProfileCustomiserPictureTab_1.default, { profile: profile, pendingSrc: pendingSrc, cataloguePictures: cataloguePictures, onSelectSrc: (src) => {
                            setPendingSrc(src);
                            setPendingUpload(null);
                            setUploadMessage(null);
                        }, note: note, onNoteChange: setNote, onUpload: (file) => void handleUpload(file), onFileVersion: () => void handleFileVersion(), onCropChange: async (patch) => {
                            await run(() => repository.saveProfile(userId, { avatarCrop: patch }));
                        }, onRestore: (versionId) => void run(() => repository.restoreAvatarVersion(userId, versionId)), busy: busy, uploadMessage: uploadMessage }), (0, jsx_runtime_1.jsx)(PanelHeading, { children: "TRACK" }), (0, jsx_runtime_1.jsx)(ProfileCustomiserSongTab_1.default, { profile: profile, pendingSrc: songSrc, title: songTitle, credit: songCredit, note: songNote, onTitleChange: setSongTitle, onCreditChange: setSongCredit, onNoteChange: setSongNote, onUpload: (file) => void handleSongUpload(file), onFileVersion: () => void handleFileSongVersion(), onRestore: (versionId) => void run(() => repository.restoreSongVersion(userId, versionId)), busy: busy, uploadMessage: songMessage }), (0, jsx_runtime_1.jsx)(PanelHeading, { children: "TAGS" }), (0, jsx_runtime_1.jsx)(ProfileCustomiserTagsTab_1.ProfileTagsTab, { profile: profile, busy: busy, onSetHidden: (tagId, hidden) => void run(() => repository.setTagVisibility(userId, tagId, hidden)), onRemove: (tagId) => void run(() => repository.removeTag(userId, tagId)), onSetAllHidden: (hidden) => void handleSetAllHidden(hidden) })] })) : null, tab === 'character' ? ((0, jsx_runtime_1.jsx)("div", { className: "space-y-3", children: (0, jsx_runtime_1.jsx)(CharacterEditorPanel_1.default, {}) })) : null, tab === 'look' ? ((0, jsx_runtime_1.jsx)("div", { className: "p-3", children: (0, jsx_runtime_1.jsx)(ProfileLookTab_1.default, { stored: profile.look ?? null, draft: lookDraft, onDraft: setLookDraft, busy: busy, onSave: async (look) => {
                        const saved = await run(() => repository.saveProfile(userId, { look }));
                        if (saved)
                            setLookDraft(null);
                    }, onClear: async () => {
                        const saved = await run(() => repository.saveProfile(userId, { look: null }));
                        if (saved)
                            setLookDraft(null);
                    } }) })) : null, tab === 'privacy' ? ((0, jsx_runtime_1.jsx)("div", { className: "p-3", children: (0, jsx_runtime_1.jsx)(PrivacySwitches_1.default, { userId: userId }) })) : null, error === null ? null : ((0, jsx_runtime_1.jsxs)("p", { className: "sticky bottom-0 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: ["PROBLEM: ", error] }))] }));
    /**
     * The prompt, when something is unsaved and the window is trying to shut.
     *
     * **A window of its own rather than a panel inside this one**, which is the shape the brief asks for and the
     * right one for a second reason: the customiser's body scrolls and is three panels deep, so a decision about
     * losing work would arrive below the fold of a document the reader is already part-way down. A pop-up is in
     * front of everything by construction, and it stacks correctly because `PopoutWindow` portals to `<body>`.
     */
    const prompt = pendingIntent === null ? null : ((0, jsx_runtime_1.jsx)(UnsavedPrompt_1.default, { changes: unsaved, intent: pendingIntent.kind === 'close' ? 'close' : pendingIntent.kind === 'view' ? 'leave' : 'switch-tab', onStay: () => setPendingIntent(null), onDiscard: () => {
            // Discard first, then carry out what was asked: the order matters, because `finish` closes the window
            // or moves the tab and there would be nothing left to reset if the drafts were cleared afterwards.
            discardEverything();
            finish(pendingIntent);
        }, 
        // Offered only when there is something a save can actually keep - see `saveThenFinish`.
        onSave: unsaved.some((change) => change.tab !== 'character') ? saveThenFinish : undefined }));
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(PopoutWindow_1.default, { title: "EDIT PROFILE", 
                // ESC reaches every open window. While the colour window is up it is that one's to answer.
                onClose: () => {
                    if (!colourOpen)
                        guard({ kind: 'close' });
                }, 
                // Clicking the desktop does not close this one: it holds unsaved work, and a mis-aimed press is not a
                // decision to discard it. Every other window keeps the behaviour - see `PopoutWindow`.
                dismissOnBackdrop: false, 
                // The workbench is a canvas window - a tool strip, two views and two panels - and needs the room. The other
                // tabs are forms and stay at a reading width.
                maxWidth: tab === 'character' ? 'max-w-6xl' : 'max-w-3xl', 
                // Empty on purpose: no title-bar tip. PopoutWindow's fallback ("CLICK THE DESKTOP TO CLOSE") would be
                // wrong here, where a click behind the window does not close it.
                status: "", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { "aria-live": "polite", className: "inline-block w-12 text-right text-label text-ink", children: savedTick > 0 ? 'SAVED' : '' }), tab === 'profile' ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleSaveIdentity(), disabled: busy || !aboutChanged, className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Saves your name, bio, country, status and name colour.', 'Pictures and tracks are kept with their own FILE AS key, not this one.', explain_1.NOTE.others), children: busy ? '[ WORKING... ]' : '[ SAVE ]' })) : null, (0, jsx_runtime_1.jsx)("a", { href: profileHref, onClick: (event) => {
                                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                                    return;
                                event.preventDefault();
                                guard({ kind: 'view' });
                            }, className: "key px-1 py-1 max-sm:inline-flex max-sm:min-h-tap max-sm:items-center", ...(0, explain_1.explain)('Closes the editor and goes to your profile page, as visitors see it.', 'To check how your changes look.', explain_1.NOTE.asks), children: "[ VIEW PROFILE ]" })] }), children: panel }), colourOpen ? ((0, jsx_runtime_1.jsx)(NameColourWindow_1.default, { hex: nameColour, sample: name.trim().length === 0 ? profile.displayName : name, onChoose: setNameColourDraft, onClose: closeColourWindow })) : null, prompt] }));
}
