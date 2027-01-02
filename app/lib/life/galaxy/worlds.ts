import type { Built } from '../../backdrops/cyclical/structure';
import { LIVING } from '../../backdrops/cyclical/home-arrival';
import { bodiesOf } from '../../backdrops/starfieldplus/layers';
import { worldBasics } from '../../backdrops/starfieldplus/terrain/planet';
import { LIFE_YEARS } from '../where';
import type { GalaxyFacts, SunFacts } from './realm';

/**
 * A galaxy of the sky as its peoples find it: its own suns (never the sky dial's extra ones), the worlds round them as `worldBasics`
 * has them, and the chart's lines. Reads only. `lit`: when each sun lit and went out, in years (unset: all with the first suns, none out).
 */
export type Lit = (sun: number) => { from: number | null; to: number | null };

export function galaxyFacts(seed: number, built: Built, lit: Lit = () => ({ from: LIFE_YEARS.firstSuns, to: null })): GalaxyFacts {
  const chart = built.structure.chart;
  const bodies = bodiesOf(built.systems);
  const suns = built.systems.slice(0, chart.core).map((system, k): SunFacts => {
    const [of, when] = [bodies[k], lit(k)];
    const out: SunFacts = { name: system.name, x: system.x, y: system.y, z: system.z, heat: system.heat, twin: of.suns.length > 1, worlds: [], giants: 0, moons: 0 };
    for (const body of of.bodies) {
      if (body.moon !== -1) out.moons += 1;
      else if (body.kind === 'gas') out.giants += 1;
      else if (body.kind !== 'anomaly') {
        // (Asked as the globe asks it, so that a world green from afar is green on landing.)
        const basics = worldBasics(body, of.suns[0]);
        out.worlds.push({
          // (A world with one face to its sun lives in its twilight band: LIVING already counts only that.)
          facts: { seed: basics.seed, litAt: when.from, outAt: when.to, water: basics.water, living: LIVING[basics.kind] ?? 0, thick: basics.thick > 0 },
          light: basics.light,
          moons: system.planets[body.planet]?.moons.length ?? 0,
        });
      }
    }
    return out;
  });
  const lanes = Array.from({ length: chart.count }, (_, i) => ({ a: chart.a[i], b: chart.b[i], kind: chart.kind[i] })).filter((l) => l.a < chart.core && l.b < chart.core);
  return { seed, suns, lanes };
}
