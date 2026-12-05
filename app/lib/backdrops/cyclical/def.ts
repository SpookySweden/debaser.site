import type { BackdropDef, Values } from '../knobs';
import { CYCLE_MINUTES } from './cycle';

/**
 * CYCLICAL OMEGA's knobs (SPEC-starfield-2.md, "Settings"). Push 2 has the ones the picture needs: the cycle's length (his
 * "About an hour"), the detail and the grid. PARALLEL, SPREAD and PBH SPREAD come at push 4, POINTER and AUTO's ladder at
 * push 5, the corner readout's switch at push 3 (it is type on the page, not a picture).
 */

const DEFAULTS: Values = {
  minutes: CYCLE_MINUTES.default,
  detail: 'auto',
  cell: 3,
};

export const CYCLICAL_DEF: BackdropDef = {
  id: 'cyclical',
  label: 'CYCLICAL OMEGA',
  tabs: [
    { id: 'cycle', label: 'CYCLE' },
    { id: 'look', label: 'LOOK' },
  ],
  knobs: [
    {
      kind: 'range',
      key: 'minutes',
      tab: 'cycle',
      label: 'CYCLE',
      tip: 'HOW LONG ONE WHOLE CYCLE TAKES, FROM THE OPEN MOMENT TO THE ZOOM INTO THE NEXT. ON THE REAL CLOCK, THE SAME FOR EVERYONE',
      min: CYCLE_MINUTES.least,
      max: CYCLE_MINUTES.most,
      step: 5,
      unit: ' MIN',
    },
    {
      kind: 'choice',
      key: 'detail',
      tab: 'look',
      label: 'DETAIL',
      tip: 'HOW MANY DOTS THE UNIVERSE IS MADE OF',
      options: [
        { value: 'auto', label: 'AUTO', tip: 'AS MANY AS THIS COMPUTER DRAWS SMOOTHLY' },
        { value: 'high', label: 'HIGH', tip: 'ABOUT 120,000 DOTS' },
        { value: 'medium', label: 'MEDIUM', tip: 'ABOUT 60,000 DOTS' },
        { value: 'low', label: 'LOW', tip: 'ABOUT 30,000 DOTS' },
      ],
    },
    { kind: 'range', key: 'cell', tab: 'look', label: 'GRID', tip: 'HOW BIG A SQUARE OF THE SKY IS ON THE SCREEN', min: 2, max: 6, step: 1, unit: 'px' },
  ],
  widgets: [],
  actions: [],
  defaults: DEFAULTS,
  looks: [{ id: 'cycle', label: 'CYCLE', tip: 'ONE UNIVERSE, AN HOUR A CYCLE, AS IT COMES', values: DEFAULTS }],
};
