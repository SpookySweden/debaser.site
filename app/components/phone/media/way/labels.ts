/** What a person calls the place a video comes from. */
const NAMES: Readonly<Record<string, string>> = { youtube: 'YouTube', peertube: 'PeerTube', internet_archive: 'Archive', kino: 'Kino', vimeo: 'Vimeo', twitch: 'Twitch', jellyfin: 'A friend’s server', nasa: 'NASA' };
export const platformLabel = (platform: string): string => NAMES[platform] ?? platform.replaceAll('_', ' ');
