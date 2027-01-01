'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { askOf, keepSky, readSky, SKIES, skyAt, type SkyChoice } from '../../../lib/disc/sky';
import { SkyRun } from '../../../lib/disc/sky-run';
import { explain } from '../../../lib/ui/explain';
import { useMusicPlayer } from '../../MusicPlayerProvider';
import './sky.css';

export type SkyLayerProps = {
  engine: Parameters<typeof askOf>[0];
  /** The place at the top of the record: its name, by which the sky also knows that its colour is another. */
  place: { key: string; label: string };
  /** The theme and its scheme: the colours are read again when it changes. */
  theme: string;
  still: boolean;
  /** Inside a place. */
  open: boolean;
};

/** The sky's own layer and its few keys: SKY and OFF over the record; up in it its name, the one before and the next, OFF and the way back. */
export default function SkyLayer({ engine, place, theme, still, open }: SkyLayerProps) {
  const layer = useRef<HTMLDivElement>(null);
  const run = useRef<SkyRun | null>(null);
  const [choice, setChoice] = useState<SkyChoice>(readSky);
  const [up, setUp] = useState(false);
  const [hears, setHears] = useState(false);
  const player = useMusicPlayer();
  const now = useRef({ element: player.audioElement, playing: player.playing, choice, still });
  useLayoutEffect(() => {
    now.current = { element: player.audioElement, playing: player.playing, choice, still };
  });

  useEffect(() => {
    const root = layer.current?.closest<HTMLElement>('.disc-root');
    if (layer.current === null || root === null || root === undefined) return;
    const made = new SkyRun(
      layer.current,
      root,
      askOf(engine),
      () => ({ element: now.current.element(), playing: now.current.playing }),
      { onLook: setUp, onSky: (key) => setChoice({ key, on: true }), onWanted: () => setChoice((was) => ({ ...was, on: true })), onHears: setHears },
      now.current.still,
      now.current.choice,
    );
    run.current = made;
    return () => {
      made.stop();
      run.current = null;
    };
  }, [engine]);

  useEffect(() => {
    run.current?.setSky(choice.key, choice.on);
    keepSky(choice);
  }, [choice]);
  useEffect(() => run.current?.setStill(still), [still]);
  useEffect(() => run.current?.inks(), [place.key, theme]);
  useEffect(() => run.current?.nudge(), [open, player.playing]);

  const sky = SKIES[skyAt(choice.key)];
  const turnOff = useCallback(() => setChoice((was) => ({ ...was, on: false })), []);
  const keys = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape' && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') run.current?.lower();
    else run.current?.go(event.key === 'ArrowRight' ? 1 : -1);
  };

  return (
    <>
      <div ref={layer} className="disc-sky" aria-hidden="true" data-disc-sky />
      {open ? null : up ? (
        <div className="disc-sky-up" data-disc-free role="group" aria-label="The sky" onKeyDown={keys}>
          <p className="disc-sky-name" role="status">
            {sky.name}
          </p>
          <p className="disc-sky-words">{!player.playing ? sky.words : hears ? 'It moves to your song.' : 'This player shares no sound, so it moves by itself.'}</p>
          <p className="disc-sky-row">
            <button type="button" onClick={() => run.current?.go(-1)} data-sky-before {...explain('Goes to the sky before this one.')}>
              LAST SKY
            </button>
            <button type="button" onClick={() => run.current?.go(1)} data-sky-next {...explain('Goes to the next sky.')}>
              NEXT SKY
            </button>
            <button type="button" onClick={turnOff} data-sky-off {...explain('Turns the sky off. SKY on the record brings it back.')}>
              SKY OFF
            </button>
            <button type="button" onClick={() => run.current?.lower()} data-sky-down {...explain('Goes back down to the record.')}>
              BACK
            </button>
          </p>
          {sky.hole ? <p className="disc-sky-words">OPEN goes to {place.label}.</p> : null}
        </div>
      ) : (
        <>
          <button
            type="button"
            className="disc-sky-key"
            data-disc-free
            data-sky-up
            onClick={() => {
              setChoice((was) => ({ ...was, on: true }));
              run.current?.raise();
            }}
            {...explain('Goes up into the sky behind the record. A finger moved up over the record does the same.')}
          >
            SKY
          </button>
          {choice.on ? (
            <button type="button" className="disc-sky-key" data-right data-disc-free data-sky-off onClick={turnOff} aria-label="Turn the sky off" {...explain('Turns the sky behind the record off.')}>
              <span>SKY</span>
              <span>OFF</span>
            </button>
          ) : null}
        </>
      )}
    </>
  );
}
