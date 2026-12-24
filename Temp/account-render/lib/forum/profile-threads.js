"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profileCommentThreads = profileCommentThreads;
exports.profileCommentAsForumComment = profileCommentAsForumComment;
const anchors_1 = require("./anchors");
const site_author_1 = require("./site-author");
const tags_1 = require("./tags");
/**
 * Profile comments, as the board's own threads.
 *
 * A profile is commentable in three places, and each is a subject of its own: the page, one of its
 * pictures, and the track beside the picture. This turns the comments the profile store holds into
 * one thread per subject that carries any, so the board shows them where everything else is read -
 * filterable as `PROFILE COMMENTS`, searchable by the words in them, tagged from those words, and
 * answerable.
 *
 * Nothing is invented here. The title comes off the anchor, the body is the auto-filed marker an
 * item's own thread carries (so the header credits the site rather than the first commenter, see
 * ./site-author.ts), and the tags are read out of the comments' own text by the same rule that tags
 * a post - which is what lets the board's tag filter and its search reach a profile comment at all.
 *
 * The comments stay where they are: writing one is still a profile write, which is what keeps the
 * owner's comments switch and a pinned remark working (`ForumProvider.addProfileComment`).
 */
function profileCommentThreads(entries) {
    const groups = new Map();
    for (const entry of entries) {
        const target = {
            userId: entry.userId,
            displayName: entry.displayName,
            kind: entry.comment.kind,
            ...(entry.comment.kind === 'avatar' && entry.comment.avatarVersionId !== undefined
                ? { versionId: entry.comment.avatarVersionId, ...(entry.comment.avatarVersionNumber === undefined ? {} : { versionNumber: entry.comment.avatarVersionNumber }) }
                : {}),
            ...(entry.comment.kind === 'song' && entry.comment.songVersionId !== undefined
                ? { versionId: entry.comment.songVersionId, ...(entry.comment.songVersionNumber === undefined ? {} : { versionNumber: entry.comment.songVersionNumber }) }
                : {}),
        };
        const id = (0, anchors_1.profileAnchorId)(target);
        const comment = profileCommentAsForumComment(entry.comment, id);
        const existing = groups.get(id);
        if (existing === undefined) {
            groups.set(id, { target, comments: [comment], latest: entry.comment.createdAt });
            continue;
        }
        existing.comments.push(comment);
        if (entry.comment.createdAt > existing.latest)
            existing.latest = entry.comment.createdAt;
    }
    return [...groups.values()]
        .map((group) => {
        const anchor = (0, anchors_1.profileAnchor)(group.target);
        const comments = [...group.comments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return {
            id: anchor.id,
            title: (0, anchors_1.autoThreadTitle)(anchor),
            body: anchors_1.AUTO_FILED_BODY,
            // The credit the header draws for an item-owned thread: the site, whose page is collecting
            // the comments (./site-author.ts reads the empty body and answers with SITE_AUTHOR).
            author: site_author_1.SITE_AUTHOR,
            createdAt: group.latest,
            anchor,
            // Tags read out of the comments themselves, so a profile comment is findable by what it says
            // exactly as a post is.
            tags: (0, tags_1.deriveTags)({ text: comments.map((comment) => comment.body).join('\n'), maxTags: 6 }),
            comments,
            origin: 'user',
        };
    })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
/** One profile comment as the board's own kind of comment: the same words, in the thread's terms. */
function profileCommentAsForumComment(comment, threadId) {
    return {
        id: `profile-comment:${comment.id}`,
        threadId,
        body: comment.body,
        author: comment.author,
        createdAt: comment.createdAt,
        // A profile comment carries no board tags of its own: the tags on its thread are read out of the
        // words by `profileCommentThreads`, so there is nothing to add here.
        tags: [],
    };
}
