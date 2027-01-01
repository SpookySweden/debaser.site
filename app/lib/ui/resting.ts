/**
 * Whether what is being drawn is inside a folded window (`./folded-windows.ts`), and so is to rest: no timers it can do
 * without, no loading more, no previews, a game paused. Only `DockWindow` says so; everywhere else the answer is no. A room
 * folded away is not resting: its picture and sound go on.
 */

import { createContext, useContext } from 'react';

export const Resting = createContext(false);

export const useResting = (): boolean => useContext(Resting);
