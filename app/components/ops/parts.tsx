import type { ReactNode } from 'react';

/** The few pieces every part of LIVE is drawn from: large and plain. */
export const Fault = ({ children }: { children: ReactNode }) => <p className="w-fit bg-bubble-pale px-1 text-display text-ink-bar">{children}</p>;
export const Plain = ({ children }: { children: ReactNode }) => <p className="p-3 text-display text-ink">{children}</p>;

export function Part({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="mt-6">
      {/* The count stays in the title's own words, so that on a phone it is not sent to a line of its own. */}
      <div className="title-line text-headline text-accent-ink">
        <span>
          {title}
          {count === undefined ? null : <span className="text-ink"> {count}</span>}
        </span>
      </div>
      {children}
    </section>
  );
}
