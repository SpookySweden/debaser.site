import { giveTable, TRUE_MAP } from '../cyclical/true-map';
import type { Address } from './address';

export type Tables = { files: readonly ArrayBuffer[]; running: number };
/** THE TRUE MAP: this universe's table comes before the world is made. (The next ones' follow by the page's own hand, `tableGiver`.) */
export const truemap: Address = {
  key: 'truemap',
  example: 'truemap=674',
  rank: 0,
  pins: true,
  on: () => TRUE_MAP.on,
  told: (what) => {
    const tables = what as Tables | undefined;
    TRUE_MAP.on = tables !== undefined;
    TRUE_MAP.running = tables?.running ?? -1;
    for (const file of tables?.files ?? []) giveTable(file);
  },
};
