'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useAuth } from '../AuthProvider';
import { DESTINATIONS, placeHref, type Destination, type DestinationKey } from '../../lib/phone/destinations';
import { switchHref } from '../../lib/phone/layout-choice';
import { MAX_PINS, pinsState, serverPins, setPins, subscribeToPins, withPin, withPinMoved, withoutPin } from '../../lib/phone/pins';
import { MODULES, moduleIsOn } from '../../lib/ui/modules';
import { modulesState, serverModules, setModulesAccount, subscribeToModules } from '../../lib/ui/modules-slot';
import PhoneArtSlot, { tileArt } from './PhoneArtSlot';

/** How long a press must be held to open a tile's menu instead of the tile. */
const LONG_PRESS_MS = 500;

/**
 * The phone's HOME (SPEC-android-app.md, FIRST SCREEN): a grid of tiles, three across. The modules the reader ticked in
 * MODULOS come first, then the pages every desktop has on its side panel; the unticked modules wait under MORE. Holding a
 * tile opens its menu (PIN TO BAR); EDIT BAR at the foot does the same in plain keys, for anyone who never long-presses.
 */
export default function PhoneHome() {
  const { user, status } = useAuth();
  const choices = useSyncExternalStore(subscribeToModules, modulesState, serverModules);
  const pins = useSyncExternalStore(subscribeToPins, pinsState, serverPins);
  const [menuFor, setMenuFor] = useState<Destination | null>(null);
  const [editing, setEditing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  // The desktop loads the account's MODULOS ticks from its MODULOS window, which the phone does not draw: the same call here.
  const person = status === 'signed-in' && user !== null ? user.id : null;
  useEffect(() => {
    if (status !== 'loading') void setModulesAccount(person);
  }, [person, status]);

  const ticked = (place: Destination) => {
    if (place.module === undefined) return true;
    const def = MODULES.find((each) => each.key === place.module);
    return def !== undefined && moduleIsOn(def, choices);
  };
  const first = DESTINATIONS.filter(ticked);
  const more = DESTINATIONS.filter((place) => !ticked(place));

  const togglePin = (key: DestinationKey) => setPins(pins.includes(key) ? withoutPin(pins, key) : withPin(pins, key));

  return (
    <main className="phone-screen phone-home">
      <TileGrid places={first} pins={pins} onMenu={setMenuFor} />
      {more.length > 0 ? (
        <section className="phone-more">
          <button type="button" className="phone-fold-key" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)} data-explain="Shows or hides the tiles for the modules you have switched off on the top bar.">
            MORE ({more.length})
          </button>
          {moreOpen ? <TileGrid places={more} pins={pins} onMenu={setMenuFor} /> : null}
        </section>
      ) : null}

      <section className="phone-edit-bar">
        <button type="button" className="phone-fold-key" aria-expanded={editing} onClick={() => setEditing(!editing)} data-explain="Opens the editor for the thumb bar at the bottom: reorder, add or remove its keys.">
          EDIT BAR
        </button>
        {editing ? (
          <div className="phone-edit-list">
            <p className="phone-card-words">
              The bar holds HOME and up to {MAX_PINS} more. Pinning a fifth lets the first one go.
            </p>
            <ol className="phone-pin-list">
              {pins.map((key, at) => {
                const place = DESTINATIONS.find((each) => each.key === key);
                if (place === undefined) return null;
                return (
                  <li key={key} className="phone-pin-row">
                    <span className="phone-pin-name">{place.label}</span>
                    <button type="button" className="phone-key" disabled={at === 0} onClick={() => setPins(withPinMoved(pins, key, -1))} aria-label={`Move ${place.label} left`} data-explain="Moves this key one place to the left on the thumb bar.">
                      ◀
                    </button>
                    <button type="button" className="phone-key" disabled={at === pins.length - 1} onClick={() => setPins(withPinMoved(pins, key, 1))} aria-label={`Move ${place.label} right`} data-explain="Moves this key one place to the right on the thumb bar.">
                      ▶
                    </button>
                    <button type="button" className="phone-key" onClick={() => setPins(withoutPin(pins, key))} data-explain="Takes this key off the thumb bar; its tile stays on the home screen.">
                      UNPIN
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="phone-card-words">Add one:</p>
            <div className="phone-chip-row">
              {DESTINATIONS.filter((place) => !pins.includes(place.key)).map((place) => (
                <button key={place.key} type="button" className="phone-key" onClick={() => setPins(withPin(pins, place.key))} data-explain="Adds this place to the thumb bar; with four there already, the first one makes room.">
                  + {place.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* The way out, plain and always here: the desktop site, remembered as the choice (SETTINGS has the same key). */}
      <p className="phone-way-out">
        <a href={switchHref('desktop', '/forum')} className="phone-way-out-link">
          OPEN THE DESKTOP SITE
        </a>
      </p>

      {menuFor !== null ? (
        <div className="phone-sheet-shade" onClick={() => setMenuFor(null)}>
          <div className="phone-sheet" role="dialog" aria-label={`${menuFor.label} menu`} onClick={(event) => event.stopPropagation()}>
            <h2 className="phone-card-title">{menuFor.label}</h2>
            <Link href={placeHref(menuFor)} className="phone-key phone-key-main" onClick={() => setMenuFor(null)} data-explain="Opens this place, the same as a short press on its tile.">
              OPEN
            </Link>
            <button
              type="button"
              className="phone-key phone-key-main"
              data-explain="Puts this place on the thumb bar at the bottom of every screen, or takes it off."
              onClick={() => {
                togglePin(menuFor.key);
                setMenuFor(null);
              }}
            >
              {pins.includes(menuFor.key) ? 'UNPIN FROM BAR' : 'PIN TO BAR'}
            </button>
            <button type="button" className="phone-key" onClick={() => setMenuFor(null)} data-explain="Shuts this menu and goes back to the home screen.">
              CLOSE
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function TileGrid({ places, pins, onMenu }: { places: Destination[]; pins: readonly DestinationKey[]; onMenu: (place: Destination) => void }) {
  return (
    <ul className="phone-tiles">
      {places.map((place) => (
        <li key={place.key}>
          <Tile place={place} pinned={pins.includes(place.key)} onMenu={onMenu} />
        </li>
      ))}
    </ul>
  );
}

function Tile({ place, pinned, onMenu }: { place: Destination; pinned: boolean; onMenu: (place: Destination) => void }) {
  const timer = useRef<number | null>(null);
  const held = useRef(false);

  const start = () => {
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      onMenu(place);
    }, LONG_PRESS_MS);
  };
  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };

  return (
    <Link
      href={placeHref(place)}
      className="phone-tile"
      data-built={place.built || undefined}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => {
        // A long press on a phone also asks for the browser's own menu: the tile's menu is the one meant.
        event.preventDefault();
      }}
      onClick={(event) => {
        if (held.current) {
          event.preventDefault();
          held.current = false;
        }
      }}
    >
      <PhoneArtSlot src={tileArt(place.key)} size={48} />
      <span className="phone-tile-label">{place.label}</span>
      {place.wip ? <span className="phone-tile-tag">WIP</span> : null}
      {pinned ? <span className="phone-tile-tag">ON BAR</span> : null}
      {place.built ? null : <span className="phone-tile-tag">DESKTOP</span>}
    </Link>
  );
}
