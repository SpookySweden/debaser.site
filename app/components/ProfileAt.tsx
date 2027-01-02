'use client';

import type { ComponentProps } from 'react';
import { canBeAccount } from '../lib/profile/account-id';
import PublicProfileWindow from './PublicProfileWindow';

/** The profile at an address. Where the address is no person's, it says so, and nothing asks the database for one. */
export default function ProfileAt(props: ComponentProps<typeof PublicProfileWindow>) {
  return canBeAccount(props.userId) ? <PublicProfileWindow {...props} /> : <p className="p-3 text-prose text-ink" data-profile-nobody>NOBODY HAS THIS ADDRESS.</p>;
}
