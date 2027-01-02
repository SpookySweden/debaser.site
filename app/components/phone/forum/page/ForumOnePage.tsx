'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { isSiteAccount } from '../../../../lib/auth/builtin-account';
import { commentDomId, findBoardPost, readBoardAddress, threadDomId } from '../../../../lib/forum/anchors';
import { readBoardPlace } from '../../../../lib/forum/board-address';
import { selectBoardThreads } from '../../../../lib/forum/board-query';
import { agoWords, findPosts, isPost, lastSaid, lie, LIE_OPEN, newOn } from '../../../../lib/forum/one-page';
import { NEW_POST } from '../../../../lib/forum/phone-drafts';
import type { ForumComment, ForumThread } from '../../../../lib/forum/types';
import { openReport } from '../../../../lib/moderation/moderation-windows';
import { phoneThreadHref } from '../../../../lib/phone/phone-href';
import AddToLetterKey from '../../../AddToLetterKey';
import { useAuth } from '../../../AuthProvider';
import { useComms } from '../../../CommsProvider';
import DiscFoot from '../../../disc/DiscFoot';
import { ThreadPinControl } from '../../../ForumPinPanel';
import { CommentModeration, ThreadModeration } from '../../../ForumModerationControls';
import { useForum } from '../../../ForumProvider';
import { ModToolsKey } from '../../../ModerationKeys';
import { useModeration } from '../../../ModerationProvider';
import { usePresenceDirectory } from '../../../PresenceProvider';
import PhoneLinks from '../../PhoneLinks';
import PhoneSheet, { usePhoneSheet } from '../../PhoneSheet';
import ForumPost, { type Reached } from './ForumPost';
import ForumWriter from './ForumWriter';
import { changeVisit, useVisit } from './visit';
import './forum-page.css';

/** Posts on the cover at most: it takes a quarter of the screen and no more. */
const COVER = 3;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * Goes to the spot of the page that `spot` names, once what was asked for is drawn. A long way is not flown through: one is put down
 * a screen before the end and glides from there. It moves the page alone: `scrollIntoView` moves whatever holds it too, and with it
 * the record went up and off the screen.
 */
const go = (spot: (page: Element) => number | null) =>
  window.requestAnimationFrame(() =>
    window.requestAnimationFrame(() => {
      const page = document.querySelector('.disc-page[data-up]');
      const to = page === null ? null : spot(page);
      if (page === null || to === null) return;
      const way = to - page.scrollTop;
      if (Math.abs(way) > page.clientHeight * 2) page.scrollTo({ top: to - Math.sign(way) * page.clientHeight, behavior: 'instant' });
      page.scrollTo({ top: to, behavior: calm() ? 'instant' : 'smooth' });
    }),
  );
/** Where something begins on the page, under the head. */
const glideTo = (id: string) =>
  go((page) => {
    const goal = document.getElementById(id);
    return goal === null ? null : page.scrollTop + goal.getBoundingClientRect().top - page.getBoundingClientRect().top - parseFloat(getComputedStyle(goal).scrollMarginTop);
  });
const toTop = () => go(() => 0);
/** To the line one answers on, in the middle of the page, ready to be written on. */
const glideToField = (threadId: string) =>
  go((page) => {
    const field = document.querySelector<HTMLTextAreaElement>(`[data-fp-field="${CSS.escape(threadId)}"]`);
    if (field === null) return null;
    field.focus({ preventScroll: true });
    return page.scrollTop + field.getBoundingClientRect().top - page.getBoundingClientRect().top - page.clientHeight / 2;
  });

const onHash = (hear: () => void) => {
  window.addEventListener('hashchange', hear);
  return () => window.removeEventListener('hashchange', hear);
};
/** The moment the words of time are reckoned from; a new one each minute. */
const onMinute = (hear: () => void) => {
  const timer = window.setInterval(hear, 30000);
  return () => window.clearInterval(timer);
};
const minute = () => Math.floor(Date.now() / 60000) * 60000;

type Sheet = { kind: 'new' } | { kind: 'find' } | ({ kind: 'more' } & Reached);

/** What one reaches for and is not shown: behind the three dots at the end of somebody's line. */
function More({ thread, one, onAnswer, onDone }: Reached & { onAnswer: () => void; onDone: (then: () => void) => void }) {
  const { user } = useAuth();
  const { role } = useModeration();
  const [copied, setCopied] = useState<string | null>(null);
  const author = (one ?? thread).author;
  const words = one === undefined ? `${thread.title} :: ${thread.body}` : one.body;
  const copy = () => {
    const address = `${window.location.origin}/forum#${one === undefined ? threadDomId(thread.id) : commentDomId(one.id)}`;
    navigator.clipboard.writeText(address).then(
      () => setCopied('COPIED. SEND IT TO SOMEBODY.'),
      () => setCopied(address),
    );
  };
  const title = (one === undefined ? thread.title : one.body.replace(/\s+/g, ' ').trim()).slice(0, 60) || 'A POST';
  return (
    <>
      <h2 className="fp-title">{author.displayName}</h2>
      <button type="button" className="fp-line" onClick={onAnswer} data-explain="Writes an answer to this person.">
        ANSWER
      </button>
      <AddToLetterKey thing={one === undefined ? { kind: 'thread', ref: thread.id, title } : { kind: 'post', ref: one.id, title }} className="fp-line" label="PUT IT IN A LETTER" />
      <button type="button" className="fp-line" onClick={copy} data-explain="Copies a link that leads here, to send to somebody.">
        COPY A LINK TO THIS
      </button>
      {copied !== null ? (
        <p role="status" className="fp-small">
          {copied}
        </p>
      ) : null}
      {user !== null && author.id !== null && author.id !== user.id ? (
        <button
          type="button"
          className="fp-line"
          onClick={() => onDone(() => openReport({ accountId: author.id as string, name: author.displayName, context: { kind: one === undefined ? 'thread' : 'reply', id: (one ?? thread).id, text: words } }))}
          data-report-key
          data-explain="Tells the moderators what is wrong with this. The person is not told who did."
        >
          REPORT
        </button>
      ) : null}
      {role.moderator ? (
        <div className="fp-moderator">
          <ModToolsKey />
          {one === undefined ? (
            <>
              <ThreadModeration thread={thread} />
              <ThreadPinControl thread={thread} />
            </>
          ) : (
            <CommentModeration comment={one} />
          )}
        </div>
      ) : null}
    </>
  );
}

function Find({ threads, onGo }: { threads: readonly ForumThread[]; onGo: (thread: ForumThread) => void }) {
  const [asked, setAsked] = useState('');
  const found = findPosts(threads, asked);
  return (
    <>
      <div className="fp-field">
        <input value={asked} type="search" enterKeyHint="search" placeholder="A word, a name, a tag" aria-label="Find a post" onChange={(event) => setAsked(event.target.value)} data-fp-find />
      </div>
      {found.map((each) => (
        <button key={each.id} type="button" className="fp-line" onClick={() => onGo(each)} data-explain="Goes to this post.">
          {each.title}
        </button>
      ))}
      {found.length === 0 ? <p className="fp-words">Nothing with that word.</p> : null}
    </>
  );
}

/**
 * FORUM on the phone (docs/phone.md, "FORUM, one page"): a short cover of what is new, then every post whole, new first, a band that
 * says one has seen it all, and what was there before, down to the first post. The thumb only ever goes up. `postId`: the page at the
 * address of one post: that post first, and under it the rest; for somebody without a name only that one, and a line that leads on.
 */
export default function ForumOnePage({ postId }: { postId?: string }) {
  const forum = useForum();
  const router = useRouter();
  const pathname = usePathname() ?? '/m/forum';
  const words = useSearchParams();
  const { status } = useAuth();
  const { accounts } = useComms();
  const presence = usePresenceDirectory();
  const now = useSyncExternalStore(onMinute, minute, () => 0);
  const { now: visit, threads, me, bring } = useVisit(LIE_OPEN);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [to, setTo] = useState<Record<string, ForumComment | undefined>>({});
  const close = usePhoneSheet(sheet !== null, () => setSheet(null));
  const place = readBoardPlace(new URLSearchParams(words.toString()));
  const tags = place?.tags ?? [];

  // An address with a `#`: a post, an answer, a tag. One's own page for it; on that page the answer itself.
  const hash = useSyncExternalStore(onHash, () => window.location.hash, () => '');
  const address = readBoardAddress(hash);
  const answer = address?.kind === 'comment' ? findBoardPost(forum.threads, address) : null;
  const goTo = postId !== undefined || address === null ? null : address.kind === 'tag' ? `${pathname}?tags=${encodeURIComponent(address.key)}` : address.kind === 'thread' ? phoneThreadHref(address.id) : answer === null ? null : phoneThreadHref(answer.thread.id, answer.commentId);
  useEffect(() => {
    if (goTo !== null) router.replace(goTo);
  }, [goTo, router]);
  const wanted = postId !== undefined && address?.kind === 'comment' ? address.id : undefined;
  const settledOnce = visit !== null;
  useEffect(() => {
    if (wanted === undefined || postId === undefined || !settledOnce) return;
    changeVisit((old) => (old.whole.includes(postId) ? {} : { whole: [...old.whole, postId] }));
    glideTo(commentDomId(wanted));
  }, [wanted, postId, settledOnce]);

  if (visit === null) return <p className="fp-small">{forum.loadError ?? 'READING THE BOARD'}</p>;

  const lying = lie(threads, visit.settled, me);
  const pinned = (each: ForumThread) => forum.pinForThread(each.id) !== undefined;
  const narrowed = tags.length === 0 ? null : new Set(selectBoardThreads([...threads], { query: '', sourceFilter: 'all', tagKeys: tags, tagMatchMode: place?.match ?? 'any', sortMode: 'new', topFrame: 'all', postsOnly: true }).map((each) => each.id));
  const wantedHere = (each: ForumThread) => each.id !== postId && (narrowed === null || narrowed.has(each.id));
  const fresh = lying.fresh.filter(wantedHere);
  const before = lying.before.filter(wantedHere);
  const alone = postId === undefined ? undefined : threads.find((each) => each.id === postId && isPost(each));
  const stranger = alone !== undefined && status !== 'signed-in' && status !== 'loading';
  const open = before.slice(0, visit.open);
  const covered = lying.fresh.filter((each) => visit.settled.fresh.includes(each.id) && wantedHere(each));
  const here = accounts.filter((each) => each.id !== me && !isSiteAccount(each.id) && presence.statusFor(each.id) === 'online');

  /** A pinned post that lies short is whole for who goes to it. */
  const unfold = (id: string) => {
    if (forum.pinForThread(id) !== undefined) changeVisit((old) => (old.whole.includes(id) ? {} : { whole: [...old.whole, id] }));
  };
  const answerTo = (thread: ForumThread, one?: ForumComment) => {
    setTo((old) => ({ ...old, [thread.id]: one }));
    unfold(thread.id);
    glideToField(thread.id);
  };
  /** To a post wherever it lies, also among the folded ones. */
  const show = (id: string) => {
    unfold(id);
    const at = before.findIndex((each) => each.id === id);
    // With a few after it, so that it can come up to the head.
    if (at >= visit.open) changeVisit(() => ({ open: at + 5 }));
    if (id !== postId && stranger) router.push(phoneThreadHref(id));
    else glideTo(threadDomId(id));
  };
  const post = (each: ForumThread) => (
    <ForumPost
      key={each.id}
      thread={each}
      marks={visit.settled.marks}
      me={me}
      now={now}
      whole={visit.whole.includes(each.id)}
      alone={each.id === postId}
      waits={lying.on.includes(each.id)}
      pinned={pinned(each)}
      onReach={(what) => setSheet({ kind: 'more', ...what })}
      to={to[each.id]}
      onTo={(one) => setTo((old) => ({ ...old, [each.id]: one }))}
    />
  );
  const waiting = (
    <button type="button" className="fp-waiting" onClick={() => { bring(); toTop(); }} data-fp-waiting data-explain="Shows what was written since you came in, at the top of the page.">
      {lying.waiting} NEW
    </button>
  );

  return (
    <PhoneLinks className="fp-page">
      {forum.loadError !== null ? <p className="fp-small">{forum.loadError}</p> : null}
      {postId === undefined && tags.length === 0 ? (
        <section className="fp-cover" aria-label="What is new">
          {here.length > 0 ? <p className="fp-small">HERE NOW: {here.map((each) => each.displayName).join(', ')}</p> : null}
          <p className="fp-small">{covered.length > 0 ? `${covered.length} NEW SINCE YOU WERE HERE` : Object.keys(visit.settled.marks).length === 0 ? 'THE NEWEST FIRST, DOWN TO THE VERY FIRST POST.' : 'NOTHING NEW SINCE YOU WERE HERE.'}</p>
          {covered.slice(0, COVER).map((each) => {
            const last = lastSaid(each, newOn(each, visit.settled.marks, me, now).answers, me);
            return (
              <button key={each.id} type="button" className="fp-row" onClick={() => show(each.id)} data-fp-row data-explain="Goes down to this post.">
                <strong>{each.title}</strong>
                <span className="fp-small fp-row-small">
                  <span>{last.words},</span>
                  <span>{agoWords(last.at, now)}</span>
                </span>
              </button>
            );
          })}
        </section>
      ) : null}
      {tags.length > 0 ? (
        <button type="button" className="fp-line" onClick={() => router.replace(pathname, { scroll: false })} data-explain="Shows every post again.">
          {fresh.length + before.length} WITH #{tags.join(' #')}. SHOW ALL ×
        </button>
      ) : null}
      {address?.kind === 'comment' && answer === null && forum.ready ? <p className="fp-small">THAT ANSWER IS NOT HERE ANY MORE.</p> : null}

      {alone !== undefined ? post(lying.fresh.concat(lying.before).find((each) => each.id === postId) ?? alone) : null}
      {stranger ? (
        <button type="button" className="fp-line" onClick={() => router.push('/m/forum')} data-explain="Shows what else people are talking about.">
          THE REST OF THE FORUM
        </button>
      ) : (
        <>
          {alone !== undefined ? (
            <p className="fp-band">
              <span>THE OTHER POSTS</span>
            </p>
          ) : null}
          {fresh.map(post)}
          {covered.length > 0 ? (
            <p className="fp-band">
              <span>THAT WAS EVERYTHING NEW</span>
            </p>
          ) : null}
          {open.map(post)}
          {before.length > open.length ? (
            <button type="button" className="fp-line fp-older" onClick={() => changeVisit((old) => ({ open: old.open + LIE_OPEN }))} data-explain="Shows the posts from before these.">
              {before.length - open.length} OLDER {before.length - open.length === 1 ? 'POST' : 'POSTS'}
            </button>
          ) : (
            <p className="fp-band">
              <span>{fresh.length + before.length === 0 ? 'NOTHING HERE YET. SAY SOMETHING.' : 'THE FIRST POST. NOTHING BEFORE IT.'}</span>
            </p>
          )}
        </>
      )}

      <DiscFoot
        left={
          <>
            {lying.waiting > 0 ? waiting : null}
            <button type="button" className="disc-foot-word disc-foot-wide" onClick={() => setSheet({ kind: 'new' })} data-fp-say data-explain="Writes a new post.">
              New post
            </button>
          </>
        }
        right={
          <button type="button" className="disc-foot-word disc-foot-line" onClick={() => setSheet({ kind: 'find' })} data-fp-finds data-explain="Finds a post by a word, a name or a tag.">
            FIND
          </button>
        }
      />
      {sheet !== null ? (
        <PhoneSheet label={sheet.kind === 'new' ? 'New post' : sheet.kind === 'find' ? 'Find' : `What ${(sheet.one ?? sheet.thread).author.displayName} wrote`} onClose={() => close()}>
          <div className="fp-sheet">
            {sheet.kind === 'new' ? (
              <ForumWriter key={NEW_POST} onSent={(id) => close(() => (postId === undefined ? glideTo(threadDomId(id)) : router.push(phoneThreadHref(id))))} />
            ) : sheet.kind === 'find' ? (
              <Find threads={threads} onGo={(each) => close(() => show(each.id))} />
            ) : (
              <More thread={sheet.thread} one={sheet.one} onAnswer={() => close(() => answerTo(sheet.thread, sheet.one))} onDone={(then) => close(then)} />
            )}
          </div>
        </PhoneSheet>
      ) : null}
    </PhoneLinks>
  );
}
