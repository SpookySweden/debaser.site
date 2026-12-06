import { THEMES, THEME_TOKEN_NAMES } from '../ui/themes';
import { CONTRAST_QUERY, MIX_PROBE, PLAIN_CONSTITUTION } from '../ui/constitution-slot';
import { LOOK_BOOT_MARK, LOOK_CHOICE_KEY, parseLook } from './look';
import { BLOCKED_MEMORY_KEY } from '../moderation/blocked-memory';

/*
 * The profile page's first-paint script (SPEC-profile-pages.md, push 3b). The site's own boot scripts (`app/layout.tsx`)
 * put the viewer's theme, material and background on `<html>` before anything paints; this one runs straight after them,
 * first thing in a profile page, and puts the owner's on instead, so a profile with a look opens in it from the first
 * frame: no flash of the viewer's own, no cross-fade. `./borrowed-look.ts` then takes the same look into the slots
 * (worn, never saved) without fading, because `LOOK_BOOT_MARK` says it is already on screen.
 *
 * It writes exactly what the slots' own writers do: every theme token, `data-theme`, `data-scheme`, `colorScheme` and the
 * tile (removed when the theme has none, as `applyTheme` does); `data-constitution`, with the material boot script's own
 * fallback to ORIGINAL for a browser that can't wear one; `data-backdrop`. A viewer whose choice is MY LOOK gets
 * nothing. It writes no storage.
 *
 * Only checked values reach the script: the stored row goes through `parseLook`, and what is written is this site's own
 * theme tokens and ids, never text from the row.
 */

/** An account id as the script may carry it: a UUID (supabase) or a mock id. Anything else gets no first paint. */
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * The script for a stored look, or `null` when there is nothing in it to put on (no first paint: the page is as before).
 *
 * `ownerId` is the profile's account (R1206-21): a reader this browser remembers blocking them gets nothing, so a blocked
 * profile never lends its look, not even for the frames before the page has read who is reading
 * (`../moderation/blocked-memory.ts`). An id that is not plainly an id gets no script at all.
 */
export function profileLookBootScript(raw: unknown, ownerId?: string): string | null {
  const parts = parseLook(raw);
  if (parts === null) return null;
  if (ownerId !== undefined && !SAFE_ID.test(ownerId)) return null;
  const theme = parts.theme === null ? null : (THEMES.find((entry) => entry.id === parts.theme) ?? null);

  const out: string[] = [
    '(function(){',
    // The viewer's choice: MY LOOK wears nothing. A browser with storage blocked has THEIR LOOK, the default.
    `var m=false;try{m=localStorage.getItem(${JSON.stringify(LOOK_CHOICE_KEY)})==="mine"}catch(e){}if(m)return;`,
  ];
  if (ownerId !== undefined) {
    // Somebody this browser's reader blocked lends no look: nothing is put on, and the page shows its plain card.
    out.push(
      `var b=false;try{var k=JSON.parse(localStorage.getItem(${JSON.stringify(BLOCKED_MEMORY_KEY)})||"null");`,
      `b=!!(k&&Array.isArray(k.ids)&&k.ids.indexOf(${JSON.stringify(ownerId)})>=0)}catch(e){}if(b)return;`,
    );
  }
  out.push('var r=document.documentElement;');
  if (theme !== null) {
    const tokens = Object.fromEntries(THEME_TOKEN_NAMES.map((token) => [token, theme.tokens[token]]));
    out.push(
      `var t=${JSON.stringify(tokens)};for(var n in t)r.style.setProperty("--color-"+n,t[n]);`,
      `r.setAttribute("data-theme",${JSON.stringify(theme.id)});r.setAttribute("data-scheme",${JSON.stringify(theme.scheme)});`,
      `r.style.colorScheme=${JSON.stringify(theme.scheme)};`,
      theme.tile ? `r.setAttribute("data-tile",${JSON.stringify(theme.tile)});` : 'r.removeAttribute("data-tile");',
    );
  }
  if (parts.constitution !== null) {
    out.push(
      `var c=${JSON.stringify(parts.constitution)};try{`,
      `if((window.matchMedia&&matchMedia(${JSON.stringify(CONTRAST_QUERY)}).matches)`,
      `||!(window.CSS&&CSS.supports&&CSS.supports("color",${JSON.stringify(MIX_PROBE)})))c=${JSON.stringify(PLAIN_CONSTITUTION)};`,
      `}catch(e){c=${JSON.stringify(PLAIN_CONSTITUTION)}}`,
      'r.setAttribute("data-constitution",c);',
    );
  }
  if (parts.backdrop !== null) out.push(`r.setAttribute("data-backdrop",${JSON.stringify(parts.backdrop)});`);
  out.push(`r.setAttribute(${JSON.stringify(LOOK_BOOT_MARK)},"1");`, '})();');
  return out.join('');
}
