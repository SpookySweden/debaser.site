import { gulfThread } from './last-gulf-help';

/** Where THE LAST GULF's helper thread is made, and nowhere else: the line the bundler reads. The checks that compile OMEGA for Node never load it (as `nebula/boot.ts`). */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
gulfThread.start = () => new Worker(new URL('./last-gulf.worker.ts', import.meta.url));
