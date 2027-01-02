import { SITE_ACCOUNT_ID } from '../auth/builtin-account';
import { PROFILE_DATA_SOURCE } from './repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Whether an id, as it stands in an address, can be somebody's account. The database knows people by UUIDs and answers anything else with
 * an error, so nobody is looked for under a name that is none: a made-up person of the door's sketch (`/profile/sol`), one's own page
 * there (`/profile/me`), a guest's browser (`visitor:...`), a mistyped address. The mock store takes any id.
 */
export const canBeAccount = (id: string): boolean => PROFILE_DATA_SOURCE !== 'supabase' || UUID.test(id) || id === SITE_ACCOUNT_ID;
