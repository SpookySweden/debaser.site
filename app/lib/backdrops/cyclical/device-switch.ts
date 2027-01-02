/**
 * THE DEVICE (what it does: `device.ts`), its switch and its words on the road between the page and the sky, by themselves, so that a page can read them without carrying the law. An address with `?device=1` turns it on for that
 * tab, in OMEGA's SANDBOX alone. Without it the page shows no key and says no word, and the sky, which waits for one, is as it was.
 */
export const DEVICE = { on: false };
export const deviceAsked = (search: string): boolean => new URLSearchParams(search).get('device') === '1';

/** What the page says to the sky. */
export const DEVICE_SAYS = {
  /** What is protected (its record follows, as text), or that nothing is. Said again every second. */
  held: 'device-held ',
  /** Protect the system one is at: answered with its record, or why not (`DeviceAnswer`). */
  seal: 'device-seal',
  /** Take me to a sun worth protecting: answered the same way. */
  find: 'device-find',
  /** Into the shell, and out of it above the map. */
  inside: 'device-in',
  outside: 'device-out',
  /** Opened, into the universe there is at this moment of it: answered with its record. */
  open: 'device-open',
  /** Look ahead (or, let in or laid down already, go to it): to where its pattern has grown in the universe there is now (the page has put the clock there), and back. */
  ahead: 'device-ahead',
} as const;
/** Every word of it begins so. */
export const DEVICE_WORD = 'device-';

/** The sky's answer, by the saved scenes' road (`scene-road.ts`). `device`: a record (`device.ts` Held, unchecked); `why`: words for the reader. */
export type DeviceAnswer = { device: unknown; why: string; /** Looking ahead at a moment when the sun there is not alight: a share of the cycle at which it is. */ at?: number };
export const isDeviceAnswer = (raw: unknown): raw is DeviceAnswer => typeof raw === 'object' && raw !== null && 'device' in raw && 'why' in raw;

/** The sky's reading of where one stands: outside; within, its galaxy still round it; within, and nothing round it but what shines in; looking ahead. */
export const DEVICE_READING = 'device-where';
export const WHERE = { outside: 0, within: 1, alone: 2, ahead: 3 } as const;
