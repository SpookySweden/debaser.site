'use client';

import type { ComponentProps } from 'react';
import type { ExplainProps } from '../../lib/ui/explain';

/**
 * A key that answers the moment the finger leaves it. A browser makes a click of a touch only when it takes it for a tap, and right
 * after a line drawn with speed it did not: the touch reached the key and no click came (Chrome, 80 times out of 80). It looks to be
 * its rule that a tap which stops a flick is no tap: with the flick kept from it (`Sheet.tsx`) the clicks come. To need neither, the
 * finger's own lift counts, and its click, where one would come, is held back: by then another key may stand there.
 */
export default function LiftKey({ onAct, explainProps, ...rest }: { onAct: () => void; explainProps: ExplainProps } & Omit<ComponentProps<'button'>, 'type' | 'onClick' | 'onTouchEnd'>) {
  return (
    <button
      type="button"
      onClick={onAct}
      onTouchEnd={(event) => {
        const { clientX: x, clientY: y } = event.changedTouches[0];
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.currentTarget.disabled || x < left || x > right || y < top || y > bottom) return;
        event.preventDefault();
        onAct();
      }}
      {...explainProps}
      {...rest}
    />
  );
}
