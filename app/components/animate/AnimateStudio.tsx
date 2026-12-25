'use client';

import { useEffect } from 'react';
import { attachKeys } from '../../lib/animate/actions';
import { animateServerFor, serverDoorKind } from '../../lib/animate/animate-source';
import { serverKeeper } from '../../lib/animate/server-keeper';
import { useAuth } from '../AuthProvider';
import { getEngine } from '../../lib/animate/engine';
import { isBlank, loadStoredSettings, startShown, useStudio } from '../../lib/animate/store';
import '../../lib/animate/layers';
import { installSelection } from '../../lib/animate/selection';
import { installPictures } from '../../lib/animate/picture';
import { installPixelTools } from '../../lib/animate/pixel-tools';
import { installPixelSelect } from '../../lib/animate/pixel-select';
import { installPixelEffects } from '../../lib/animate/pixel-effects';
import { restBackground } from '../../lib/animate/rest';
import { stopPlaying } from '../../lib/animate/playback';
import { installSmarts } from '../../lib/animate/smart';
import { installSound } from '../../lib/animate/sound';
import { installTrace } from '../../lib/animate/trace';
import '../../lib/animate/timeline';
import { FilePickers, LayersKey, LeaveFullKey, MenuKey, NewerKeys, StatusWords, ToolsKey, useActionKey, WhenItApplies } from './AnimateBars';
import AnimateFramesMenu from './AnimateFramesMenu';
import AnimateLayers from './AnimateLayers';
import AnimateNotice from './AnimateNotice';
import AnimatePanels from './AnimatePanels';
import AnimatePixelStrip from './AnimatePixelStrip';
import AnimatePixelTools from './AnimatePixelTools';
import AnimatePopup from './AnimatePopup';
import AnimateStage from './AnimateStage';
import AnimateStart from './AnimateStart';
import AnimateTimeline from './AnimateTimeline';

/** The studio: the sheet and the timeline, a few small keys in the corners, and what opens from them. Everything is local to this browser. */
export default function AnimateStudio() {
  const full = useStudio((state) => state.settings.full);
  const uiScale = useStudio((state) => state.settings.uiScale);
  const showLayers = useStudio((state) => state.settings.showLayers);
  const hintSeen = useStudio((state) => state.settings.hintSeen);
  const choosing = useStudio(startShown);
  // Full screen stays the sheet and the timeline; a drawing project keeps its bare sheet.
  const pixelBars = useStudio((state) => state.project.pixel !== undefined && state.settings.pixelBars && !state.settings.full);
  const leftHanded = useStudio((state) => state.settings.leftHanded);
  const toolsKey = useActionKey('tools.popup');
  const isPixel = useStudio((state) => state.project.pixel !== undefined);
  const shortcuts = useStudio((state) => state.settings.shortcuts);
  // A drawing's keys are Clip Studio Paint's, said once where a new person looks; not to someone who has moved them.
  const penKeys = !isPixel && Object.keys(shortcuts).length === 0;
  const { user, status, usingMockAuth } = useAuth();
  const userId = user?.id ?? null;

  // Push 5: signed in, the project is kept on the server as well as here (the mock accounts: a server copy in this browser).
  useEffect(() => {
    if (status === 'loading') return;
    // With no server keeping for anyone signing in here, a visitor isn't told SIGN IN TO KEEP IT ON THE SERVER: it would not be true.
    serverKeeper.start(userId === null ? null : animateServerFor(userId, usingMockAuth), userId !== null || serverDoorKind(usingMockAuth) === null);
    return () => serverKeeper.stop();
  }, [userId, status, usingMockAuth]);

  useEffect(() => {
    loadStoredSettings();
    const engine = getEngine();
    installSelection();
    installSmarts();
    installTrace();
    installSound();
    installPictures();
    installPixelTools();
    installPixelSelect();
    installPixelEffects();
    void engine.start().then(() => {
      if (isBlank(engine.project)) useStudio.setState({ startOpen: true });
    });
    const detachKeys = attachKeys();

    // The work saves itself; this is only for the seconds between a stroke and its save.
    const guard = (event: BeforeUnloadEvent) => {
      if (getEngine().needsSaving()) {
        void getEngine().autosave();
        event.preventDefault();
      }
    };
    const hide = () => {
      if (document.visibilityState === 'hidden') void getEngine().autosave();
    };
    window.addEventListener('beforeunload', guard);
    document.addEventListener('visibilitychange', hide);
    return () => {
      detachKeys();
      // The sheet is gone: nothing keeps playing behind another page.
      stopPlaying(engine);
      window.removeEventListener('beforeunload', guard);
      document.removeEventListener('visibilitychange', hide);
      void engine.autosave();
    };
  }, []);

  const playing = useStudio((state) => state.playing);
  useEffect(() => {
    if (!playing) return undefined;
    restBackground('play', true);
    return () => restBackground('play', false);
  }, [playing]);

  return (
    <section
      aria-label="Animation studio"
      // A control pressed with the pen or mouse gives the keyboard back at once, so the next key is a shortcut, not that control again.
      // Tabbing to a control with the keyboard keeps it, as it should. A key that asks first keeps it too: leaving it is how its question is cancelled.
      onPointerUpCapture={() => {
        const focused = document.activeElement;
        if ((focused instanceof HTMLButtonElement && focused.dataset.askFirst === undefined) || (focused instanceof HTMLInputElement && focused.type === 'range')) focused.blur();
      }}
      // The right button is the tools here, so the browser's own menu stays away, on the pop-up it just opened as well as on the sheet. A text field keeps its own, for pasting.
      onContextMenu={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
      // Over the whole page, nothing behind it can be seen: the moving background rests (`backdrops/runtime.ts`).
      data-page-fill={full ? '' : undefined}
      className={full ? 'fixed inset-0 z-overlay flex flex-col bg-paper text-ink select-none' : 'relative flex h-full min-h-[24rem] flex-col text-ink select-none'}
    >
      <div className="relative flex min-h-0 flex-1">
        {pixelBars && (leftHanded ? <AnimatePixelStrip /> : <AnimatePixelTools />)}
        <div className="relative flex min-h-0 min-w-0 flex-1">
          <AnimateStage />
          {/* Full screen is the sheet, the timeline and one key out. Otherwise, the few keys float in the corners, over the grey round the sheet. */}
          {!full && (
            <>
              <div data-animate-corner="left" className="absolute left-1 top-1 z-20 flex max-w-[60%] flex-wrap items-center gap-1" style={{ zoom: uiScale }}>
                <span className="bg-paper">
                  <MenuKey />
                </span>
                <span className="bg-paper">
                  <ToolsKey />
                </span>
                <span className="bg-paper px-1">
                  <StatusWords />
                </span>
                <NewerKeys />
              </div>
              <div data-animate-corner="right" className="absolute right-1 top-1 z-20 bg-paper" style={{ zoom: uiScale }}>
                <LayersKey />
              </div>
            </>
          )}
          {full && (
            <div data-animate-corner="right" className="absolute right-1 top-1 z-20 bg-paper" style={{ zoom: uiScale }}>
              <LeaveFullKey />
            </div>
          )}
          <WhenItApplies />
          {!hintSeen && !full && !choosing && (
            <p role="note" data-animate-hint className="pointer-events-none absolute bottom-12 left-1/2 z-20 max-w-full -translate-x-1/2 frame bg-paper px-3 py-2 text-center text-heading text-ink" style={{ zoom: uiScale }}>
              DRAW HERE. RIGHT BUTTON{toolsKey === '' ? '' : ` OR ${toolsKey}`} FOR TOOLS.{penKeys ? ' P PEN, B BRUSH, E ERASER.' : ''}
            </p>
          )}
          <AnimateStart />
          <AnimatePopup />
          <AnimateFramesMenu />
        </div>
        {pixelBars && (leftHanded ? <AnimatePixelTools /> : <AnimatePixelStrip />)}
        {showLayers && (
          // On a narrow window it sits over the sheet; on a wide one the sheet gives it room.
          <div className="flex min-h-0 shrink-0 flex-col max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-30 max-md:max-w-full" style={{ zoom: uiScale }} data-animate-layers-fold>
            <AnimateLayers />
          </div>
        )}
      </div>
      <AnimateTimeline />
      <FilePickers />
      <AnimateNotice />
      <AnimatePanels />
    </section>
  );
}
