/**
 * THE LAND'S RECORD: how much of a sample is steeper than soil can lie on once it is grown to the finest, by its own slope; a row for each level, 2 to 7. Measured, not made up: `Temp/land-record/steep.cjs` wrote this file (one world only as yet).
 */
export const STEEP_BINS = 16;
/** The slopes of the first and the last column, metres to a metre; between them even in their logarithm. */
export const STEEP_FROM = 0.002;
export const STEEP_TO = 2.5;
export const STEEP: readonly (readonly number[])[] = [
  [0.003, 0.0035, 0.0039, 0.0048, 0.0064, 0.0094, 0.0152, 0.0256, 0.0424, 0.0608, 0.0843, 0.0843, 0.0843, 0.0843, 0.0843, 0.0843],
  [0.003, 0.0032, 0.0035, 0.004, 0.0049, 0.0068, 0.011, 0.0204, 0.0384, 0.066, 0.0944, 0.12, 0.12, 0.12, 0.12, 0.12],
  [0.0028, 0.0031, 0.0033, 0.0035, 0.0038, 0.0044, 0.0062, 0.0118, 0.0285, 0.0642, 0.106, 0.1371, 0.1371, 0.1371, 0.1371, 0.1371],
  [0.0023, 0.0026, 0.0031, 0.0034, 0.0034, 0.0034, 0.0038, 0.0057, 0.0136, 0.0411, 0.1127, 0.2032, 0.3148, 0.3148, 0.3148, 0.3148],
  [0, 0.0002, 0.0031, 0.0031, 0.0031, 0.0031, 0.0031, 0.0031, 0.0031, 0.0141, 0.066, 0.1976, 0.4222, 0.61, 0.6955, 0.6955],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0001, 0.0004, 0.0072, 0.404, 0.999, 1, 1],
];
