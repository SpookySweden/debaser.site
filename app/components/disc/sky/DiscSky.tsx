'use client';

import dynamic from 'next/dynamic';
import { useSyncExternalStore } from 'react';
import { discSky, skyNever } from '../../../lib/disc/sky';
import type { SkyLayerProps } from './SkyLayer';

const SkyLayer = dynamic(() => import('./SkyLayer'), { ssr: false });

/** The sky behind the record (docs/disc.md, "The sky"): nothing at all, and nothing loaded, unless this tab was opened at `?sky=1`. */
export default function DiscSky({ engine, ...rest }: Omit<SkyLayerProps, 'engine'> & { engine: SkyLayerProps['engine'] | null }) {
  const on = useSyncExternalStore(skyNever, discSky, () => false);
  return on && engine !== null ? <SkyLayer engine={engine} {...rest} /> : null;
}
