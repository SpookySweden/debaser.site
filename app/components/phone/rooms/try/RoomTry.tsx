'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { useRoomAsked } from '../seat/use-seat';

const TryRoom = dynamic(() => import('./TryRoom'), { ssr: false });

/** Stands before a room on the record (`children`): `?try=a` shows sketch A instead, for this tab only; `?try=off` ends it. */
export default function RoomTry({ children }: { children: ReactNode }) {
  return useRoomAsked() === 'a' ? <TryRoom /> : children;
}
