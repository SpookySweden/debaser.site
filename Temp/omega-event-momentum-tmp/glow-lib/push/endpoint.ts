/**
 * The push services a phone's ping address may belong to (R1130-71 pings): Google's (Chrome, Android, Samsung, Opera),
 * Mozilla's (Firefox), Apple's (Safari, an iPhone's home-screen app) and Microsoft's (Edge). The database's
 * `push_subscribe` keeps the same list (20261205081342_phone_pings.sql), and the ping route checks it again before it
 * sends, so nobody can make the site send requests anywhere else by saving another address as a "phone".
 */
export const PUSH_HOSTS: readonly string[] = ['fcm.googleapis.com', 'android.googleapis.com', 'updates.push.services.mozilla.com'];
export const PUSH_HOST_ENDINGS: readonly string[] = ['.push.apple.com', '.notify.windows.com'];

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000 || !value.startsWith('https://')) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || url.port !== '') return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOSTS.includes(host) || PUSH_HOST_ENDINGS.some((ending) => host.endsWith(ending) && host.length > ending.length);
}
