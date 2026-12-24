"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emptyProfile = emptyProfile;
exports.getMockProfileRepository = getMockProfileRepository;
exports.resetMockProfiles = resetMockProfiles;
const ids_1 = require("../forum/ids");
const avatar_crop_1 = require("./avatar-crop");
const builtin_account_1 = require("../auth/builtin-account");
const name_colours_1 = require("./name-colours");
const countries_1 = require("./countries");
const visibility_1 = require("./visibility");
const layout_1 = require("./layout");
/**
 * Profile storage used while Supabase is not wired up.
 *
 * Everything lives in localStorage next to the board's own rows, so a profile
 * set up in this browser survives navigation and reloads. `subscribe` mimics
 * Supabase Realtime: every write pushes a fresh snapshot to all listeners.
 *
 * The history is append-only. Replacing the picture adds a version; restoring an
 * older drawing adds a version that copies the old `src` and names the version
 * it came from. Comments on the picture store the version id and number they
 * were written against, so they never silently re-point at a newer drawing.
 */
const STORAGE_KEY = 'debaser.profile.mock.v1';
const STORAGE_VERSION = 1;
let state = null;
const listeners = new Set();
function hasStorage() {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}
function isVersionShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return (typeof row.id === 'string' &&
        typeof row.version === 'number' &&
        typeof row.src === 'string' &&
        typeof row.createdAt === 'string');
}
function isCommentShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return (typeof row.id === 'string' &&
        (row.kind === 'profile' || row.kind === 'avatar' || row.kind === 'song') &&
        typeof row.body === 'string' &&
        typeof row.createdAt === 'string');
}
function isSongVersionShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return (typeof row.id === 'string' &&
        typeof row.version === 'number' &&
        typeof row.src === 'string' &&
        typeof row.title === 'string' &&
        typeof row.createdAt === 'string');
}
function isTagShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return typeof row.id === 'string' && typeof row.label === 'string' && typeof row.givenAt === 'string';
}
/** Defensive read: an older or hand-edited payload still loads. */
function normaliseProfile(userId, value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const row = value;
    const avatar = row.avatar ?? { versions: [], currentVersionId: null };
    const song = row.song ?? { versions: [], currentVersionId: null };
    return {
        userId,
        displayName: typeof row.displayName === 'string' ? row.displayName : 'Anonymous',
        // Only a swatch hex is kept, so an older or hand-edited row cannot smuggle
        // an arbitrary colour onto a username.
        ...(typeof row.nameColour === 'string' && (0, name_colours_1.isNameColour)(row.nameColour) ? { nameColour: row.nameColour } : {}),
        bio: typeof row.bio === 'string' ? row.bio : '',
        // Through the list, so a row from an older build - which stored a free-text place line - cannot
        // put a sentence where a country goes. A place is not a country and is not guessed at.
        country: (0, countries_1.normalizeCountryCode)(typeof row.country === 'string' ? row.country : ''),
        status: typeof row.status === 'string' ? row.status : '',
        avatar: {
            versions: Array.isArray(avatar.versions) ? avatar.versions.filter(isVersionShaped) : [],
            currentVersionId: typeof avatar.currentVersionId === 'string' ? avatar.currentVersionId : null,
        },
        // A profile filed before songs existed simply has no song, which is what an empty
        // history means - so a payload from an older build loads without a migration.
        song: {
            versions: Array.isArray(song.versions) ? song.versions.filter(isSongVersionShaped) : [],
            currentVersionId: typeof song.currentVersionId === 'string' ? song.currentVersionId : null,
        },
        visibility: (0, visibility_1.withVisibilityDefaults)(row.visibility),
        privacySeen: row.privacySeen === true,
        // A profile saved before the crop existed starts cropped to the middle, like a new one.
        avatarCrop: (0, avatar_crop_1.normalizeAvatarCrop)(row.avatarCrop),
        tags: Array.isArray(row.tags) ? row.tags.filter(isTagShaped) : [],
        comments: Array.isArray(row.comments) ? row.comments.filter(isCommentShaped) : [],
        updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString(),
        // As the Supabase store reads them: a layout the rules refuse reads as none (the default is drawn).
        layout: (0, layout_1.storedLayout)(row.layout),
        look: typeof row.look === 'object' && row.look !== null && !Array.isArray(row.look) ? row.look : null,
        songAutoplay: row.songAutoplay === true,
    };
}
function loadProfiles() {
    if (!hasStorage())
        return {};
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.length === 0)
        return {};
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null)
            return {};
        const candidate = parsed;
        const rows = typeof candidate.profiles === 'object' && candidate.profiles !== null ? candidate.profiles : {};
        const profiles = {};
        for (const [userId, value] of Object.entries(rows)) {
            const profile = normaliseProfile(userId, value);
            if (profile !== null)
                profiles[userId] = profile;
        }
        return profiles;
    }
    catch {
        return {};
    }
}
function ensureState() {
    if (state === null)
        state = loadProfiles();
    // The house account always has a profile: it is the archive's own face, so its
    // dark blue name and its byline work before anybody has opened a customiser.
    // Anything the owner changes wins - this only ever fills a row that is missing.
    state[builtin_account_1.SITE_ACCOUNT_ID] ?? (state[builtin_account_1.SITE_ACCOUNT_ID] = houseProfile());
    return state;
}
/** The house account's profile as it starts out (see ../auth/builtin-account.ts). */
function houseProfile() {
    return {
        ...emptyProfile(builtin_account_1.SITE_ACCOUNT_ID, builtin_account_1.SITE_ACCOUNT_DISPLAY_NAME),
        nameColour: builtin_account_1.SITE_ACCOUNT_NAME_COLOUR,
    };
}
function persist() {
    if (!hasStorage())
        return;
    const payload = { version: STORAGE_VERSION, profiles: ensureState() };
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
    catch {
        // Storage disabled or full: profiles keep working in memory.
    }
}
function commit(profile) {
    ensureState()[profile.userId] = profile;
    persist();
    for (const listener of listeners)
        listener(profile);
    return profile;
}
/**
 * A profile nobody has filled in yet: no picture, no bio, and the one welcome tag.
 *
 * The tag is not decoration: a profile opens with nothing on it, so without it the first visitor to
 * a fresh page reads an empty tag heading and learns nothing about what tags are for. It arrives
 * already approved because the house account gave it (see `defaultProfileTag` in ./visibility), and
 * the owner can remove it like any other.
 */
function emptyProfile(userId, displayName) {
    const now = new Date().toISOString();
    return {
        userId,
        displayName,
        bio: '',
        country: countries_1.NO_COUNTRY,
        status: '',
        avatar: { versions: [], currentVersionId: null },
        song: { versions: [], currentVersionId: null },
        visibility: { ...visibility_1.DEFAULT_VISIBILITY },
        avatarCrop: { ...avatar_crop_1.DEFAULT_AVATAR_CROP },
        tags: [(0, visibility_1.defaultProfileTag)(now)],
        comments: [],
        updatedAt: now,
        privacySeen: false,
    };
}
/* Presence ------------------------------------------------------------------ */
/**
 * Presence lives under its own storage key.
 *
 * A heartbeat rewrites this row every minute, so keeping it beside the profiles
 * would mean rewriting every profile blob on the same tick for no reason. In
 * Supabase the two are one table again (`profiles.last_seen_at`), which is why
 * the methods sit on the profile repository rather than in a store of their own.
 */
const PRESENCE_STORAGE_KEY = 'debaser.presence.mock.v1';
const PRESENCE_STORAGE_VERSION = 1;
let presenceState = null;
const presenceListeners = new Set();
function isPresenceShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return typeof row.userId === 'string' && typeof row.lastSeenAt === 'string' && typeof row.online === 'boolean';
}
function loadPresence() {
    if (!hasStorage())
        return {};
    const raw = window.localStorage.getItem(PRESENCE_STORAGE_KEY);
    if (raw === null || raw.length === 0)
        return {};
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null)
            return {};
        const candidate = parsed;
        const rows = Array.isArray(candidate.records) ? candidate.records.filter(isPresenceShaped) : [];
        const records = {};
        for (const record of rows)
            records[record.userId] = record;
        return records;
    }
    catch {
        return {};
    }
}
function ensurePresence() {
    if (presenceState === null)
        presenceState = loadPresence();
    return presenceState;
}
/** Newest first would change the order under the dots, so this is sorted by id. */
function presenceSnapshot() {
    return Object.values(ensurePresence()).sort((a, b) => a.userId.localeCompare(b.userId));
}
function persistPresence() {
    if (!hasStorage())
        return;
    const payload = { version: PRESENCE_STORAGE_VERSION, records: presenceSnapshot() };
    try {
        window.localStorage.setItem(PRESENCE_STORAGE_KEY, JSON.stringify(payload));
    }
    catch {
        // Storage disabled or full: presence keeps working in memory.
    }
}
function commitPresence(record) {
    ensurePresence()[record.userId] = record;
    persistPresence();
    const snapshot = presenceSnapshot();
    for (const listener of presenceListeners)
        listener(snapshot);
    return record;
}
function clearPresence() {
    presenceState = {};
    if (hasStorage()) {
        try {
            window.localStorage.removeItem(PRESENCE_STORAGE_KEY);
        }
        catch {
            // Nothing to clean up.
        }
    }
    for (const listener of presenceListeners)
        listener([]);
}
class MockProfileRepository {
    constructor() {
        this.source = 'mock';
    }
    async getProfile(userId) {
        return ensureState()[userId] ?? null;
    }
    async getProfiles(userIds) {
        const profiles = ensureState();
        return new Map(userIds.map((userId) => [userId, profiles[userId] ?? null]));
    }
    /** Reads the row (creating an empty one on first write), applies `mutate`, saves. */
    write(userId, mutate) {
        const current = ensureState()[userId] ?? emptyProfile(userId, 'Anonymous');
        const next = mutate(current);
        return commit({ ...next, userId, updatedAt: new Date().toISOString() });
    }
    async saveProfile(userId, patch) {
        if (patch.bio !== undefined) {
            const problem = (0, visibility_1.validateBio)(patch.bio);
            if (problem !== undefined)
                throw new Error(problem);
        }
        if (patch.country !== undefined) {
            const problem = (0, visibility_1.validateCountry)(patch.country);
            if (problem !== undefined)
                throw new Error(problem);
        }
        if (patch.status !== undefined) {
            const problem = (0, visibility_1.validateStatus)(patch.status);
            if (problem !== undefined)
                throw new Error(problem);
        }
        if (patch.nameColour !== undefined) {
            const problem = (0, visibility_1.validateNameColour)(patch.nameColour);
            if (problem !== undefined)
                throw new Error(problem);
        }
        if (patch.layout !== undefined) {
            const problem = (0, layout_1.layoutSaveProblem)(patch.layout);
            if (problem !== undefined)
                throw new Error(problem);
        }
        if (patch.look !== undefined) {
            const problem = (0, layout_1.lookSaveProblem)(patch.look);
            if (problem !== undefined)
                throw new Error(problem);
        }
        return this.write(userId, (profile) => {
            const displayName = patch.displayName === undefined ? profile.displayName : patch.displayName.trim();
            return {
                ...profile,
                displayName: displayName.length === 0 ? profile.displayName : displayName,
                bio: patch.bio === undefined ? profile.bio : patch.bio.trim(),
                country: patch.country === undefined ? profile.country : (0, countries_1.normalizeCountryCode)(patch.country),
                status: patch.status === undefined ? profile.status : patch.status.trim(),
                // An empty string is a real choice here: it means "back to the default".
                ...(patch.nameColour === undefined
                    ? {}
                    : patch.nameColour.length === 0
                        ? { nameColour: undefined }
                        : { nameColour: patch.nameColour }),
                visibility: (0, visibility_1.withVisibilityDefaults)({ ...profile.visibility, ...patch.visibility }),
                privacySeen: patch.privacySeen ?? profile.privacySeen,
                avatarCrop: patch.avatarCrop === undefined ? profile.avatarCrop : (0, avatar_crop_1.mergeAvatarCrop)(profile.avatarCrop, patch.avatarCrop),
                // Only the clean copy is kept: the known fields of each block, nothing a request added.
                layout: patch.layout === undefined ? profile.layout ?? null : (0, layout_1.storedLayout)(patch.layout),
                look: patch.look === undefined ? profile.look ?? null : patch.look,
                songAutoplay: patch.songAutoplay === undefined ? profile.songAutoplay === true : patch.songAutoplay === true,
            };
        });
    }
    async addAvatarVersion(userId, input) {
        const noteProblem = (0, visibility_1.validateAvatarNote)(input.note ?? '');
        if (noteProblem !== undefined)
            throw new Error(noteProblem);
        if (input.src.trim().length === 0)
            throw new Error('NO PICTURE WAS CHOSEN.');
        return this.write(userId, (profile) => {
            const version = profile.avatar.versions.length + 1;
            const entry = {
                id: (0, ids_1.createLocalId)('avatar-version'),
                version,
                src: input.src.trim(),
                alt: input.alt === undefined || input.alt.length === 0 ? `Profile picture v${version}` : input.alt,
                note: (input.note ?? '').trim(),
                createdAt: new Date().toISOString(),
            };
            // A PICTURE FRAME's own picture goes into the history only: the main picture and its square stay.
            if (input.makeMain === false)
                return { ...profile, avatar: { ...profile.avatar, versions: [...profile.avatar.versions, entry] } };
            return {
                ...profile,
                avatar: { versions: [...profile.avatar.versions, entry], currentVersionId: entry.id },
                // A new drawing has its own middle: the square goes back there, the on/off choice stays.
                avatarCrop: { ...profile.avatarCrop, x: avatar_crop_1.DEFAULT_AVATAR_CROP.x, y: avatar_crop_1.DEFAULT_AVATAR_CROP.y },
            };
        });
    }
    async restoreAvatarVersion(userId, versionId) {
        return this.write(userId, (profile) => {
            const previous = profile.avatar.versions.find((version) => version.id === versionId);
            if (previous === undefined)
                throw new Error('THAT VERSION IS NOT IN THE HISTORY.');
            const version = profile.avatar.versions.length + 1;
            const entry = {
                id: (0, ids_1.createLocalId)('avatar-version'),
                version,
                src: previous.src,
                alt: previous.alt,
                note: `RESTORED FROM V${previous.version}${previous.note.length === 0 ? '' : ` :: ${previous.note}`}`,
                createdAt: new Date().toISOString(),
                restoredFromVersion: previous.version,
            };
            return {
                ...profile,
                avatar: { versions: [...profile.avatar.versions, entry], currentVersionId: entry.id },
                // A new drawing has its own middle: the square goes back there, the on/off choice stays.
                avatarCrop: { ...profile.avatarCrop, x: avatar_crop_1.DEFAULT_AVATAR_CROP.x, y: avatar_crop_1.DEFAULT_AVATAR_CROP.y },
            };
        });
    }
    async addSongVersion(userId, input) {
        const titleProblem = (0, visibility_1.validateSongTitle)(input.title);
        if (titleProblem !== undefined)
            throw new Error(titleProblem);
        const creditProblem = (0, visibility_1.validateSongCredit)(input.credit ?? '');
        if (creditProblem !== undefined)
            throw new Error(creditProblem);
        const noteProblem = (0, visibility_1.validateAvatarNote)(input.note ?? '');
        if (noteProblem !== undefined)
            throw new Error(noteProblem);
        if (input.src.trim().length === 0)
            throw new Error('NO TRACK WAS CHOSEN.');
        return this.write(userId, (profile) => {
            const version = profile.song.versions.length + 1;
            const entry = {
                id: (0, ids_1.createLocalId)('song-version'),
                version,
                src: input.src.trim(),
                title: input.title.trim(),
                credit: (input.credit ?? '').trim(),
                note: (input.note ?? '').trim(),
                createdAt: new Date().toISOString(),
            };
            return {
                ...profile,
                song: { versions: [...profile.song.versions, entry], currentVersionId: entry.id },
            };
        });
    }
    async restoreSongVersion(userId, versionId) {
        return this.write(userId, (profile) => {
            const previous = profile.song.versions.find((version) => version.id === versionId);
            if (previous === undefined)
                throw new Error('THAT TRACK IS NOT IN THE HISTORY.');
            const version = profile.song.versions.length + 1;
            const entry = {
                id: (0, ids_1.createLocalId)('song-version'),
                version,
                src: previous.src,
                title: previous.title,
                credit: previous.credit,
                note: `RESTORED FROM V${previous.version}`,
                createdAt: new Date().toISOString(),
                restoredFromVersion: previous.version,
            };
            return {
                ...profile,
                song: { versions: [...profile.song.versions, entry], currentVersionId: entry.id },
            };
        });
    }
    async setTagVisibility(userId, tagId, hidden) {
        return this.write(userId, (profile) => {
            const target = profile.tags.find((tag) => tag.id === tagId);
            // Approving a tag the owner gave themselves retires their other self-given
            // ones: a page may show exactly one of its own (see ./visibility.ts).
            const retireSelf = !hidden && target !== undefined && (0, visibility_1.isSelfGivenTag)(target, userId);
            return {
                ...profile,
                tags: profile.tags.map((tag) => {
                    if (tag.id === tagId)
                        return { ...tag, hidden };
                    if (retireSelf && (0, visibility_1.isSelfGivenTag)(tag, userId))
                        return { ...tag, hidden: true };
                    return tag;
                }),
            };
        });
    }
    async giveTag(userId, input) {
        const problem = (0, visibility_1.validateTagLabel)(input.label);
        if (problem !== undefined)
            throw new Error(problem);
        const label = input.label.trim().toUpperCase();
        return this.write(userId, (profile) => {
            if (profile.tags.some((tag) => tag.label === label)) {
                throw new Error('THAT TAG IS ALREADY ON THIS PROFILE.');
            }
            const tag = {
                id: (0, ids_1.createLocalId)('given-tag'),
                label,
                colour: input.colour,
                givenBy: input.givenBy,
                givenAt: new Date().toISOString(),
                // The house account's tags arrive approved - the admin does not wait on
                // anybody - and everything else waits for the owner (see ./visibility.ts).
                hidden: !(0, visibility_1.tagArrivesApproved)(input.givenBy),
            };
            return { ...profile, tags: [...profile.tags, tag] };
        });
    }
    async removeTag(userId, tagId) {
        return this.write(userId, (profile) => ({
            ...profile,
            tags: profile.tags.filter((tag) => tag.id !== tagId),
        }));
    }
    async addComment(userId, input) {
        const problem = (0, visibility_1.validateProfileComment)(input.body);
        if (problem !== undefined)
            throw new Error(problem);
        return this.write(userId, (profile) => {
            let version;
            let song;
            if (input.kind === 'avatar') {
                version = (0, visibility_1.avatarVersionById)(profile, input.avatarVersionId) ?? (0, visibility_1.currentAvatarVersion)(profile);
                if (version === undefined)
                    throw new Error('THERE IS NO PICTURE ON THIS PROFILE YET.');
            }
            if (input.kind === 'song') {
                song = (0, visibility_1.songVersionById)(profile, input.songVersionId) ?? (0, visibility_1.currentSongVersion)(profile);
                if (song === undefined)
                    throw new Error('THERE IS NO SONG ON THIS PROFILE YET.');
            }
            const comment = {
                id: (0, ids_1.createLocalId)('profile-comment'),
                kind: input.kind,
                author: input.author,
                body: input.body.trim(),
                createdAt: new Date().toISOString(),
                // The version is captured at write time: later changes never re-point it.
                ...(version === undefined ? {} : { avatarVersionId: version.id, avatarVersionNumber: version.version }),
                ...(song === undefined ? {} : { songVersionId: song.id, songVersionNumber: song.version }),
            };
            return { ...profile, comments: [...profile.comments, comment] };
        });
    }
    /**
     * Every comment the store holds, newest first, with the page it was left on.
     *
     * The board shows these as threads of their own (app/lib/forum/profile-threads.ts), so this is the
     * one read that feeds it. A page whose owner has switched comments off is left out: the switch is
     * about the page carrying comments at all, and the board is a reading of those pages.
     */
    async listCommentFeed(limit = 200) {
        const profiles = ensureState();
        return Object.values(profiles)
            .filter((profile) => profile.visibility.showProfileComments)
            .flatMap((profile) => profile.comments.map((comment) => ({
            comment,
            userId: profile.userId,
            displayName: profile.displayName,
        })))
            .sort((a, b) => b.comment.createdAt.localeCompare(a.comment.createdAt))
            .slice(0, limit);
    }
    /**
     * The owner's pin on a comment the page carries.
     *
     * Nothing about the comment changes but the mark and the moment it was taken: the words, the
     * byline and the time stay exactly as their author filed them, which is the whole point of a
     * pin being a separate thing rather than an edit. Any of the three kinds can carry one - the
     * page's own remarks, the picture's and the track's - because the feed that runs under the
     * columns carries all three, so a pin on a drawing's remark has somewhere to lead.
     */
    async setCommentPin(userId, commentId, pinned) {
        return this.write(userId, (profile) => {
            const target = profile.comments.find((comment) => comment.id === commentId);
            if (target === undefined)
                throw new Error('THAT COMMENT IS NOT ON THIS PROFILE.');
            return {
                ...profile,
                comments: profile.comments.map((comment) => comment.id === commentId
                    ? {
                        ...comment,
                        ...(pinned ? { pinned: true, pinnedAt: new Date().toISOString() } : { pinned: false, pinnedAt: undefined }),
                    }
                    : comment),
            };
        });
    }
    subscribe(listener) {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    }
    /**
     * The heartbeat: called as soon as somebody signs in, every minute after that,
     * and whenever the tab comes back to the front.
     */
    async markSeen(userId) {
        return commitPresence({ userId, lastSeenAt: new Date().toISOString(), online: true });
    }
    /**
     * The goodbye: the tab is closing, or the visitor signed out.
     *
     * `lastSeenAt` keeps the moment they were last around - that is what turns the
     * dot yellow instead of red - and saying goodbye twice never pushes it forward.
     */
    async markOffline(userId) {
        const previous = ensurePresence()[userId];
        const stillOnline = previous === undefined || previous.online;
        return commitPresence({
            userId,
            lastSeenAt: stillOnline ? new Date().toISOString() : (previous?.lastSeenAt ?? new Date().toISOString()),
            online: false,
        });
    }
    async getPresence(userId) {
        return ensurePresence()[userId] ?? null;
    }
    /**
     * No ids means everything this store knows, which is what the board wants. A person with their lamp off is left out, as the
     * database's rule leaves them out (the provider holds the reader's own lamp itself, so nothing here needs to know who is asking).
     */
    async listPresence(userIds) {
        const profiles = ensureState();
        const shown = presenceSnapshot().filter((record) => profiles[record.userId]?.visibility.showOnline === true);
        if (userIds === undefined || userIds.length === 0)
            return shown;
        const wanted = new Set(userIds);
        return shown.filter((record) => wanted.has(record.userId));
    }
    subscribePresence(listener) {
        presenceListeners.add(listener);
        return () => {
            presenceListeners.delete(listener);
        };
    }
    /**
     * The mock live room holds this tab alone: it is always connected, and the only account in it is the
     * one signed in here (other local test accounts read as offline until they sign in in this tab).
     */
    subscribeLive(listener) {
        liveListeners.add(listener);
        listener(liveRoom());
        return () => {
            liveListeners.delete(listener);
        };
    }
    trackLive(userId, state) {
        liveSelf = { userId, state };
        for (const listener of liveListeners)
            listener(liveRoom());
    }
    untrackLive() {
        liveSelf = null;
        for (const listener of liveListeners)
            listener(liveRoom());
    }
    async clearLocalProfiles() {
        state = {};
        persist();
        clearPresence();
        for (const profile of Object.values(ensureState())) {
            for (const listener of listeners)
                listener(profile);
        }
    }
}
const liveListeners = new Set();
let liveSelf = null;
function liveRoom() {
    return liveSelf === null ? {} : { [liveSelf.userId]: liveSelf.state };
}
let mockProfileRepository = null;
function getMockProfileRepository() {
    if (mockProfileRepository === null)
        mockProfileRepository = new MockProfileRepository();
    return mockProfileRepository;
}
/** Test helper: wipes every profile this browser holds. */
function resetMockProfiles() {
    state = {};
    persist();
    clearPresence();
}
