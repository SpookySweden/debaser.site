/** Where the hand's helper thread is made: the one line the bundler reads, in a file the checks that run in Node never load (as `../bake-boot.ts`). */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startHand = (): Worker => new Worker(new URL('./hand.worker.ts', import.meta.url));
