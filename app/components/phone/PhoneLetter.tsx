'use client';

import { LetterBody } from '../LetterWindow';
import PhoneLinks from './PhoneLinks';

/**
 * One letter on the phone (SPEC-android-app.md step 8c, LETTERS): the desktop letter window's own insides (`LetterBody`:
 * its name, the owner's keys, SEND TO, the canvas, the add-a-link box and the pop-ups that open from a card), full width,
 * inside the phone's link catcher so a link on a card opens its phone screen where one is built. Nothing of a letter is
 * copied; the canvas keeps its 4:3 shape and its cards shrink at phone width as they do on the desktop.
 */
export default function PhoneLetter({ letterId }: { letterId: string }) {
  return (
    <PhoneLinks className="phone-letter">
      <LetterBody letterId={letterId} />
    </PhoneLinks>
  );
}
