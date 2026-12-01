import { userAgent, type NextRequest } from 'next/server';
import { browserSaysPhone } from './forward';

/** The request's own word on what it is (proxy.ts and /m/switch): a phone by `browserSaysPhone`, and a search bot. */
export function deviceOf(request: NextRequest): { mobile: boolean; bot: boolean } {
  const { device, isBot } = userAgent(request);
  return { mobile: browserSaysPhone(request.headers.get('sec-ch-ua-mobile'), device.type === 'mobile'), bot: isBot };
}
