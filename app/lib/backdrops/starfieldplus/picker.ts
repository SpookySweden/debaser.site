/**
 * THE PICKER (docs/lanes/picker/REPORT.md; designed by THINK CRUINNE-CODE, 26 December 2026): a system one can read and pick from. The one place its switches are. All off: every picture is as it was, cell for cell.
 *   `on`      all its parts; `?picker=1` opens it for one tab
 *   `lines`   the orbits as dots that never come apart (`orbit-dots.ts`), and the picked world's as one unbroken line: alone, without the rest
 *   `names`   a numeral on each world, the whole name on the picked or pointed at one
 *   `list`, `glide`   not built yet
 *   `solid`   with the lines: every orbit unbroken, not only the picked world's (Luke's third question)
 */
export const PICKER = { on: false as boolean, lines: false as boolean, names: false as boolean, list: false as boolean, glide: false as boolean, solid: false as boolean };

export const pickerHas = (part: 'lines' | 'names' | 'list' | 'glide'): boolean => PICKER.on || PICKER[part];
