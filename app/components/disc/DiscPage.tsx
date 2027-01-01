'use client';

import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { NavigationPromisesContext, PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { Component, startTransition, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DiscEngine } from '../../lib/disc/engine';
import { PHONE_ROOT } from '../../lib/phone/paths';
import DiscScreen from './DiscScreen';
import { useKeptScroll } from './use-kept-scroll';

/** A screen that breaks says so on its own page; the record goes on turning. */
class Caught extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() {
    return { broke: true };
  }
  render() {
    if (!this.state.broke) return this.props.children;
    return (
      <div className="disc-line" role="alert">
        <p>THIS PAGE BROKE.</p>
        <button type="button" className="phone-key" onClick={() => this.setState({ broke: false })} data-explain="Draws this page again from the start.">
          TRY AGAIN
        </button>
      </div>
    );
  }
}

const Passing = ({ label }: { label: string }) => <p className="disc-passing">{label}</p>;

/**
 * A screen laid on the record. It believes it is the phone layout's own page (`/m/media?type=video`): what it asks of the
 * address and the router is answered by these contexts, held still for it, so a page on its way out never reads the
 * address of the one coming in. Where it asks to go, the record takes it (`router`, made in DiscShell).
 *
 * (Next's own contexts, imported by their path in this version, `next/dist/docs` has no public name for them; held by
 * `Temp/check-disc.cjs`, which fails if a version moves them.)
 */
export function DiscScreenFrame({ path, search, router, first, label }: { path: string; search: string; router: AppRouterInstance; first: boolean; label: string }) {
  const words = useMemo(() => new URLSearchParams(search), [search]);
  // A screen is a lot to draw. It is drawn in small pieces between the pictures, so that the record comes near without a
  // stumble; only the one the page was opened at is there from the start.
  const [drawn, setDrawn] = useState(first);
  useEffect(() => startTransition(() => setDrawn(true)), []);
  // Until then the part's name, which was there as it came by: never an empty page.
  const coming = <Passing label={label} />;
  if (!drawn) return coming;
  return (
    <NavigationPromisesContext.Provider value={null}>
      <AppRouterContext.Provider value={router}>
        <PathnameContext.Provider value={`${PHONE_ROOT}${path}`}>
          <SearchParamsContext.Provider value={words}>
            <Caught>
              <Suspense fallback={first ? null : coming}>
                <DiscScreen path={path} />
              </Suspense>
            </Caught>
          </SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    </NavigationPromisesContext.Provider>
  );
}

/** One page's place on the record: the screen that is up, or, for a part only passing by, its name. */
export default function DiscPage({ engine, part, label, up, name, children }: { engine: DiscEngine | null; part: number; label: string; up: boolean; /** The address that lies on it. */ name?: string; children?: ReactNode }) {
  const page = useRef<HTMLDivElement>(null);
  useKeptScroll(page, up ? name : undefined);
  useEffect(() => {
    if (engine === null || page.current === null) return;
    return engine.addPage(page.current, part);
  }, [engine, part]);
  return (
    <div ref={page} className="disc-page" data-up={up || undefined} aria-hidden={up ? undefined : true} inert={!up}>
      {children ?? <Passing label={label} />}
    </div>
  );
}
