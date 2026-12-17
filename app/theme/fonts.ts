/**
 * The faces the site loads - the font registry.
 *
 * Each face is loaded once here and handed to the page as a CSS variable (`--face-*`). Which face does
 * which *job* (body, titles, fields, RADI-OH) is decided in `app/theme/tokens.css` (`--font-body` and the
 * rest), so a component never names a face and a swap never touches one.
 *
 * **Swapping the site's face is the import line below.** Change `IBM_Plex_Mono` to another Google font
 * (`VT323`, `Silkscreen`, `Press_Start_2P`...) and every job that points at `--face-pixel` follows. Two
 * things to check after a swap, both in `docs/theming.md`: the weight (a face with several weights wants
 * `weight` listed, or dropped for a variable face), and `font-bold` - about 450 elements carry it and it
 * does nothing today only because one weight is loaded.
 *
 * IBM Plex Mono (SPEC-efficiency.md, 2026-10-23) replaced DotGothic16, a dotted pixel face whose capitals
 * smeared at 13-15px. It is a monospace with open, even letters, and it sets everything, titles too. The
 * site's family is weight 400 only, so `globals.css`'s `font-synthesis: none` keeps every `font-bold` inert and
 * emphasis still comes from colour or size. One heavier weight, 600, is loaded as a family of its own
 * (`--face-strong`, worn through `font-strong`), so only what asks for it is heavier. It is about 20% wider
 * than DotGothic16 (0.6em a letter, not 0.5em). The variable keeps its old name, `--face-pixel`: it means
 * "the site's face".
 *
 * For a face of your own, `next/font/local` loads a file: `localFont({ src: './my-face.woff2',
 * variable: '--face-pixel' })`.
 */
import { IBM_Plex_Mono as PixelFace, IBM_Plex_Sans as ReadingFace, Pixelify_Sans as SpeechFace } from 'next/font/google';
import localFont from 'next/font/local';

const pixel = PixelFace({
  variable: '--face-pixel',
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
});

/**
 * The one heavier weight (Luke, 2026-11-14: "more separation between title, description, etc in the media tabs results
 * ... done subtly with font/ boldness where necessary"): IBM Plex Mono at 600, worn only where `font-strong` asks for it.
 *
 * Why a file of our own and not a second Google load at weight 600: next/font names every load of a Google face by the
 * face's own name, so a second load joins the family above, and every `font-bold` on the site (about 450) would turn 600
 * at once (tried, 2026-11-14). Loaded from a file, it is a family of its own. The file is Google Fonts' own Latin subset of
 * Plex Mono SemiBold, the one next/font served (`app/theme/faces/README.txt`: SIL Open Font Licence). A letter outside
 * that subset falls back to the 400 face, through `--font-strong`'s stack in tokens.css.
 */
const strong = localFont({
  src: './faces/ibm-plex-mono-600-latin.woff2',
  variable: '--face-strong',
  weight: '600',
  display: 'swap',
});

/**
 * What characters speak in (SPEC-character-speech.md; Luke picked it from three, 2026-11-14: "A: Pixelify Sans"): a
 * chunky pixel face for speech bubbles only, worn through `--font-speech`. Not preloaded: a page with nobody talking
 * never fetches it.
 */
const speech = SpeechFace({
  variable: '--face-speech',
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  preload: false,
});

/**
 * MEDIA's clean face for titles and channel names (Luke, 2026-12-17; SIL Open Font Licence): IBM Plex Sans, the sister of the site's
 * IBM Plex Mono. Worn through `--font-media-text` (tokens.css), so a theme can point that at another face (EDITORIAL its serif).
 * A family of its own, so `font-bold` elsewhere stays inert. Weights 400 and 600.
 */
const reading = ReadingFace({
  variable: '--face-reading',
  subsets: ['latin'],
  weight: ['400', '600'],
  display: 'swap',
});

/** Every loaded face's variable, as the class list `<html>` wears. */
export const FACE_VARIABLES = [pixel.variable, strong.variable, reading.variable, speech.variable].join(' ');
