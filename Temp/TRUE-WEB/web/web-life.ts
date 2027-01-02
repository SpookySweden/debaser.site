/**
 * THE WEB IN DEPTH, its life: the one place all of its cloth goes through once it has gathered (`web-cloth.ts`). A place and a minute in,
 * a place and its light out. IT CHANGES NOTHING NOW: the life of the shape and the ending come in here (another lane). `at`: null while it is so.
 * `out`: x, y, z (map widths) and light (1: all of it); it comes filled with the place as it is.
 */
export type Life = (x: number, y: number, z: number, minute: number, out: Float64Array) => void;
export const LIFE: { at: Life | null } = { at: null };
