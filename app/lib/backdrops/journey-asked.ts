/**
 * Whether an address has THE JOURNEY's key (`journey-key.ts`, where its switches are). Apart from them, for the web's own files ask it too and run in the web's helper threads: with the switches they would
 * take the whole sky along, the helpers it starts and so themselves, and the builder never ends.
 */
export type JourneyKey = 'all';
export const journeyKey = (search: string): JourneyKey | null => (new URLSearchParams(search).get('journey') === '1' ? 'all' : null);
