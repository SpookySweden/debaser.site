import type { Metadata } from 'next';
import HorizonsProjectBody from '../../components/projects/HorizonsProjectBody';
import SiteWindow from '../../components/SiteWindow';
import { BEDROCK_HORIZONS_PROJECT } from '../../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Bedrock Horizons',
  description: 'A Minecraft server with land you can see to the horizon: what it is, its addresses, and how to join.',
};

export default function BedrockHorizonsPage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS / BEDROCK HORIZONS]" active="home" tip={BEDROCK_HORIZONS_PROJECT.summary}>
      <h1 className="sr-only">DEBASER.SITE // {BEDROCK_HORIZONS_PROJECT.title}</h1>

      <HorizonsProjectBody />
    </SiteWindow>
  );
}
