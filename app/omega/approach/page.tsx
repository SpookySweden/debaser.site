import type { Metadata } from 'next';
import Approach from '../../components/omega/Approach';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - The approach',
  description: 'CYCLICAL OMEGA: rolling in towards a great rope of the web.',
  robots: { index: false, follow: false },
};

/** THE APPROACH: the first step of the live web, at an address of its own. No other page knows of it, and nothing of it runs elsewhere. */
export default function ApproachPage() {
  return <Approach />;
}
