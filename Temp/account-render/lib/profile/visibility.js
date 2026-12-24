"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PROFILE_TAG_COLOUR = exports.DEFAULT_PROFILE_TAG = exports.TAGS_BEFORE_EXPANDING = exports.DEFAULT_VISIBILITY = void 0;
exports.withVisibilityDefaults = withVisibilityDefaults;
exports.avatarVersionsOldestFirst = avatarVersionsOldestFirst;
exports.avatarVersionsNewestFirst = avatarVersionsNewestFirst;
exports.currentAvatarVersion = currentAvatarVersion;
exports.avatarVersionById = avatarVersionById;
exports.songVersionsOldestFirst = songVersionsOldestFirst;
exports.songVersionsNewestFirst = songVersionsNewestFirst;
exports.currentSongVersion = currentSongVersion;
exports.songVersionById = songVersionById;
exports.canCommentOnSong = canCommentOnSong;
exports.songComments = songComments;
exports.visibleSongComments = visibleSongComments;
exports.commentsForSongVersion = commentsForSongVersion;
exports.commentCountForSongVersion = commentCountForSongVersion;
exports.songVersionLabel = songVersionLabel;
exports.songAsPlayerTrack = songAsPlayerTrack;
exports.visibleGivenTags = visibleGivenTags;
exports.isDefaultTag = isDefaultTag;
exports.defaultProfileTag = defaultProfileTag;
exports.isAdminGivenTag = isAdminGivenTag;
exports.isSelfGivenTag = isSelfGivenTag;
exports.isApprovedTag = isApprovedTag;
exports.approvedTags = approvedTags;
exports.pendingTags = pendingTags;
exports.visibleFeedComments = visibleFeedComments;
exports.tagArrivesApproved = tagArrivesApproved;
exports.canGiveTag = canGiveTag;
exports.canCommentOnPicture = canCommentOnPicture;
exports.canCommentOnProfile = canCommentOnProfile;
exports.profileComments = profileComments;
exports.avatarComments = avatarComments;
exports.hiddenProfileCommentCount = hiddenProfileCommentCount;
exports.visibleProfileComments = visibleProfileComments;
exports.visibleAvatarComments = visibleAvatarComments;
exports.commentsForVersion = commentsForVersion;
exports.commentCountForVersion = commentCountForVersion;
exports.hiddenTagCount = hiddenTagCount;
exports.validateBio = validateBio;
exports.validateCountry = validateCountry;
exports.validateStatus = validateStatus;
exports.validateProfileComment = validateProfileComment;
exports.validateTagLabel = validateTagLabel;
exports.validateAvatarNote = validateAvatarNote;
exports.validateSongTitle = validateSongTitle;
exports.validateSongCredit = validateSongCredit;
exports.validateNameColour = validateNameColour;
const builtin_account_1 = require("../auth/builtin-account");
const site_author_1 = require("../forum/site-author");
const controls_1 = require("../ui/controls");
const name_colours_1 = require("./name-colours");
const countries_1 = require("./countries");
const types_1 = require("./types");
/**
 * Profile privacy defaults and the selectors that enforce them.
 *
 * Everything was off for a new account until its owner switched it on (SPEC-privacy-phase-1.md, Luke's privacy plan); since 2026-11-16
 * PROFILE COMMENTS and MY LISTENING start on too (SPEC-privacy-decisions.md), and the database's column defaults are to say the same (a
 * migration drafted, waiting for Luke's typed OK). The rest are still off.
 */
exports.DEFAULT_VISIBILITY = {
    showTags: false,
    // On since 2026-11-16, Luke's choice ("looser on the privacy ... regarding the comments"): a new profile takes comments.
    showProfileComments: true,
    showAvatarComments: false,
    showSongComments: false,
    // On since 2026-11-16, Luke's choice, with the comments above.
    showListening: true,
    // On since 2026-11-07, Luke's choice: the site is for seeing who's about. The other switches stay off.
    showOnline: true,
    // On by default, Luke's choice (2026-11-16, SPEC-room-chat-discuss.md): room chat shows on the DISCUSS page of what played.
    roomChatOnDiscuss: true,
};
function withVisibilityDefaults(visibility) {
    return { ...exports.DEFAULT_VISIBILITY, ...visibility };
}
function avatarVersionsOldestFirst(profile) {
    return [...profile.avatar.versions].sort((a, b) => a.version - b.version);
}
function avatarVersionsNewestFirst(profile) {
    return avatarVersionsOldestFirst(profile).reverse();
}
function currentAvatarVersion(profile) {
    if (profile === null || profile.avatar.currentVersionId === null)
        return undefined;
    return profile.avatar.versions.find((version) => version.id === profile.avatar.currentVersionId);
}
function avatarVersionById(profile, versionId) {
    if (versionId === undefined)
        return undefined;
    return profile.avatar.versions.find((version) => version.id === versionId);
}
/* The song beside the picture: the same selectors, one track instead of one drawing - */
function songVersionsOldestFirst(profile) {
    return [...profile.song.versions].sort((a, b) => a.version - b.version);
}
function songVersionsNewestFirst(profile) {
    return songVersionsOldestFirst(profile).reverse();
}
function currentSongVersion(profile) {
    if (profile === null || profile.song.currentVersionId === null)
        return undefined;
    return profile.song.versions.find((version) => version.id === profile.song.currentVersionId);
}
function songVersionById(profile, versionId) {
    if (versionId === undefined)
        return undefined;
    return profile.song.versions.find((version) => version.id === versionId);
}
/** Whether the song may be commented on: the same rule as the picture. */
function canCommentOnSong(owner, visibility) {
    return owner || visibility.showSongComments;
}
function songComments(profile) {
    return profile.comments.filter((comment) => comment.kind === 'song');
}
function visibleSongComments(profile) {
    return profile.visibility.showSongComments ? songComments(profile) : [];
}
function commentsForSongVersion(profile, version) {
    return songComments(profile).filter((comment) => comment.songVersionId === version.id);
}
function commentCountForSongVersion(profile, version) {
    return commentsForSongVersion(profile, version).length;
}
/** How many comments a song version is holding, for the history rows. */
function songVersionLabel(profile, version) {
    return version.id === profile.song.currentVersionId ? `V${version.version} (CURRENT)` : `V${version.version}`;
}
/**
 * The one track an account wears, as the player wants it.
 *
 * The profile page hands this to the site's player rather than drawing a second audio
 * element, so pressing play beside a picture plays that track in the bar at the bottom
 * of the window - and keeps playing it while the reader moves on.
 */
function songAsPlayerTrack(profile, version) {
    return {
        id: `profile-song-${version.id}`,
        title: version.title.length === 0 ? `${profile.displayName}'s TRACK` : version.title,
        credit: version.credit.length === 0 ? profile.displayName : version.credit,
        kind: `PROFILE SONG :: V${version.version}`,
        src: version.src,
        length: '--:--',
        shelf: 'bucket',
    };
}
/** Tags a visitor is allowed to see: the global switch, then the per-tag switch. */
function visibleGivenTags(profile) {
    if (!profile.visibility.showTags)
        return [];
    return profile.tags.filter((tag) => !tag.hidden);
}
/**
 * Tag rules, in one place, because three surfaces have to agree: the profile page's
 * tag list, the account page's summary and the customiser.
 *
 *   - a tag is *pending* until the profile's owner approves it. `hidden` is that
 *     flag in the store, which is what the database column has always meant, so no
 *     schema change is needed - approving is simply switching it off;
 *   - a tag the house account gives arrives approved. The admin does not need the
 *     approval of the person they are tagging, and may give as many as they like;
 *   - the owner may show exactly one tag they gave themselves, so a page cannot be
 *     stacked with its own badges. The store enforces that on approval, in both
 *     implementations (see the profile repositories), so every surface inherits it.
 */
exports.TAGS_BEFORE_EXPANDING = 6;
/**
 * The tag every account is given on arrival.
 *
 * A profile opens empty: no picture, no bio, no tags. That is honest, but it is also a page with
 * nothing on it to say what this place is, and the tag list is the first part of it a visitor reads.
 * So one tag is filed for every account the moment its profile exists - `NEW HERE`, given by the
 * house account, which is the only giver whose tags arrive already approved (see
 * `isAdminGivenTag` below).
 *
 * It is deliberately not a label an owner has to clear before the page looks like theirs: it is the
 * one tag they can delete, and the customiser's tag box already offers that. What it is for is the
 * first minute - a guest opening a fresh profile sees that tags are a thing here and that somebody
 * has been paying attention, rather than an empty heading.
 *
 * The id is fixed and readable rather than generated, because it has to be recognisable across
 * stores: a profile loaded from localStorage, from Supabase or from a mock all carry the *same*
 * row, so `isDefaultTag` can recognise it and no store ends up with a second one.
 */
exports.DEFAULT_PROFILE_TAG = {
    id: 'tag-default-new-here',
    label: 'NEW HERE',
};
/**
 * The default tag's colour: the site's own Royal Blue.
 *
 * Taken from `ACCENT_COLOUR` rather than written out again, because it is the same dye the swatch
 * declares for `ena` and a second copy of `#1d3ca6` is a second thing to move when the palette does.
 * A profile's first tag is the archive's welcome, so it wears the archive's colour.
 */
exports.DEFAULT_PROFILE_TAG_COLOUR = controls_1.ACCENT_COLOUR;
/** A tag is the welcome one when it is the tag above - matched on the id, not on the words. */
function isDefaultTag(tag) {
    return tag.id === exports.DEFAULT_PROFILE_TAG.id;
}
/**
 * The welcome tag, stamped for one account at one moment.
 *
 * Built here rather than in either repository so the mock store and Supabase file *the same row*:
 * two implementations that each wrote their own id would drift the first time one of them changed a
 * word, which is exactly the bug the shared id above exists to prevent.
 *
 * The id is a constant rather than derived from the owner, because one account has one welcome: a
 * profile is only ever built empty once, and a second one would be a bug rather than a feature. The
 * Supabase side derives its uuid from the profile id purely so a re-run of the schema is idempotent;
 * the app never has to, because `emptyProfile` is the only thing that calls this.
 */
function defaultProfileTag(givenAt) {
    return {
        id: exports.DEFAULT_PROFILE_TAG.id,
        label: exports.DEFAULT_PROFILE_TAG.label,
        colour: exports.DEFAULT_PROFILE_TAG_COLOUR,
        // The house account gives it, so it arrives approved and is not the owner's own badge - the
        // "only one self-given tag shows" rule does not spend itself on a welcome.
        givenBy: site_author_1.SITE_AUTHOR,
        givenAt,
        hidden: false,
    };
}
/** The house account's tags: approved on arrival, and unlimited. */
function isAdminGivenTag(tag) {
    return tag.givenBy.id !== null && (0, builtin_account_1.isSiteAccount)(tag.givenBy.id);
}
/** A tag the profile's own owner gave themselves. */
function isSelfGivenTag(tag, ownerId) {
    return tag.givenBy.id === ownerId;
}
function isApprovedTag(tag) {
    return !tag.hidden;
}
/** Approved tags, oldest first: what the page's tag list shows. */
function approvedTags(profile) {
    return profile.tags.filter((tag) => !tag.hidden);
}
/** Waiting on the owner. Only the owner's view lists these. */
function pendingTags(profile) {
    return profile.tags.filter((tag) => tag.hidden);
}
/**
 * Every comment the page shows *this* reader: the profile's own, the picture's and the track's.
 *
 * `visibleProfileComments` answers for one list - the panel at the foot of the page - and the
 * feed that runs under the columns carries all three, so it needs its own answer. Each kind is
 * gated by the owner's switch for that thread, exactly as the element threads are gated
 * individually (see `visibleElementComments`); the owner's own view of it is simply
 * `profile.comments`, since the owner has nothing hidden from themselves.
 */
function visibleFeedComments(profile) {
    const visibility = withVisibilityDefaults(profile.visibility);
    return profile.comments.filter((comment) => {
        if (comment.kind === 'profile')
            return visibility.showProfileComments;
        if (comment.kind === 'avatar')
            return visibility.showAvatarComments;
        return visibility.showSongComments;
    });
}
/**
 * Whether a tag has to wait for the owner before anybody sees it.
 *
 * Everything except the house account's own tags does - including a tag the owner
 * gives themselves, which still has to be approved (and retires their previous
 * self-given one when it is).
 */
function tagArrivesApproved(giver) {
    return giver.id !== null && (0, builtin_account_1.isSiteAccount)(giver.id);
}
/**
 * Whether the "give this profile a tag" box is offered.
 *
 * The owner always gets it, so tagging your own profile works exactly like
 * tagging somebody else's; a visitor gets it only while the owner lets tags
 * through, so a profile that hides them does not quietly collect more.
 */
function canGiveTag(owner, visibility) {
    return owner || visibility.showTags;
}
/** Whether the picture may be commented on: the same rule as the profile itself. */
function canCommentOnPicture(owner, visibility) {
    return owner || visibility.showAvatarComments;
}
/**
 * Whether the comment box on the profile itself is offered.
 *
 * Same rule as tags: the owner can always leave a comment on their own page, and
 * visitors only while comments are switched on.
 */
function canCommentOnProfile(owner, visibility) {
    return owner || visibility.showProfileComments;
}
function profileComments(profile) {
    return profile.comments.filter((comment) => comment.kind === 'profile');
}
function avatarComments(profile) {
    return profile.comments.filter((comment) => comment.kind === 'avatar');
}
/**
 * How many of the profile's own comments its visitors cannot see: all of them while the switch is off, none
 * while it is on (the switch is the only thing that hides one). Told to the owner, who sees them all.
 *
 * The page used to work this out as "every comment minus the ones on screen", but the owner's screen holds
 * every comment, so the answer was always 0 and the line never showed (found 2026-10-25).
 */
function hiddenProfileCommentCount(profile) {
    return profile.visibility.showProfileComments ? 0 : profileComments(profile).length;
}
function visibleProfileComments(profile) {
    return profile.visibility.showProfileComments ? profileComments(profile) : [];
}
function visibleAvatarComments(profile) {
    return profile.visibility.showAvatarComments ? avatarComments(profile) : [];
}
function commentsForVersion(profile, version) {
    return avatarComments(profile).filter((comment) => comment.avatarVersionId === version.id);
}
function commentCountForVersion(profile, version) {
    return commentsForVersion(profile, version).length;
}
/** Owner-side view: the customiser always sees everything, hidden or not. */
function hiddenTagCount(profile) {
    return profile.tags.filter((tag) => tag.hidden).length;
}
function validateBio(bio) {
    if (bio.length > types_1.MAX_BIO_LENGTH)
        return `BIO MUST BE ${types_1.MAX_BIO_LENGTH} CHARACTERS OR FEWER.`;
    return undefined;
}
function validateCountry(country) {
    // Empty is a real choice - a profile with no flag - so only a value the list does not hold is a
    // problem. `normalizeCountryCode` is the lenient read; this is the strict one, applied where a
    // reader could otherwise file anything at all: the customiser's picker and the repository.
    if (country.length > 0 && !(0, countries_1.isCountryCode)(country))
        return 'CHOOSE A COUNTRY FROM THE LIST.';
    return undefined;
}
function validateStatus(status) {
    if (status.length > types_1.MAX_STATUS_LENGTH)
        return `STATUS MUST BE ${types_1.MAX_STATUS_LENGTH} CHARACTERS OR FEWER.`;
    return undefined;
}
function validateProfileComment(body) {
    const trimmed = body.trim();
    if (trimmed.length < 2)
        return 'COMMENT IS TOO SHORT.';
    if (trimmed.length > types_1.MAX_COMMENT_LENGTH)
        return `COMMENT MUST BE ${types_1.MAX_COMMENT_LENGTH} CHARACTERS OR FEWER.`;
    return undefined;
}
function validateTagLabel(label) {
    const trimmed = label.trim();
    if (trimmed.length < 2)
        return 'TAG IS TOO SHORT.';
    if (trimmed.length > types_1.MAX_TAG_LABEL_LENGTH)
        return `TAG MUST BE ${types_1.MAX_TAG_LABEL_LENGTH} CHARACTERS OR FEWER.`;
    return undefined;
}
function validateAvatarNote(note) {
    if (note.length > types_1.MAX_COMMENT_LENGTH)
        return `NOTE MUST BE ${types_1.MAX_COMMENT_LENGTH} CHARACTERS OR FEWER.`;
    return undefined;
}
function validateSongTitle(title) {
    const trimmed = title.trim();
    if (trimmed.length === 0)
        return 'THE TRACK NEEDS A TITLE.';
    if (trimmed.length > types_1.MAX_SONG_TITLE_LENGTH) {
        return `TITLES MUST BE ${types_1.MAX_SONG_TITLE_LENGTH} CHARACTERS OR FEWER.`;
    }
    return undefined;
}
function validateSongCredit(credit) {
    if (credit.length > types_1.MAX_SONG_CREDIT_LENGTH) {
        return `CREDITS MUST BE ${types_1.MAX_SONG_CREDIT_LENGTH} CHARACTERS OR FEWER.`;
    }
    return undefined;
}
/** A name colour is either empty (the default) or one of the eight dyes. */
function validateNameColour(colour) {
    if (colour.length === 0)
        return undefined;
    return (0, name_colours_1.isNameColour)(colour) ? undefined : 'THAT COLOUR IS NOT ON THE SWATCH.';
}
