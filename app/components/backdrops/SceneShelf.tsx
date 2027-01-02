'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { HOME_SEED } from '../../lib/backdrops/cyclical/galaxies';
import { HOME } from '../../lib/backdrops/cyclical/home-switch';
import { realNow, universeMs } from '../../lib/backdrops/cyclical/cycle';
import { loadedClock, sandboxNow, setSandbox, simNow, speedNow } from '../../lib/backdrops/cyclical/sandbox';
import type { ScenePart } from '../../lib/backdrops/cyclical/scene-live';
import { SCENE_SAVE, sceneAction } from '../../lib/backdrops/cyclical/scene-words';
import { cleanName, idbBackend, NAME_MAX, newSceneStore, type Scene, type SceneInfo } from '../../lib/backdrops/cyclical/scenes';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import { nextBackdropScene } from '../../lib/backdrops/scene-road';
import { backdropValues, setBackdropValues } from '../../lib/backdrops/store';
import { FIELD_TIGHT, PLATE_ON_BLACK } from '../../lib/ui/controls';

/**
 * SANDBOX's saved scenes (SPEC-starfield-3 push 7, "Saving"): a row of SANDBOX's strip, opened by its `[ SCENES ]` key. A name
 * and `[ SAVE ]` keeps the moment, the knobs, the galaxy you are in and everything you added to it; each kept scene has its
 * `[ LOAD ]` and `[ DELETE ]` (asked twice). Kept in this browser only (`scenes.ts`), so it is never in the account's row.
 */
const isPart = (raw: unknown): raw is ScenePart => typeof raw === 'object' && raw !== null && 'galaxy' in raw && 'bodies' in raw && 'sky' in raw;

/** The scene as it stands: what the sky answered, with this moment and the knobs. */
function sceneOf(name: string, part: ScenePart): Scene {
  const { clock } = sandboxNow();
  const real = universeMs(realNow());
  // (Without the way of seeing: that is how the reader looks, no part of the moment.)
  const knobs = { ...backdropValues('cyclical') };
  delete knobs.layer;
  // (A pace clock keeps its pace too: its speed against LIVE alone would come back as x1.)
  const pace = clock.own && clock.pace > 0 ? { pace: clock.pace } : {};
  return { v: 1, name, savedAt: real, knobs, clock: { t: simNow(clock, real), rate: speedNow(clock, real), ...pace }, bodies: part.bodies, galaxy: part.galaxy, sky: part.sky };
}

/** SANDBOX's clock put on a scene's moment. */
function toMoment(clock: Scene['clock']): void {
  const now = sandboxNow();
  const { minutes } = backdropValues('cyclical');
  if (now.on) setSandbox({ ...now, clock: loadedClock(universeMs(realNow()), clock.t, clock.rate, clock.pace, typeof minutes === 'number' ? minutes : undefined) });
}

export default function SceneShelf() {
  const store = useRef(newSceneStore(idbBackend()));
  const [kept, setKept] = useState<SceneInfo[]>([]);
  const [name, setName] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  /** The scene whose `[ DELETE ]` was pressed once. */
  const [sure, setSure] = useState<string | null>(null);

  const look = useCallback(() => {
    void store.current.list().then(setKept);
  }, []);
  useEffect(look, [look]);

  const clean = cleanName(name);
  const replaces = clean !== null && kept.some((scene) => scene.name === clean);

  const save = async () => {
    if (clean === null || busy) return;
    setBusy(true);
    setSure(null);
    try {
      const answer = nextBackdropScene();
      fireBackdropAction('cyclical', SCENE_SAVE);
      const part = await answer;
      const held = isPart(part);
      const ok = held && (await store.current.save(sceneOf(clean, part)));
      setWord(ok ? `SAVED ${clean}` : held ? 'COULD NOT SAVE: THIS BROWSER REFUSED IT' : 'COULD NOT SAVE: THE SKY DID NOT ANSWER');
      if (ok) setName('');
      look();
    } finally {
      setBusy(false);
    }
  };

  const load = async (which: string) => {
    setSure(null);
    const scene = await store.current.load(which);
    if (scene === null) {
      setWord(`COULD NOT READ ${which}`);
      look();
      return;
    }
    // The knobs first (read against what they may be, as any knob is), then the moment, then what is in the sky.
    setBackdropValues('cyclical', { ...backdropValues('cyclical'), ...(scene.knobs as ReturnType<typeof backdropValues>) });
    toMoment(scene.clock);
    fireBackdropAction('cyclical', sceneAction({ galaxy: scene.galaxy, bodies: scene.bodies, sky: scene.sky as ScenePart['sky'] }));
    // (One saved inside HOME, while HOME is switched off, opens on the whole web: `dive.ts`'s `sceneIn`.)
    setWord(scene.galaxy === HOME_SEED && !HOME.on ? `LOADED ${which}: ITS GALAXY IS AWAY FOR NOW, SO HERE IS THE WHOLE WEB` : `LOADED ${which}`);
  };

  const remove = async (which: string) => {
    if (sure !== which) {
      setSure(which);
      return;
    }
    setSure(null);
    const ok = await store.current.remove(which);
    setWord(ok ? `DELETED ${which}` : `COULD NOT DELETE ${which}`);
    look();
  };

  return (
    <div className="sandbox-scenes" data-sandbox-scenes="">
      <form
        className="sandbox-row"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <span className="text-ink-bar">SCENES</span>
        <input type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={NAME_MAX} placeholder="NAME THIS SCENE" aria-label="Scene's name" className={FIELD_TIGHT} data-scene-name="" />
        <button type="submit" className={PLATE_ON_BLACK} disabled={busy || clean === null} data-sandbox-key="scene-save" data-explain="KEEPS THIS MOMENT, YOUR KNOBS, THE GALAXY YOU ARE IN AND EVERYTHING YOU ADDED TO IT, IN THIS BROWSER ONLY">
          {replaces ? '[ SAVE OVER ]' : '[ SAVE ]'}
        </button>
        <span className="text-ink-bar" role="status" data-scene-word="">
          {word !== '' ? word : kept.length === 0 ? 'NOTHING SAVED YET' : 'KEPT IN THIS BROWSER'}
        </span>
      </form>
      {kept.map((scene) => (
        <div key={scene.name} className="sandbox-row" data-scene={scene.name}>
          <span className="text-ink-bar">{scene.name}</span>
          <button type="button" className={PLATE_ON_BLACK} onClick={() => void load(scene.name)} data-sandbox-key="scene-load" data-explain="PUTS THE UNIVERSE BACK TO THIS SAVED MOMENT, WITH ITS KNOBS AND EVERYTHING IN IT">
            [ LOAD ]
          </button>
          <button type="button" className={PLATE_ON_BLACK} onClick={() => void remove(scene.name)} data-sandbox-key="scene-delete" data-explain="TAKES THIS SCENE OUT OF THIS BROWSER FOR GOOD; IT ASKS ONCE MORE FIRST">
            {sure === scene.name ? '[ SURE? ]' : '[ DELETE ]'}
          </button>
        </div>
      ))}
    </div>
  );
}
