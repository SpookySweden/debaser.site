import { PHONE_ROOT } from '../phone/paths';
import { askWho, sketchOn } from './try-store';

/**
 * Somebody without a name wants to do what needs one; `what` is the word for it ("ANSWER", "POST"), for the walk to say. True: there is a name now, go on.
 * False: they turned back or the page is being left, so leave everything as it stands; whoever asks has kept the words already.
 * Until there is a walk to a name it leads to the ACCOUNT page and answers false.
 */
export async function needName(what: string, { named, go }: { named: boolean; go: (href: string) => void }): Promise<boolean> {
  if (named) return true;
  // The door's sketches: the walk comes up here. What they were about to do is never done for
  // them, even where they have an account now: whoever asked still holds the page as nobody, so they press again, as themselves.
  if (sketchOn()) {
    await askWho(what);
    return false;
  }
  go(`${PHONE_ROOT}/account`);
  return false;
}
