/**
 * THE WEATHER ON THE LINE: all that is loaded once its switch is on (`weather-hand.ts` sends for it): the clouds themselves, and where their thread is started. (The `new Worker(new URL(...))` line the bundler reads lives here and nowhere else, as `land-boot.ts` has it.)
 */
import { Clouds } from './clouds';

export const cloudsOf = Clouds;
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startClouds = (): Worker => new Worker(new URL('./clouds.worker.ts', import.meta.url));
