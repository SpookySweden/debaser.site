'use client';

import { explain, NOTE } from '../lib/ui/explain';
import ConfirmKey from './ConfirmKey';

/**
 * One list in the LISTS panel: a plate that opens it, and - for a list of the reader's own - a plate
 * that takes it away.
 *
 * A delete asks first, on the key itself (Luke, 2026-11-29: "Deletes (playlist, file x)"): a list holds pointers, not
 * files, but its order is somebody's work and there is no bringing it back.
 */
export default function ListRow({
  label,
  note,
  selected,
  onSelect,
  symbol,
  onDrop,
}: {
  label: string;
  /** The count, as the row's right-hand reading. A bare number, because the title bar says the unit. */
  note: string;
  selected: boolean;
  onSelect: () => void;
  /** The glyph the list is keyed with: `♥` for LIKED, `♪` for one the reader made. */
  symbol: string;
  onDrop?: () => void;
}) {
  return (
    <div className={`flex items-center gap-1 px-1 py-0.5 ${selected ? 'bg-ena' : ''}`}>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? 'true' : undefined}
        className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-none px-1 py-0.5 text-left text-label font-bold max-sm:min-h-tap max-sm:text-sm ${
          selected ? 'text-ink-bar' : 'text-ink hover:bg-ice'
        }`}
        {...explain('Opens this list and shows what is in it.', 'To play or change what it holds.')}
      >
        <span aria-hidden="true" className="shrink-0">
          {symbol}
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className="shrink-0">{note}</span>
      </button>

      {onDrop === undefined ? null : (
        <ConfirmKey
          label="[ × ]"
          question="[ DELETE? ]"
          onConfirm={onDrop}
          title={`Delete the playlist ${label}`}
          name={`Delete the playlist ${label}`}
          askingName={`Press again to delete the playlist ${label}`}
          className={`shrink-0 cursor-pointer key px-1 text-label max-sm:min-h-tap max-sm:min-w-tap max-sm:text-sm ${
            selected ? '[--key-ink:var(--color-ink-bar)] [--key-hover-ink:var(--color-ink-plate)]' : ''
          }`}
          what="Asks first, then deletes this playlist."
          askingWhat="Press again to delete this playlist."
          why="The songs themselves stay on the site. Leaving the key keeps the playlist."
          note={NOTE.undo}
        />
      )}
    </div>
  );
}
