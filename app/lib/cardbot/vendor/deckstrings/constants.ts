/*
 * Vendored from `deckstrings` 3.1.2 (HearthSim/npm-deckstrings, tag v3.1.2, src/constants.ts), ISC License,
 * Copyright (c) 2017-2018, Benedict Etzel (./LICENSE).
 */
import type { FormatTypeNumber } from './types';

export const DECKSTRING_VERSION = 1;

export const FormatType: { [key: string]: FormatTypeNumber } = {
  FT_WILD: 1,
  FT_STANDARD: 2,
  FT_CLASSIC: 3,
  FT_TWIST: 4,
};
