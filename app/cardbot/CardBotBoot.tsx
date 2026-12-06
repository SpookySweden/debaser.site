'use client';

import CardBot from '../components/CardBot';
import { registerReader } from '../lib/cardbot/live/workers';

registerReader(() => new Worker(new URL('../lib/cardbot/live/reader.worker.ts', import.meta.url)));

/** CARDBOT, with its log reader told where it lives. */
export default function CardBotBoot() {
  return <CardBot />;
}
