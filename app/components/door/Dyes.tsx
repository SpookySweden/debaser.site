'use client';

import { DYES } from '../../lib/door/try-store';
import { dyeOf } from './Face';

/** The colours, as a strip that runs under the thumb. */
export default function Dyes({ value, onPick }: { value: string; onPick: (dye: string) => void }) {
  return (
    <div className="door-dyes" role="group" aria-label="Your colour">
      {DYES.map((each) => (
        <button key={each} type="button" style={dyeOf(each)} aria-label={each.replace('-', ' ')} aria-pressed={each === value} onClick={() => onPick(each)} data-door-dye={each} data-explain="Makes this your colour." />
      ))}
    </div>
  );
}
