import { PHONE_ROOT } from '../phone/paths';

/**
 * Somebody without a name wants to do what needs one (send an answer, a post). What they wrote is kept by whoever calls this; it
 * only leads to where one gets a name. Today that is the ACCOUNT page.
 */
export function needName(router: { push: (href: string) => void }): void {
  router.push(`${PHONE_ROOT}/account`);
}
