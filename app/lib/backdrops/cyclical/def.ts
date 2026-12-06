import type { BackdropDef, Values } from '../knobs';
import { CYCLE_MINUTES } from './cycle';

/**
 * CYCLICAL OMEGA's knobs (SPEC-starfield-2.md, "Settings"). Push 2 has the ones the picture needs: the cycle's length (his
 * "About an hour"), the detail and the grid. Push 3 adds READOUT, the corner readout's switch (it is type on the page, not a
 * picture: CyclicalReadout.tsx). Push 4 adds PARALLEL, SPREAD and PBH SPREAD; POINTER and AUTO's ladder come at push 5.
 */

const DEFAULTS: Values = {
  minutes: CYCLE_MINUTES.default,
  detail: 'auto',
  cell: 3,
  readout: 'on',
  parallel: 'off',
  spread: 'spread',
  pbh: 'middle',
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
      key: 'parallel',
      tab: 'cycle',
      label: 'PARALLEL',
      tip: 'SIBLING UNIVERSES SIDE BY SIDE, EACH FROM A SEED RELATED TO THIS ONE. ONE REALM: NOW AND THEN EVERY BLACK HOLE, IN EVERY PANE, BRIGHTENS AT ONCE. A POSSIBILITY IN THE THEORY, NOT A CLAIM',
      options: [
        { value: 'off', label: 'OFF', tip: 'ONE UNIVERSE' },
        { value: '2', label: '2', tip: 'TWO UNIVERSES, SIDE BY SIDE' },
        { value: '3', label: '3', tip: 'THREE UNIVERSES, SIDE BY SIDE' },
        { value: '4', label: '4', tip: 'FOUR UNIVERSES, SIDE BY SIDE' },
      ],
    },
    {
      kind: 'choice',
      key: 'spread',
      tab: 'cycle',
      label: 'SPREAD',
      tip: 'WHERE IN THEIR CYCLES THE PARALLEL UNIVERSES ARE',
      options: [
        { value: 'spread', label: 'SPREAD', tip: 'EVENLY APART, SO NONE IS FIRST: NOT CONCURRENT BUT PARALLEL' },
        { value: 'step', label: 'IN STEP', tip: 'ALL AT THE SAME MOMENT, TO COMPARE THEM' },
      ],
    },
    {
      kind: 'choice',
      key: 'pbh',
      tab: 'cycle',
      label: 'PBH SPREAD',
      tip: 'HOW WIDELY THE PRIMORDIAL BLACK HOLES DIFFER IN SIZE',
      options: [
        { value: 'narrow', label: 'NARROW', tip: 'FEWER BLACK HOLES, A LATER, SMOOTHER WEB' },
        { value: 'middle', label: 'MIDDLE', tip: 'AS IT COMES' },
        { value: 'wide', label: 'WIDE', tip: 'MORE AND BIGGER BLACK HOLES, AN EARLIER, CLUMPIER WEB' },
      ],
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
    {
      kind: 'choice',
      key: 'readout',
      tab: 'look',
      label: 'READOUT',
      tip: 'THE WORDS IN THE BOTTOM-LEFT CORNER: THE CYCLE, ITS PHASE, ITS TIME, AND ENTROPY, POTENTIAL AND FRICTION AS BARS',
      options: [
        { value: 'on', label: 'ON', tip: 'THE CORNER NAMES THE PHASE' },
        { value: 'off', label: 'OFF', tip: 'THE SKY ALONE' },
      ],
    },
    { kind: 'range', key: 'cell', tab: 'look', label: 'GRID', tip: 'HOW BIG A SQUARE OF THE SKY IS ON THE SCREEN', min: 2, max: 6, step: 1, unit: 'px' },
  ],
  widgets: [],
  actions: [],
  defaults: DEFAULTS,
  looks: [{ id: 'cycle', label: 'CYCLE', tip: 'ONE UNIVERSE, AN HOUR A CYCLE, AS IT COMES', values: DEFAULTS }],
};
