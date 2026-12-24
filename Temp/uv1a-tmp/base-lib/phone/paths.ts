/** Where the phone layout lives (SPEC-android-app.md, THE SHAPE): every phone screen is under `/m`. */
export const PHONE_ROOT = '/m';

/** True for `/m` and anything under it (`/m/media`), never for a desktop address that merely starts with m (`/media`). */
export function isPhonePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === PHONE_ROOT || pathname.startsWith(`${PHONE_ROOT}/`);
}
