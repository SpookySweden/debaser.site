import type { Metadata } from 'next';
import CardBotBoot from './CardBotBoot';
import SiteWindow from '../components/SiteWindow';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - CARDBOT',
  description: 'Card games: your Hearthstone decks from a deck code, and later a live match tracker with your stats.',
};

/**
 * CARDBOT (SPEC-cardbot.md, Luke 2026-12-06): card games, first section HEARTHSTONE. Reached from its top-bar key
 * (ticked in MODULOS) and its key on the dock. DECKS and LIVE's connection to the game's logs work; HISTORY and STATS say when they come.
 */
export default function CardBotPage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [CARDBOT]" active="cardbot" tip="Your Hearthstone decks, and later a live match tracker.">
      <h1 className="sr-only">DEBASER.SITE // CARDBOT</h1>
      <CardBotBoot />
    </SiteWindow>
  );
}
