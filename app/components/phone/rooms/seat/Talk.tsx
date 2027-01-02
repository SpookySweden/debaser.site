'use client';

import { Fragment, memo } from 'react';
import { momentWords } from '../../../../lib/watch/remarks';
import { HiddenNote } from '../../../ModerationKeys';
import { useModeration } from '../../../ModerationProvider';
import { MessageBody } from '../../../WatchRoom';
import type { Spoken } from './spoken';

/**
 * All that was said, the newest on top, right under the picture. A comment has its moment in front; whoever steers goes there by
 * touching it. What was said while something else was on stands under that thing's name.
 */
export const Talk = memo(function Talk({
  lines,
  play,
  names,
  roomId,
  guest,
  onGo,
  onPerson,
}: {
  lines: readonly Spoken[];
  /** What is on now. */
  play: string | null;
  /** The name of every play, by its id. */
  names: ReadonlyMap<string, string>;
  roomId: string;
  guest: boolean;
  /** Null for who does not steer. */
  onGo: ((at: number) => void) | null;
  onPerson: (line: Spoken) => void;
}) {
  const moderation = useModeration();
  return (
    <ul className="rt-said" aria-label="What was said" aria-live="polite">
      {lines.map((each, n) => {
        const above = n === 0 ? play : lines[n - 1].play;
        const turned = each.play !== above;
        const name = each.play === null ? 'nothing' : (names.get(each.play) ?? null);
        return (
          <Fragment key={each.key}>
            {turned ? <li className="rt-while">{name === null ? 'Before that' : `While ${name} was on`}</li> : n === 1 && lines[0].play === play ? <li className="rt-while">EARLIER</li> : null}
            <li data-rt-line={each.at === null ? 'chat' : 'comment'} data-rt-remark={each.at ?? undefined} data-rt-again={each.again || undefined} data-watch-message={each.message?.id}>
              <p className="rt-who">
                {each.at === null ? null : onGo !== null && each.play === play ? (
                  <button type="button" className="rt-moment" onClick={() => onGo(each.at ?? 0)} data-rt-moment data-explain="A comment left at this moment of what is on. Goes there, for everybody in the room.">
                    {momentWords(each.at)}
                  </button>
                ) : (
                  <span className="rt-moment" data-rt-moment>
                    {momentWords(each.at)}
                  </span>
                )}
                {each.mine ? (
                  <strong>YOU</strong>
                ) : (
                  <button type="button" className="rt-name" onClick={() => onPerson(each)} data-rt-person data-explain="Their page, and the way to report this line.">
                    {each.who}
                  </button>
                )}{' '}
                {each.guest && !each.mine ? 'guest, ' : null}
                {/* A comment belongs to its moment: the hour it was written is no matter, only the day, if it is another. */}
                {each.at === null ? each.when : each.when.startsWith('at ') ? 'comment' : `comment, ${each.when}`}
              </p>
              <div className="rt-words">{each.message === null ? each.words : <MessageBody message={{ ...each.message, body: each.words }} roomId={roomId} viewerGuest={guest} />}</div>
              {each.message === null ? null : <HiddenNote mark={moderation.markFor('room_line', each.message.id, each.message.hidden)} authorId={each.message.authorId} />}
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
});
