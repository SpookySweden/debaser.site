/**
 * LIVE's words for a match (SPEC-cardbot.md, push 3): the match line, and each opponent card's line, `T5 PLAYED
 * Fireball (created by Cinderstorm Mage)`. Pure, so the checks read the same words the window shows.
 */
import type { MatchView, Seen } from '../hearthstone/events';

/** A card's name from its id, or from a card number; the id itself when the card data doesn't know it. */
export type NameOf = { id(cardId: string): string; dbf(dbfId: number): string | null };

function made(seen: Seen, name: NameOf): string {
  if (!seen.created) return '';
  const by = seen.by ? name.id(seen.by) : seen.byDbf !== null ? name.dbf(seen.byDbf) : null;
  return by ? ` (created by ${by})` : ' (created)';
}

/** What happened, in capitals, then the card. */
export function seenWords(seen: Seen, name: NameOf): string {
  const card = seen.card ? name.id(seen.card) : null;
  const t = `T${seen.turn}`;
  switch (seen.how) {
    case 'played':
      return `${t} PLAYED ${card ?? 'a card'}${seen.wasKnown ? ' (was known)' : ''}${made(seen, name)}`;
    case 'secret': {
      if (!card) return `${t} SECRET (${seen.cls ? seen.cls.replace(/_/g, ' ') : 'class unknown'}, unknown)${seen.from === 'DECK' ? ' from their deck' : ''}`;
      const went = seen.triggered !== null ? ` (triggered T${seen.triggered})` : '';
      return `${t} SECRET ${card}${went}${seen.from === 'DECK' ? ' from their deck' : ''}${made(seen, name)}`;
    }
    case 'quest':
      return `${t} QUEST ${card ?? '(unknown)'}${made(seen, name)}`;
    case 'revealed':
      return `${t} REVEALED${seen.joust ? ' (joust)' : ''}, in deck: ${card ?? 'a card'}${made(seen, name)}`;
    case 'discarded':
      return `${t} DISCARDED ${card ?? 'a card'}${made(seen, name)}`;
    case 'burned':
      return `${t} BURNED ${card ?? 'a card'}${made(seen, name)}`;
    case 'milled':
      return `${t} MILLED / DESTROYED FROM DECK ${card ?? 'a card'}${made(seen, name)}`;
    case 'pulled':
      return `${t} PULLED FROM ${seen.from === 'HAND' ? 'HAND' : 'DECK'} ${card ?? 'a card'}${made(seen, name)}`;
    case 'took':
      return `${t} TOOK your ${card ?? 'card'}`;
    case 'copied':
      return `${t} COPIED your ${card ?? 'card'}${seen.by ? ` (${name.id(seen.by)})` : ''}`;
    case 'summoned':
      return `${t} SUMMONED ${card ?? 'a minion'}${made(seen, name)}`;
  }
}

/** The folded line under the opponent's list (kind 7): `+ 9 summoned (Silver Hand Recruit x4, ...)`. */
export function summonedWords(summoned: readonly Seen[], name: NameOf): string {
  const counts = new Map<string, number>();
  for (const s of summoned) {
    const n = s.card ? name.id(s.card) : 'unknown';
    counts.set(n, (counts.get(n) ?? 0) + 1);
  }
  const parts = [...counts].map(([n, c]) => (c > 1 ? `${n} x${c}` : n));
  return `+ ${summoned.length} summoned (${parts.join(', ')})`;
}

/** The match line: mode, format, turn, whose turn, first or coin; or how it ended. */
export function matchLine(match: MatchView): string {
  if (!match.tracked) return `NOT TRACKED: ${match.mode ?? 'THIS MODE'}`;
  const parts: string[] = [];
  if (match.mode) parts.push(match.mode);
  if (match.format) parts.push(match.format);
  if (match.over) {
    parts.push(match.result ? `MATCH OVER: ${match.result}` : 'MATCH OVER');
  } else {
    parts.push(`TURN ${Math.max(1, match.turn)}`);
    if (match.yourTurn !== null) parts.push(match.yourTurn ? 'YOUR TURN' : 'THEIR TURN');
  }
  if (match.you.first !== null) parts.push(match.you.first ? 'YOU WENT FIRST' : 'YOU HAD THE COIN');
  return parts.join(' · ');
}
