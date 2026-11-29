'use client';

import { useState, type ButtonHTMLAttributes } from 'react';
import { explain } from '../lib/ui/explain';

type ConfirmKeyProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick' | 'onBlur' | 'children'> & {
  /** The key's words before it is pressed, and the question it turns into. */
  label: string;
  question: string;
  /** The second press. */
  onConfirm: () => void;
  /** A spoken name for a key whose words say too little (`[ × ]`): before the first press, and while it asks. */
  name?: string;
  askingName?: string;
  /** EXPLAIN: what the first press does, what the second does, and the rest as `explain` takes it. */
  what: string;
  askingWhat: string;
  why?: string;
  note?: string;
};

/**
 * A key that asks first (Luke, 2026-11-29: deletes, wipes and handing a group over should not happen at once): the first
 * press turns it into its question, the second does the thing, and leaving the key puts it back. A double-click counts as
 * one press, so it cannot answer its own question. Give a question no shorter than the label, so the key is still under
 * the pointer when it asks.
 */
export default function ConfirmKey({ label, question, onConfirm, name, askingName, what, askingWhat, why, note, ...button }: ConfirmKeyProps) {
  const [asking, setAsking] = useState(false);

  return (
    <button
      {...button}
      type="button"
      aria-label={asking ? askingName : name}
      // A screen that takes focus back from pressed keys (animate) leaves these: without focus there is no leaving.
      data-ask-first=""
      data-asking={asking ? '' : undefined}
      onClick={(event) => {
        if (event.detail > 1) return;
        if (asking) onConfirm();
        setAsking(!asking);
      }}
      onBlur={() => setAsking(false)}
      {...explain(asking ? askingWhat : what, why, note)}
    >
      {asking ? question : label}
    </button>
  );
}
