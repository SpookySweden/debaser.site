/**
 * One line of Hearthstone's Power.log -> what it says (SPEC-cardbot.md, push 3). Only `GameState.` lines count: the game
 * writes every event a second time as `PowerTaskList` lines, and reading both would see everything twice. Pure: no
 * state, no browser; `game-state.ts` keeps what the lines add up to.
 *
 * The line shapes are python-hslog's (`hslog/tokens.py`, HearthSim, MIT License, Copyright (c) Jerome Leclanche and
 * contributors, read 2026-12-06): the modern `BLOCK_START` and the old `ACTION_START` (logs from 2016-2017) both, the
 * entity forms (`GameEntity`, a number, `[... id=n ...]`, a player's name) and the `tag=... value=...` detail lines.
 */
import { BLOCK_TYPES, TAG_NAMES, named } from './enums';

/** How a line names an entity: by number (bare or inside `[...]`), or by a name (`GameEntity`, a player's BattleTag). */
export type EntityRef = { id: number; cardId: string | null } | { name: string };

export type PowerLine =
  | { kind: 'create-game' }
  | { kind: 'game-entity'; id: number }
  | { kind: 'player'; id: number; playerId: number }
  | { kind: 'full-entity'; id: number; cardId: string | null }
  | { kind: 'full-entity-update'; entity: EntityRef; cardId: string | null }
  | { kind: 'show-entity'; entity: EntityRef; cardId: string }
  | { kind: 'change-entity'; entity: EntityRef; cardId: string }
  | { kind: 'hide-entity'; entity: EntityRef; tag: string; value: string }
  | { kind: 'tag-change'; entity: EntityRef; tag: string; value: string }
  /** A detail line under the entity line before it. */
  | { kind: 'tag'; tag: string; value: string }
  | { kind: 'block-start'; blockType: string; entity: EntityRef }
  | { kind: 'block-end' }
  /** `DebugPrintGame`: `GameType`, `FormatType`, `BuildNumber`, `ScenarioID`. */
  | { kind: 'game-info'; key: string; value: string }
  | { kind: 'player-name'; playerId: number; name: string };

const GAME_STATE = /GameState\.(DebugPrintPower|DebugPrintGame)\(\) - (.*)$/;

const CREATE_GAME = /^CREATE_GAME$/;
const GAME_ENTITY = /^GameEntity EntityID=(\d+)/;
const PLAYER = /^Player EntityID=(\d+) PlayerID=(\d+)/;
const FULL_CREATE = /^FULL_ENTITY - Creating ID=(\d+) CardID=(\w*)$/;
const FULL_UPDATE = /^FULL_ENTITY - Updating (.+) CardID=(\w*)$/;
const SHOW = /^SHOW_ENTITY - Updating Entity=(.+) CardID=(\w+)$/;
const CHANGE = /^CHANGE_ENTITY - Updating Entity=(.+) CardID=(\w+)$/;
const HIDE = /^HIDE_ENTITY - Entity=(.+) tag=(\w+) value=(-?\w+)$/;
const TAG_CHANGE = /^TAG_CHANGE Entity=(.+?) tag=(\w+) value=(-?\w+)/;
const TAG = /^tag=(\w+) value=(-?\w+)$/;
const BLOCK_START = /^BLOCK_START BlockType=(\w+) Entity=(.+?) EffectCardId=/;
const ACTION_START_NEW = /^ACTION_START SubType=(\w+) Entity=(.+?) EffectCardId=/;
const ACTION_START_OLD = /^ACTION_START Entity=(.+?) (?:SubType|BlockType)=(\w+) Index=/;
const BLOCK_END = /^(?:ACTION|BLOCK)_END$/;
const PLAYER_NAME = /^PlayerID=(\d+), PlayerName=(.*)$/;
const GAME_INFO = /^(GameType|FormatType|BuildNumber|ScenarioID)=(.*)$/;

const BRACKET_ID = /(?:^\[|\s)id=(\d+)/;
const BRACKET_CARD = /\scardId=(\w*)/;

/** An entity as a line names it. */
export function entityRef(text: string): EntityRef {
  const t = text.trim();
  if (/^\d+$/.test(t)) return { id: Number(t), cardId: null };
  if (t.startsWith('[')) {
    const id = BRACKET_ID.exec(t);
    if (id) {
      const card = BRACKET_CARD.exec(t);
      return { id: Number(id[1]), cardId: card && card[1] ? card[1] : null };
    }
  }
  return { name: t };
}

const tagName = (tag: string) => named(tag, TAG_NAMES);

/** What one log line says, or null when it isn't a GameState line the reader uses. */
export function parsePowerLine(line: string): PowerLine | null {
  if (!line.includes('GameState.')) return null;
  const found = GAME_STATE.exec(line);
  if (!found) return null;
  const message = found[2].trim();
  if (found[1] === 'DebugPrintGame') {
    const player = PLAYER_NAME.exec(message);
    if (player) return { kind: 'player-name', playerId: Number(player[1]), name: player[2].trim() };
    const info = GAME_INFO.exec(message);
    return info ? { kind: 'game-info', key: info[1], value: info[2].trim() } : null;
  }

  let m: RegExpExecArray | null;
  if ((m = TAG.exec(message))) return { kind: 'tag', tag: tagName(m[1]), value: m[2] };
  if ((m = TAG_CHANGE.exec(message))) return { kind: 'tag-change', entity: entityRef(m[1]), tag: tagName(m[2]), value: m[3] };
  if ((m = BLOCK_START.exec(message))) return { kind: 'block-start', blockType: named(m[1], BLOCK_TYPES), entity: entityRef(m[2]) };
  if (BLOCK_END.test(message)) return { kind: 'block-end' };
  if ((m = FULL_CREATE.exec(message))) return { kind: 'full-entity', id: Number(m[1]), cardId: m[2] || null };
  if ((m = SHOW.exec(message))) return { kind: 'show-entity', entity: entityRef(m[1]), cardId: m[2] };
  if ((m = HIDE.exec(message))) return { kind: 'hide-entity', entity: entityRef(m[1]), tag: tagName(m[2]), value: m[3] };
  if ((m = FULL_UPDATE.exec(message))) return { kind: 'full-entity-update', entity: entityRef(m[1]), cardId: m[2] || null };
  if ((m = CHANGE.exec(message))) return { kind: 'change-entity', entity: entityRef(m[1]), cardId: m[2] };
  if ((m = ACTION_START_NEW.exec(message))) return { kind: 'block-start', blockType: named(m[1], BLOCK_TYPES), entity: entityRef(m[2]) };
  if ((m = ACTION_START_OLD.exec(message))) return { kind: 'block-start', blockType: named(m[2], BLOCK_TYPES), entity: entityRef(m[1]) };
  if (CREATE_GAME.test(message)) return { kind: 'create-game' };
  if ((m = GAME_ENTITY.exec(message))) return { kind: 'game-entity', id: Number(m[1]) };
  if ((m = PLAYER.exec(message))) return { kind: 'player', id: Number(m[1]), playerId: Number(m[2]) };
  return null;
}
