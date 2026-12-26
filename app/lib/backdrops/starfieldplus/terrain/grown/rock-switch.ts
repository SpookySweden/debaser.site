import { COUNTRY_ON } from '../round/country-switch';

/**
 * LIT ROCK'S ONE SWITCH (`docs/lanes/lit-rock/`; the law in `leads.ts`, its sums for the far land in `steep-table-rock.ts`, its look in `round/rock-words.ts`). It says WHERE rock, rubble and hanging wood lie, not only how they look: on, every square is dealt anew, and land that was packed or kept
 * before is another land's (the bench's kept kinds). It stands on THE COUNTRY and is nothing without it (`round/country-switch.ts`).
 * Off: the land as it was, byte for byte, and every program's words letter for letter. It is read once, as the files are loaded, by the page and by its helpers alike.
 */
const ROCK: boolean = true;
export const LIT_ROCK: boolean = ROCK && COUNTRY_ON;
/**
 * WHICH LAW A WORLD'S LAND IS DEALT BY, in this thread. The one prepared world (`public/land`) was packed by the law before, so its helpers go on by that (`record-helper.ts` sets it): what they grow lies beside packed squares and must meet them.
 * Every other world has lit rock. Its file of shares says by which law it was packed (`SharesHead`, `lit`), so one packed anew has it too, by itself.
 */
export const LAW = { lit: LIT_ROCK };
