/**
 * BEDROCK HORIZONS' page (SPEC-bedrock-horizons.md, step F; Luke, 2026-12-05: "i want to make the link to the server and the
 * explaination available on the website as a project"). Everything the page says is here, so a new address or a new version
 * of the game is one line.
 *
 * It says only what has been seen to work. Consoles: no way in has been tried, and the page says so. Backups aren't
 * mentioned: on 2 January 2027 the nightly one was found failing.
 */
export type Door = { id: string; label: string; address: string; port?: string; who: string };

export const HORIZONS_DOORS: Door[] = [
  { id: 'java', label: 'JAVA', address: 'dismissed-bam.tun.ply.gg', who: 'Minecraft: Java Edition, on a computer.' },
  { id: 'bedrock', label: 'BEDROCK', address: 'dismissed-reimburse.tun.ply.gg', port: '19132', who: 'Minecraft for Windows, phones and tablets.' },
];

/** The version the server runs; a Java game has to be the same one. */
export const HORIZONS_VERSION = '26.3';

export type Step = { id: string; label: string; lines: string[] };

export const HORIZONS_JOIN: Step[] = [
  { id: 'java', label: 'FROM JAVA', lines: [`Start the game as version ${HORIZONS_VERSION}.`, 'MULTIPLAYER, then ADD SERVER.', 'Paste the JAVA address. It needs no port.'] },
  {
    id: 'bedrock',
    label: 'FROM BEDROCK',
    lines: [
      'PLAY, then SERVERS, then ADD SERVER at the foot of the list.',
      'Paste the BEDROCK address, and the port beside it.',
      'The first time, the game downloads the far land: about 70 MB.',
      'Just after Minecraft updates itself, this way in can be shut for some days until the server has caught up.',
    ],
  },
  { id: 'console', label: 'FROM A CONSOLE', lines: ["Not yet. A console can't type in an address, and no way round it has been tried here."] },
];

export const HORIZONS_ABOUT: string[] = [
  'Minecraft only draws the land close to you. This server runs a mod made here that draws the land far beyond that, so you see mountains on the horizon and can walk to them.',
  'The mod is for Bedrock players. The server sends the far land to the game by itself: there is nothing to install. Java players share the same world, without the far view.',
  'It is one survival world for everybody. Anyone with the address can come in.',
];

export const HORIZONS_KNOW: string[] = [
  'It is still being tested. Around the start of the world the far land is ready for 8 by 8 kilometres; past that there is none yet.',
  'Something newly built shows in the far view about a minute after the building stops. A hole that was dug shows the next time you join.',
  'Claim the land you build on with a golden shovel, so that nobody else can change it.',
  'The server sleeps while nobody is on it, and it is off whenever this website is off.',
];

/** What the page asks for, and gets: two counts, never a name. */
export type HorizonsStatus = { online: true; players: number; max: number } | { online: false };
export const HORIZONS_STATUS_URL = '/api/minecraft/status';

/** The line by the addresses. */
export function statusWords(status: HorizonsStatus | 'asking' | 'unknown'): string {
  if (status === 'asking') return 'ASKING THE SERVER';
  if (status === 'unknown') return "COULDN'T ASK";
  if (!status.online) return 'NOT ANSWERING NOW';
  return `ONLINE · ${status.players} OF ${status.max} PLAYERS`;
}
