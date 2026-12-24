/**
 * The page's one sound engine (R1130-23, the REUSE-FIRST follow-up: "nine parts of the site each set up their own sound.
 * Sharing one is a reuse-first card"). Every running `AudioContext` is a real-time audio thread of its own, so the parts
 * that can share one ask here instead of making their own. Today: the music bar's sound graph and a room strip's
 * (`app/components/SoundGraph.tsx`), and the talking blips (`app/lib/speech/blip.ts`). Could join, with the same options and
 * a drive to prove each: the visualiser (`RoomVisualiser.tsx`), the pin beep, ANIMATE's sound (scout page R1130-23).
 *
 * - **Made on first use, with no options** (the browser's own rate and latency, as each of those made theirs), and only in a
 *   browser. A part with options of its own (REMOTE's sound, `site-way-client.ts`) keeps its own engine.
 * - **Never closed.** It lives for the visit; a part that is done disconnects its own nodes instead of closing it.
 * - **Woken by a press.** A browser keeps a new engine asleep until the reader has pressed something; whoever is asked
 *   inside a press (or the sound graph's press listener) wakes it, for everyone.
 *
 * Null where the browser has no Web Audio.
 */

let engine: AudioContext | null = null;

export function sharedAudioContext(): AudioContext | null {
  if (engine !== null) return engine;
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  engine = new window.AudioContext();
  return engine;
}
