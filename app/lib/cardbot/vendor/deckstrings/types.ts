/*
 * Vendored from `deckstrings` 3.1.2 (types.d.ts of the published package), ISC License,
 * Copyright (c) 2017-2018, Benedict Etzel (./LICENSE). Renamed: FormatType (the type) is FormatTypeNumber here.
 */
export type FormatTypeNumber = 1 | 2 | 3 | 4;

export type DeckCard = [number, number]; // [dbfId, count]

export type SideboardCard = [number, number, number]; // [dbfId, count, sideboardOwnerDbfId]

export interface DeckDefinition {
  cards: DeckCard[];
  sideboardCards?: SideboardCard[];
  heroes: number[];
  format: FormatTypeNumber;
}
