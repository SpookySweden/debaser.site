/**
 * THE LOADING SCREEN (SPEC-backgrounds.md, "STARFIELDPLUS-4", step 4; Luke, 2026-12-01: "First page of each visit (Recommended)",
 * "Fly-in, wait for a click"). The first page of a visit opens on the sky alone, DEBASER in the middle and `[ ENTER ]` under it;
 * a click, a tap or any key lets the site in (its windows fade in over 0.6 s). Moving between pages, reloading, or a site page
 * opened in a new tab from the site never shows it again; a new tab typed or a browser started again does.
 *
 * Decided before the first paint by the boot script below, which `layout.tsx` runs after the background's own
 * (`backdropBootScript` has already written `data-backdrop`). It writes `<html data-gate="up">`, which the gate's stylesheet
 * (`../../components/LoadingGate.tsx`) reads: the gate shows, every other layer of the page is hidden except the backgrounds.
 * The keys and the press are plain script from that same boot script, not React, so a slow bundle or a sky that failed can
 * never leave anyone stuck at it: the button works from the first paint.
 *
 * Who sees it: only a background of STARFIELDPLUS (the default since R1201-34, so every first-time visitor); never in a
 * frame, never on the phone's own pages (`/m`), never on a sign-in's return (`?code=` or `#access_token=` in the address),
 * never in a window the site opened (an opener on this site), never when the page came from a page of this site (a
 * same-site referrer: the same visit), and never in a browser a script drives unless it sets localStorage
 * `debaser.gate.drive` (the first-visit tour's rule, `./first-visit-tour.ts`), so no other lane's drive meets it.
 * Nothing is stored but the tab's own mark (`sessionStorage`); no cookie, no account setting, no database.
 */

/** This tab has been let in (survives a reload and a move to another page; a new tab starts without it). */
export const GATE_ENTERED_KEY = 'debaser.gate.entered';

/** A browser a script drives sees the gate only with this set (the gate's own drive). */
export const GATE_DRIVE_KEY = 'debaser.gate.drive';

/** The mark on `<html>`: `up` while the gate shows. */
export const GATE_MARK = 'data-gate';

/** The mark on `<html>` for the 0.6 s the windows fade in after entering. */
export const GATE_FADE_MARK = 'data-gate-fade';

/** Fired on `window` when the gate goes. */
export const GATE_ENTERED_EVENT = 'debaser:gate-entered';

/** The gate's button, focused when the gate goes up. */
export const GATE_BUTTON_ID = 'debaser-gate-enter';

/** How long the windows take to come in, in ms. */
export const GATE_FADE_MS = 600;

/** Whether the gate is up now. */
export function gateUp(): boolean {
  return typeof document !== 'undefined' && document.documentElement.getAttribute(GATE_MARK) === 'up';
}

/** Hears the gate go (at once if it is not up). Returns the way to stop. */
export function onGateEntered(listener: () => void): () => void {
  if (!gateUp()) {
    listener();
    return () => {};
  }
  const heard = () => listener();
  window.addEventListener(GATE_ENTERED_EVENT, heard, { once: true });
  return () => window.removeEventListener(GATE_ENTERED_EVENT, heard);
}

/**
 * The gate, as JavaScript for `<head>`, run after `backdropBootScript`. ES5 on purpose: it runs before anything else loads.
 * Every step is inside one `try`: a browser that refuses storage or anything else simply gets no gate.
 */
export function gateBootScript(): string {
  const k = JSON.stringify;
  return [
    '(function(){try{',
    'var d=document.documentElement,w=window,l=location;',
    `if(d.getAttribute("data-backdrop")!=="starfieldplus")return;`,
    'if(w.top!==w)return;',
    'var p=l.pathname;',
    'if(p==="/m"||p.indexOf("/m/")===0)return;',
    // A sign-in coming back (Supabase's Google return: `?code=` or `#access_token=`).
    'if(/[?&]code=/.test(l.search)||/access_token=|error_description=/.test(l.hash))return;',
    'var s=w.sessionStorage;',
    `if(s.getItem(${k(GATE_ENTERED_KEY)}))return;`,
    `if(navigator.webdriver===true&&w.localStorage.getItem(${k(GATE_DRIVE_KEY)})===null)return;`,
    // The same visit: a page of this site led here (a link, a new tab opened from the site), or a window of it opened this one.
    'var same=false;',
    'try{if(document.referrer&&new URL(document.referrer).origin===l.origin)same=true;}catch(e){}',
    'try{if(w.opener&&w.opener.location.origin===l.origin)same=true;}catch(e){}',
    `if(same){s.setItem(${k(GATE_ENTERED_KEY)},"1");return;}`,
    `d.setAttribute(${k(GATE_MARK)},"up");`,
    // After entering, the rest of the press or key that entered (its click, its key-up) is swallowed too: it entered, nothing more.
    'var after=0;',
    'function up(){return d.getAttribute("data-gate")==="up";}',
    'function eat(e){e.stopImmediatePropagation();}',
    'function enter(){',
    'if(!up())return;',
    `try{s.setItem(${k(GATE_ENTERED_KEY)},"1");}catch(e){}`,
    `d.removeAttribute(${k(GATE_MARK)});`,
    'after=Date.now()+400;',
    `if(!w.matchMedia("(prefers-reduced-motion: reduce)").matches){d.setAttribute(${k(GATE_FADE_MARK)},"");`,
    `setTimeout(function(){d.removeAttribute(${k(GATE_FADE_MARK)});},${GATE_FADE_MS + 100});}`,
    'var a=document.activeElement;if(a&&a.blur)a.blur();',
    `try{w.dispatchEvent(new Event(${k(GATE_ENTERED_EVENT)}));}catch(e){}`,
    '}',
    'function busy(){return up()||Date.now()<after;}',
    // Down and up of a press reach nothing under the gate; the click enters.
    'function press(e){if(busy())eat(e);}',
    '["pointerdown","mousedown","pointerup","mouseup","auxclick","contextmenu","dblclick","wheel"].forEach(function(t){w.addEventListener(t,press,{capture:true,passive:false});});',
    'w.addEventListener("click",function(e){if(!busy())return;eat(e);e.preventDefault();enter();},true);',
    // Any key enters, but a key held with CTRL, ALT or the system key stays the browser's (reload, new tab, the address bar),
    // and SHIFT or CAPS alone is no key yet. F1 to F12 enter and still do their own thing.
    'var MOD={Shift:1,Control:1,Alt:1,Meta:1,CapsLock:1,AltGraph:1,OS:1,Fn:1};',
    'w.addEventListener("keydown",function(e){',
    'if(!up())return;',
    'if(MOD[e.key]||e.ctrlKey||e.metaKey||e.altKey)return;',
    'eat(e);',
    'if(!/^F\\d+$/.test(e.key))e.preventDefault();',
    'enter();',
    '},true);',
    'w.addEventListener("keyup",function(e){if(busy())eat(e);},true);',
    `document.addEventListener("DOMContentLoaded",function(){var b=document.getElementById(${k(GATE_BUTTON_ID)});if(b&&up())b.focus({preventScroll:true});});`,
    // The gate is only ever over the stars. A page that puts another background on (a profile opening in its owner's look,
    // `../profile/look-boot.ts`, whose script runs after this one) has it step aside at once: no fade, the visit counted as
    // begun. Heard as a microtask, so before that page's first paint.
    'if(w.MutationObserver){var mo=new MutationObserver(function(){',
    'if(!up()){mo.disconnect();return;}',
    'if(d.getAttribute("data-backdrop")==="starfieldplus")return;',
    `mo.disconnect();try{s.setItem(${k(GATE_ENTERED_KEY)},"1");}catch(e){}d.removeAttribute(${k(GATE_MARK)});`,
    `try{w.dispatchEvent(new Event(${k(GATE_ENTERED_EVENT)}));}catch(e){}`,
    '});mo.observe(d,{attributes:true,attributeFilter:["data-backdrop","data-gate"]});}',
    '}catch(e){}})();',
  ].join('');
}
