/**
 * Letting the sound graph hear this tab (Luke, 2026-11-16: "both and the button to allow it, if not initially allowed, is
 * small and to the right inside the black of the bar at the bottom"). The page cannot hear a YouTube, Vimeo or Twitch
 * player: their sound never reaches the page's own code. The browser can share the tab's sound with the page if the reader
 * says so, through its own "share this tab" prompt (`getDisplayMedia`). That is all this does:
 *
 * - asked only on the reader's press of `[ HEAR ]`, never by itself; once a visit (a reload ends the browser's share);
 * - the key is drawn only while what is playing can be heard no other way (Luke, 2026-11-29; `needsTab`);
 * - the audio goes to the graph's analyser and nowhere else; the picture the browser insists on sharing with it is
 *   stopped at once and never looked at;
 * - nothing is recorded, kept or sent: the sound is measured in the page while the graph draws, and that is all;
 * - the browser's own "sharing this tab" strip stays up while it is allowed (the page can't remove it): its HIDE folds it
 *   away and its STOP ends the share.
 *
 * Chrome and Edge share a tab's sound; Firefox and Safari share no sound at all, so there the key is never shown.
 *
 * HEAR through the extension (0.9.3; Luke, 2026-11-30: "Yes, build it now"; SPEC-seeing-machine decision 85): with the DEBASER extension
 * 0.9.3 or later in, `[ HEAR ]` asks it first. It hears this tab after the reader presses its toolbar key on this tab once (the first
 * time the browser asks to let it), with no "sharing this tab" strip, and sends this page only how loud each band of pitch is
 * (`tabLevels`), never the sound. While it waits for that press the key says so (`press`); pressed again then, the browser's own share
 * is used instead. Without the extension (or an older one, or a copy that can't) the share is the way, as before.
 */

/** What the extension says on HEAR's line (`hearThroughExtension` in own-eye.ts): heard or not and why, or the levels. */
export type HearSaid = { see: 'hear'; on: boolean; why: string | null } | { see: 'levels'; levels: Uint8Array };
/** The line: ask to hear; keep the extension awake while the press is awaited; let go (it stops listening). */
export type HearLine = { ask: () => void; wait: () => void; stop: () => void };
export type HearLineMaker = (onSaid: (said: HearSaid) => void) => Promise<HearLine | null>;
/** While the press is awaited, the extension is told so this often (its worker sleeps after half a minute unheard, and forgets the line). */
const WAIT_MS = 20000;
/** How long the extension has to answer before the browser's share is used instead (short: the share prompt needs the press still fresh). */
const ANSWER_MS = 2000;

export type TabListen = 'unasked' | 'asking' | 'press' | 'allowed' | 'refused' | 'unsupported';

/** `stream`: the browser's share; `line` and `levels`: the extension's. */
type State = { status: TabListen; stream: MediaStream | null; line: HearLine | null; levels: Uint8Array | null };
const NONE = { stream: null, line: null, levels: null } as const;

let state: State = { status: canHearTab() ? 'unasked' : 'unsupported', ...NONE };
let waiting: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(next: State): void {
  if (state.line !== null && state.line !== next.line) state.line.stop();
  if (waiting !== null && next.status !== 'press') {
    clearInterval(waiting);
    waiting = null;
  }
  state = next;
  for (const listener of listeners) listener();
}

export function subscribeToTabListen(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function tabListenState(): TabListen {
  return state.status;
}

export function tabListenServerState(): TabListen {
  return 'unsupported';
}

// Which graphs say what is playing can be heard only through the tab: the key is drawn while any of them does.
const needing = new Set<object>();
const needListeners = new Set<() => void>();

/** A graph says whether it needs the tab (`needsTab` in `sound-graph.ts`); `graph` is whatever stands for that one graph. */
export function tellTabNeeded(graph: object, needed: boolean): void {
  const was = needing.size > 0;
  if (needed) needing.add(graph);
  else needing.delete(graph);
  if (was !== needing.size > 0) for (const listener of needListeners) listener();
}

export function subscribeToTabNeeded(listener: () => void): () => void {
  needListeners.add(listener);
  return () => void needListeners.delete(listener);
}

export function tabNeeded(): boolean {
  return needing.size > 0;
}

/** The tab's sound while the reader allows it, or null. */
export function tabSound(): MediaStream | null {
  return state.status === 'allowed' ? state.stream : null;
}

const SILENT = new Uint8Array(128);
/** While the extension hears this tab: its latest levels (128 bands of pitch, each 0 to 255; silence until the first come). Null otherwise. */
export function tabLevels(): Uint8Array | null {
  return state.status === 'allowed' && state.line !== null ? (state.levels ?? SILENT) : null;
}

/** Whether this browser can share a tab's sound: Chromium's (Chrome, Edge), which alone carry `userAgentData`. */
export function canHearTab(): boolean {
  if (typeof navigator === 'undefined') return false;
  const devices = navigator.mediaDevices as (MediaDevices & { getDisplayMedia?: unknown }) | undefined;
  return typeof devices?.getDisplayMedia === 'function' && 'userAgentData' in navigator;
}

/**
 * The browser's prompt, on a press. Chrome offers this tab first (`preferCurrentTab`) with "also share tab audio" on;
 * the reader picks it and presses Share. A share with no sound (the box unticked, another window picked) is let go and
 * counted as refused, so the key stays.
 */
export async function askToHearTab(viaExtension?: HearLineMaker): Promise<void> {
  if (!canHearTab() || state.status === 'asking' || state.status === 'allowed') return;
  // The extension's press awaited, and [ HEAR ] pressed again: the browser's own share instead.
  if (state.status !== 'press' && viaExtension !== undefined) {
    set({ status: 'asking', ...NONE });
    if (await hearByExtension(viaExtension)) return;
  }
  await shareTab();
}

/** The extension asked; true when it answered (heard, waiting for the press, or the reader said no), false for the browser's share instead. */
function hearByExtension(make: HearLineMaker): Promise<boolean> {
  return new Promise((done) => {
    let answered = false;
    let line: HearLine | null = null;
    const finish = (took: boolean) => {
      if (answered) return;
      answered = true;
      clearTimeout(timer);
      if (!took) {
        line?.stop();
        if (state.status === 'asking') set({ status: 'unasked', ...NONE });
      }
      done(took);
    };
    const timer = setTimeout(() => finish(false), ANSWER_MS);
    const onSaid = (said: HearSaid) => {
      const ours = line !== null && (state.line === line || (state.status === 'asking' && !answered));
      if (!ours) return;
      if (said.see === 'levels') {
        // Read by the graph each frame: not told to the key, which only cares whether it hears.
        if (state.status === 'allowed') state = { ...state, levels: said.levels };
        return;
      }
      if (said.on) {
        set({ status: 'allowed', stream: null, line, levels: null });
        return finish(true);
      }
      if (said.why === 'press') {
        set({ status: 'press', stream: null, line, levels: null });
        if (waiting === null) waiting = setInterval(() => state.line?.wait(), WAIT_MS);
        return finish(true);
      }
      if (said.why === 'refused') {
        set({ status: 'refused', ...NONE });
        return finish(true);
      }
      // Ended (the tab went elsewhere), the line gone, or a copy that can't: the key comes back; before any answer, the share instead.
      if (answered) set({ status: 'unasked', ...NONE });
      finish(false);
    };
    make(onSaid).then(
      (made) => {
        if (made === null || answered) {
          made?.stop();
          return finish(false);
        }
        line = made;
        made.ask();
      },
      () => finish(false),
    );
  });
}

/** The browser's own share prompt. */
async function shareTab(): Promise<void> {
  set({ status: 'asking', ...NONE });
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: { suppressLocalAudioPlayback: false } as MediaTrackConstraints,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      systemAudio: 'exclude',
      surfaceSwitching: 'exclude',
    } as DisplayMediaStreamOptions);
  } catch {
    set({ status: 'refused', ...NONE });
    return;
  }
  // The picture is never wanted: stopped at once.
  for (const track of stream.getVideoTracks()) track.stop();
  const audio = stream.getAudioTracks();
  if (audio.length === 0) {
    set({ status: 'refused', ...NONE });
    return;
  }
  const sound = new MediaStream(audio);
  // The browser's STOP, or the tab's share ending any other way: the key comes back.
  audio[0].addEventListener('ended', () => {
    if (state.stream === sound) set({ status: 'unasked', ...NONE });
  });
  set({ status: 'allowed', stream: sound, line: null, levels: null });
}
