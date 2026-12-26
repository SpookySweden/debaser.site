/**
 * WHO CALLS THE CLOUDS: the page's hand on the weather between (`clouds.ts`), in one place for whoever shows the new land (`fly-the-land-on.ts`, `land-for-all-on.ts`). Before each picture of a world it is told that world's view, as the page draws today's sky from it, and hands the very same
 * climate on: so a storm stands where it stood. It starts the helper that makes the maps, and ends it. Off (`clouds-switch.ts`) it is a few empty calls: nothing is loaded.
 *
 * ONE WEATHER: while a world has these, today's clouds of it are silent wherever the new land is what one sees: the dots over the ball, the deck overhead, their shade, a storm seen from inside, its rain and lightning, its ring. (`has`; who asks: `../../../fly-the-land.ts` `deck` and `clouded`.)
 */
import type { GlobeView } from '../globe';
import type { World } from '../planet';
import type { Clouds, CloudMap, Sky } from './clouds';
import type { CloudsAsked, CloudsMade } from './clouds-helper';
import { CLOUDS_ON } from './clouds-switch';
import type { Round } from './round';
import { RADIUS, type Three } from './squares';

type Told = Pick<GlobeView, 'weather' | 'clock' | 'airClock'>;
type Grid = Sky['grid'];
type Boot = Pick<typeof import('./clouds-boot'), 'cloudsOf' | 'startClouds'>;
/** How far the clouds' pattern drifts in a second of the air's clock, in turns (as `../globe.ts` has it): a quarter of a world in a minute, 160 km a second. */
const DRIFT = 0.004;
/**
 * THE WIND, BY HOW NEAR ONE IS. From orbit the clouds go as today's do. The air's clock never slows by the ground, so from under them that same drift would be a new sky in every picture. So the nearer the deck the slower: ten metres a second for who stands a kilometre under it, and so that from no
 * height a cloud passes by faster than some three degrees a second; from 1,000 km up it is today's. (It is a pace, never a place: coming down, the sky one has seen from above stays where it was.)
 */
const WIND = { least: 10, near: 1000, deck: 2000, grows: 1.4, most: DRIFT * 2 * Math.PI * RADIUS };
export const paceAt = (up: number): number => Math.min(1, (WIND.least * (Math.max(WIND.near, Math.abs(up - WIND.deck)) / WIND.near) ** WIND.grows) / WIND.most);
/** No clouds of today's overhead, however low one is (`../../../fly-the-land.ts` deck; radii). */
export const NO_DECK = { from: -1, fade: 1 } as const;
/** The sun's longitude by the page's clock and by the climate's last step lie no farther apart than this (radians), where both tell the same day. */
const SAME_DAY = 0.4;
const wrapped = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

export class WeatherHand {
  private its: { world: World; thread: Worker | null; clouds: Clouds | null; done: ((m: CloudMap) => void) | null; grid: Grid | null; /** How far the sun of the land's own frame stands from the climate's (nothing, where the frame is the body's own). */ aside: number; /** How far the pattern has drifted, and the air's clock then. */ drift: number; air: number; failed: boolean } | null = null;
  private boot: Boot | null = null;
  private sent = false;
  /** `on`: for a check, which hands its own `boot` too. */
  constructor(readonly on: boolean = CLOUDS_ON, private readonly send: () => Promise<Boot> = () => import('./clouds-boot')) {}

  /** Whether that world's clouds are these (or will be in a moment): then today's are silent. */
  has(world: World | null | undefined): boolean { return this.on && !!world && world.thick > 0 && !(this.its?.world === world && this.its.failed); }

  /** Before a picture of `round`: whose land it is, the page's own view of it, the sun in the land's frame, how high one is (metres). */
  over(round: Round, world: World, view: Told, sun: Three, up: number): void {
    if (!this.on) return; const { weather } = view;
    if (!this.has(world) || weather === null || weather.heat === undefined || weather.wet === undefined) { round.sky = null; return; }
    if (!this.sent) { this.sent = true; this.send().then((b) => { this.boot = b; }, () => { if (this.its !== null) this.its.failed = true; }); }
    if (this.its === null || this.its.world !== world) { this.end(); this.its = { world, thread: null, clouds: null, done: null, grid: null, aside: 0, drift: Number.NaN, air: 0, failed: false }; }
    const { its, boot } = this, air = view.airClock ?? view.clock, went = air - its.air; its.air = air; its.drift = Number.isNaN(its.drift) || Math.abs(went) > 1 ? air * DRIFT : its.drift + went * DRIFT * paceAt(up); /* (Seen for the first time, or the clock set: as today's.) */ if (boot === null) return; if (its.thread === null) this.begin(its, boot, round);
    if (its.clouds === null) return; round.sky = its.clouds;
    // (The climate goes in steps, in the page's own arrays: a step is copied once. The day turns evenly between them, and a cloud lies over its ground, not under the sun; so it is told by the climate's own sun.)
    const sunLon = Math.atan2(sun[2], sun[0]), had = its.grid;
    if (had === null || !same(had, weather)) { its.grid = { ...weather, cloud: weather.cloud.slice(), storm: weather.storm.slice(), heat: Float32Array.from(weather.heat), wet: Float32Array.from(weather.wet) }; const off = wrapped(sunLon - weather.sunAt); if (Math.abs(off) < SAME_DAY) its.aside = 0; else if (had === null || Math.abs(wrapped(off - its.aside)) > SAME_DAY) its.aside = off; }
    const grid = its.grid as Grid; its.clouds.tell({ grid, detail: NONE, sunLon: grid.sunAt + its.aside, drift: its.drift });
  }

  private begin(its: NonNullable<WeatherHand['its']>, boot: Boot, round: Round): void {
    const roots = [0, 1, 2, 3, 4, 5].map((f) => round.source.get(0, f, 0, 0)?.h); if (roots.some((h) => h === undefined)) return; /* (its broad land is on its way) */ const broad = (roots as Float32Array[]).map((h) => h.slice()), thread = (its.thread = boot.startClouds());
    // (One map at a time: whoever asks in between waits for his turn.)
    let line: Promise<unknown> = Promise.resolve(); const ask = (m: CloudsAsked): void => thread.postMessage(m);
    thread.onmessage = (e: MessageEvent<CloudsMade>) => {
      if ('map' in e.data) { const { done } = its; its.done = null; done?.(e.data.map); return; }
      its.clouds = new boot.cloudsOf(its.world.seed, broad, ({ layer, middle, sky: { grid, sunLon, drift } }) => { const map = line.then(() => new Promise<CloudMap>((ok) => { its.done = ok; ask({ layer, middle, sky: { grid, sunLon, drift } }); })); line = map; return map; }, e.data.lumps);
    };
    // (Without a helper there are none of these, and today's come back.)
    thread.onerror = (e) => { e.preventDefault(); its.failed = true; its.thread?.terminate(); };
    ask({ world: its.world, broad });
  }
  /** Nobody sees that world any more. */
  end(): void { this.its?.thread?.terminate(); this.its = null; }
}
/** (The pattern is the helper's: the page never reads it.) */
const NONE = new Float32Array(0);
function same(a: Grid, b: NonNullable<Told['weather']>): boolean {
  if (a.sunAt !== b.sunAt || a.eye?.lon !== b.eye?.lon) return false; for (let n = 0; n < a.cloud.length; n += 1) if (a.cloud[n] !== b.cloud[n] || a.storm[n] !== b.storm[n]) return false; return true;
}
