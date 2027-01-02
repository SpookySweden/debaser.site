'use client';

import dynamic from 'next/dynamic';
import { useSyncExternalStore } from 'react';
import { videoNotesOn } from '../../lib/video-notes/switch';

const VideoNotes = dynamic(() => import('./VideoNotes'), { ssr: false });
const never = () => () => undefined;

/** NOTES ON VIDEOS, for the browsers that asked for it (`app/lib/video-notes/switch.ts`). For everybody else it draws and loads nothing. */
export default function VideoNotesHost() {
  const on = useSyncExternalStore(never, videoNotesOn, () => false);
  return on ? <VideoNotes /> : null;
}
