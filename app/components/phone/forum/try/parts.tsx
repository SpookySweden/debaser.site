'use client';

import { useRef, useState } from 'react';
import { postedTrackAsAudio } from '../../../../lib/audio/forum-tracks';
import { useCatalogue } from '../../../../lib/media/catalogue';
import { useMusicPlayer } from '../../../MusicPlayerProvider';
import PhoneSheet, { usePhoneSheet } from '../../PhoneSheet';
import { useTalks, type Picture, type Say, type Talk } from './talks';
import './try.css';

/** A picture from the phone, made small enough to keep. */
async function pictureFrom(file: File): Promise<Picture> {
  const bitmap = await createImageBitmap(file);
  const small = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * small);
  canvas.height = Math.round(bitmap.height * small);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { src: canvas.toDataURL('image/jpeg', 0.8), alt: 'The picture you added' };
}

/** Where one writes: a line that grows. Its words are kept at every letter, until they are sent. */
export function Writer({ name, label, send, sendLabel = 'SEND', tall = false, to, onDropTo }: { name: string; label: string; send: (words: string, picture?: Picture) => void; sendLabel?: string; tall?: boolean; to?: string; onDropTo?: () => void }) {
  const { drafts, setDraft } = useTalks();
  const words = drafts[name] ?? '';
  const [picture, setPicture] = useState<Picture>();
  const [failed, setFailed] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const ready = words.trim() !== '' || picture !== undefined;
  return (
    <form
      className="ft-writer"
      data-ready={ready || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        send(words.trim(), picture);
        setPicture(undefined);
      }}
    >
      {to !== undefined ? (
        <button type="button" className="ft-word" onClick={onDropTo} data-explain="Answers the whole post instead of this one person.">
          TO {to} ×
        </button>
      ) : null}
      <div className="ft-field" data-words={`${words} `}>
        <textarea rows={tall ? 4 : 1} value={words} placeholder={label} aria-label={label} onChange={(event) => setDraft(name, event.target.value)} data-ft-field={name} />
      </div>
      {picture !== undefined ? <Pictures all={[picture]} /> : null}
      {failed ? <p className="ft-small">THAT FILE IS NOT A PICTURE I CAN READ.</p> : null}
      <div className="ft-writer-keys">
        <button type="button" className="ft-word" onClick={() => (picture === undefined ? file.current?.click() : setPicture(undefined))} data-explain="Adds one picture from this phone, or takes it off again.">
          {picture === undefined ? 'PICTURE' : 'NO PICTURE'}
        </button>
        <button type="submit" className="ft-send" disabled={!ready} data-explain="Sends what is written here.">
          {sendLabel}
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          event.target.value = '';
          if (chosen === undefined) return;
          pictureFrom(chosen).then(
            (made) => {
              setFailed(false);
              setPicture(made);
            },
            () => setFailed(true),
          );
        }}
      />
    </form>
  );
}

export function Pictures({ all }: { all: readonly Picture[] }) {
  return (
    <div className="ft-pictures" data-many={all.length > 1 || undefined}>
      {all.map((each) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${each.src.slice(-24)}${each.at ?? ''}`} src={each.src} alt={each.alt} style={each.at === undefined ? undefined : { objectViewBox: each.at }} data-cut={each.at === undefined ? undefined : ''} />
      ))}
    </div>
  );
}

/** The song that came with a post: the site's own player, with the first song on its shelf. */
function Song({ by }: { by: string }) {
  const player = useMusicPlayer();
  const song = useCatalogue().items.find((each) => each.kind === 'audio');
  const on = song !== undefined && player.track?.src === song.src;
  const press = () => {
    if (song === undefined) return;
    if (on) player.toggle();
    else player.play(postedTrackAsAudio({ src: song.src, title: song.title, credit: song.credit, tags: [] }, by));
  };
  return (
    <button type="button" className="ft-song" onClick={press} data-explain="Plays the song that came with this post. It plays on as you move about.">
      <strong>{on && player.playing ? 'PAUSE' : 'PLAY'}</strong>
      <span>{song?.title ?? 'A song'}</span>
    </button>
  );
}

/** Said at the top of both sketches, so that nobody takes these people for real ones. */
export const ATry = () => <p className="ft-small">A TRY, WITH MADE-UP PEOPLE. NOTHING IS SENT.</p>;

/** A post as it was written: who, its name, its pictures and song, its words. */
export function Post({ talk, onPerson }: { talk: Talk; onPerson: (name: string) => void }) {
  return (
    <>
      <p className="ft-who">
        <button type="button" className="ft-name" onClick={() => onPerson(talk.by)} data-explain="Answer, write to or report this person.">
          {talk.by}
        </button>
        {talk.fresh ? <b className="ft-new">NEW</b> : null}
        <span className="ft-small">{talk.ago}</span>
      </p>
      <h2 className="ft-title">{talk.title}</h2>
      {talk.pictures !== undefined ? <Pictures all={talk.pictures} /> : null}
      {talk.song ? <Song by={talk.by} /> : null}
      {talk.words !== '' ? <p className="ft-words">{talk.words}</p> : null}
    </>
  );
}

export function Said({ one, onPerson }: { one: Say; onPerson: (name: string) => void }) {
  return (
    <li className="ft-said" data-fresh={one.fresh || undefined}>
      <p className="ft-who">
        <button type="button" className="ft-name" onClick={() => onPerson(one.by)} data-explain="Answer, write to or report this person.">
          {one.by}
        </button>
        {one.fresh ? <b className="ft-new">NEW</b> : null}
        <span className="ft-small">
          {one.to === undefined ? '' : `to ${one.to}, `}
          {one.ago}
        </span>
      </p>
      {one.picture !== undefined ? <Pictures all={[one.picture]} /> : null}
      {one.words !== '' ? <p className="ft-words">{one.words}</p> : null}
    </li>
  );
}

/** All that is reached for and not shown: a name pressed (answer, letter, report), a new post, finding. One sheet, one way to shut it. */
export type Reached = { kind: 'person'; name: string; talk: string } | { kind: 'new' } | { kind: 'find' };

export function useReached({ goTo, answer }: { goTo: (talk: string) => void; answer: (talk: string, name: string) => void }) {
  const { talks, start } = useTalks();
  const [reached, reach] = useState<Reached | null>(null);
  const [asked, setAsked] = useState('');
  const [told, setTold] = useState<string | null>(null);
  const close = usePhoneSheet(reached !== null, () => {
    reach(null);
    setTold(null);
  });
  const found = talks.filter((each) => `${each.title} ${each.by} ${each.words}`.toLowerCase().includes(asked.trim().toLowerCase()));
  const sheet =
    reached === null ? null : (
      <PhoneSheet label={reached.kind === 'person' ? reached.name : reached.kind === 'new' ? 'Say something' : 'Find'} onClose={() => close()}>
        <div className="ft-sheet">
          {reached.kind === 'person' ? (
            <>
              <h2 className="ft-title">{reached.name}</h2>
              {['ANSWER', 'WRITE A LETTER', 'REPORT'].map((each) => (
                <button key={each} type="button" className="ft-line" onClick={() => (each === 'ANSWER' ? close(() => answer(reached.talk, reached.name)) : setTold('This is a sketch: nothing is sent.'))} data-explain={each === 'ANSWER' ? 'Writes an answer to this person.' : 'Only a sketch: nothing happens here.'}>
                  {each}
                </button>
              ))}
              {told !== null ? <p role="status" className="ft-words">{told}</p> : null}
            </>
          ) : reached.kind === 'new' ? (
            <Writer name="new" label="Say something. The first line is its name." tall sendLabel="POST" send={(words, picture) => { const id = start(words, picture); close(() => goTo(id)); }} />
          ) : (
            <>
              <div className="ft-field">
                <input value={asked} placeholder="A word, or a name" aria-label="Find a post" onChange={(event) => setAsked(event.target.value)} />
              </div>
              {found.map((each) => (
                <button key={each.id} type="button" className="ft-line" onClick={() => close(() => goTo(each.id))} data-explain="Goes to this post.">
                  {each.title}
                </button>
              ))}
              {found.length === 0 ? <p className="ft-words">Nothing with that word.</p> : null}
            </>
          )}
        </div>
      </PhoneSheet>
    );
  return { reach, sheet };
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const focusField = (id: string) => window.requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>(`[data-ft-field="${id}"]`)?.focus());
