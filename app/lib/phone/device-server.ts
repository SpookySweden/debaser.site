import { userAgent, type NextRequest } from 'next/server';
import { browserSaysPhone } from './forward';

/**
 * The request's own word on what it is (proxy.ts and /m/switch): a phone by `browserSaysPhone`, a search bot, and
 * `phoneSign` (the hint OR the user agent says phone: what keeps a phone on /m when the two disagree, R1205-28).
 */
export function deviceOf(request: NextRequest): { mobile: boolean; bot: boolean; phoneSign: boolean } {
  const { device, isBot } = userAgent(request);
  const hint = request.headers.get('sec-ch-ua-mobile');
  const userAgentSaysPhone = device.type === 'mobile';
  return { mobile: browserSaysPhone(hint, userAgentSaysPhone), bot: isBot, phoneSign: hint?.trim() === '?1' || userAgentSaysPhone };
}
