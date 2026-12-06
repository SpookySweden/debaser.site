/**
 * What the log's lines add up to (SPEC-cardbot.md, push 3): every entity of one match with its tags, the two players,
 * and the game's mode and format. Pure: `events.ts` listens to it and turns its changes into what LIVE shows.
 *
 * - An entity's card name, once the log gives it (`SHOW_ENTITY`, `FULL_ENTITY ... CardID=`, `CHANGE_ENTITY`, or the
 *   `cardId=` inside a `[...]` mention), is remembered for the whole match, so a card hidden again (back to hand,
 *   shuffled into the deck: `HIDE_ENTITY`) stays known.
 * - Tags under `FULL_ENTITY` are how the entity starts; tags under `SHOW_ENTITY` and `CHANGE_ENTITY` are changes (the
 *   game moves a card's zone inside its `SHOW_ENTITY` as often as in a `TAG_CHANGE`), so both reach `changed`.
 * - A player named by BattleTag is found by the `DebugPrintGame` names; a name the game hadn't given yet (the
 *   opponent starts as `UNKNOWN HUMAN PLAYER`) belongs to the one player still without a real name.
 * - The opening batch is everything made before the first block: both starting decks, heroes and hero powers.
 */
import type { EntityRef, PowerLine } from './power-parser';
import { CARD_TYPES, ZONES, named } from './enums';

export const UNKNOWN_HUMAN_PLAYER = 'UNKNOWN HUMAN PLAYER';

export type Entity = {
  id: number;
  /** The card, once the log has named it; kept for the whole match. */
  cardId: string | null;
  tags: Map<string, string>;
  /** Made in the opening batch (a starting-deck card, a hero), not during play. */
  opening: boolean;
};

export type Player = { entityId: number; playerId: number; name: string | null };

export type GameListener = {
  /** An entity made during the match, once its detail lines are in. */
  created?(entity: Entity): void;
  /** A tag changed (a `TAG_CHANGE`, a `HIDE_ENTITY`, or a detail line under `SHOW_ENTITY` / `CHANGE_ENTITY`). */
  changed?(entity: Entity, tag: string, value: string, before: string | undefined): void;
  /** `SHOW_ENTITY`: the log named a card, once its detail lines are in. */
  shown?(entity: Entity): void;
  blockStart?(blockType: string, entity: Entity | null): void;
  blockEnd?(): void;
};

export class GameState {
  readonly entities = new Map<number, Entity>();
  readonly players = new Map<number, Player>();
  gameEntityId = 1;
  /** True until the first block: what is made now is the opening batch. */
  opening = true;
  gameType: string | null = null;
  formatType: string | null = null;
  private packet: { entity: Entity; changes: boolean; show: boolean; create: boolean } | null = null;

  constructor(private readonly listener: GameListener = {}) {}

  zone(entity: Entity): string | null {
    const z = entity.tags.get('ZONE');
    return z === undefined ? null : named(z, ZONES);
  }

  cardType(entity: Entity): string | null {
    const t = entity.tags.get('CARDTYPE');
    return t === undefined ? null : named(t, CARD_TYPES);
  }

  controller(entity: Entity): number | null {
    const c = entity.tags.get('CONTROLLER');
    return c === undefined ? null : Number(c);
  }

  number(entity: Entity, tag: string): number | null {
    const v = entity.tags.get(tag);
    return v === undefined || !/^-?\d+$/.test(v) ? null : Number(v);
  }

  playerByEntity(entityId: number): Player | null {
    for (const player of this.players.values()) if (player.entityId === entityId) return player;
    return null;
  }

  /** The entity a line names, or null when it can't be told yet. */
  resolve(ref: EntityRef): Entity | null {
    if ('id' in ref) return this.entities.get(ref.id) ?? null;
    if (ref.name === 'GameEntity') return this.entities.get(this.gameEntityId) ?? null;
    const player = this.playerNamed(ref.name);
    return player ? (this.entities.get(player.entityId) ?? null) : null;
  }

  private playerNamed(name: string): Player | null {
    const all = [...this.players.values()];
    const exact = all.filter((p) => p.name === name);
    if (exact.length === 1) return exact[0];
    if (exact.length > 1 || name === UNKNOWN_HUMAN_PLAYER) return null;
    const unnamed = all.filter((p) => p.name === null || p.name === UNKNOWN_HUMAN_PLAYER);
    if (unnamed.length !== 1) return null;
    unnamed[0].name = name;
    return unnamed[0];
  }

  private entity(id: number): Entity {
    let e = this.entities.get(id);
    if (!e) {
      e = { id, cardId: null, tags: new Map(), opening: this.opening };
      this.entities.set(id, e);
    }
    return e;
  }

  private learn(entity: Entity | null, ref: EntityRef): void {
    if (entity && 'id' in ref && ref.cardId && entity.cardId === null) entity.cardId = ref.cardId;
  }

  private set(entity: Entity, tag: string, value: string, announce: boolean): void {
    const before = entity.tags.get(tag);
    entity.tags.set(tag, value);
    if (announce && before !== value) this.listener.changed?.(entity, tag, value, before);
  }

  /** The detail lines of the entity line before are over. */
  private close(): void {
    const p = this.packet;
    this.packet = null;
    if (!p) return;
    if (p.create && !p.entity.opening) this.listener.created?.(p.entity);
    if (p.show) this.listener.shown?.(p.entity);
  }

  /** Whatever detail lines are still open belong to the entity before: settle them (call before reading the state). */
  settle(): void {
    this.close();
  }

  feed(line: PowerLine): void {
    if (line.kind === 'tag') {
      if (this.packet) this.set(this.packet.entity, line.tag, line.value, this.packet.changes);
      return;
    }
    this.close();
    switch (line.kind) {
      case 'game-info':
        if (line.key === 'GameType') this.gameType = line.value;
        if (line.key === 'FormatType') this.formatType = line.value;
        return;
      case 'player-name': {
        const player = this.players.get(line.playerId);
        if (player) player.name = line.name === '' ? null : line.name;
        else this.players.set(line.playerId, { entityId: -1, playerId: line.playerId, name: line.name });
        return;
      }
      case 'game-entity':
        this.gameEntityId = line.id;
        this.packet = { entity: this.entity(line.id), changes: false, show: false, create: false };
        return;
      case 'player': {
        const known = this.players.get(line.playerId);
        this.players.set(line.playerId, { entityId: line.id, playerId: line.playerId, name: known?.name ?? null });
        this.packet = { entity: this.entity(line.id), changes: false, show: false, create: false };
        return;
      }
      case 'full-entity': {
        const e = this.entity(line.id);
        if (line.cardId) e.cardId = line.cardId;
        this.packet = { entity: e, changes: false, show: false, create: true };
        return;
      }
      case 'full-entity-update': {
        const known = this.resolve(line.entity);
        // An entity first met as an update (a log that holds only the PowerTaskList copy, which updates what GameState
        // created): made here, as a creation, as hslog does.
        if (!known && 'id' in line.entity) {
          const e = this.entity(line.entity.id);
          if (line.cardId) e.cardId = line.cardId;
          this.packet = { entity: e, changes: false, show: false, create: true };
          return;
        }
        if (!known) return;
        if (line.cardId) known.cardId = line.cardId;
        this.packet = { entity: known, changes: true, show: false, create: false };
        return;
      }
      case 'show-entity': {
        const e = this.resolve(line.entity);
        if (!e) return;
        e.cardId = line.cardId;
        this.packet = { entity: e, changes: true, show: true, create: false };
        return;
      }
      case 'change-entity': {
        const e = this.resolve(line.entity);
        if (!e) return;
        e.cardId = line.cardId;
        this.packet = { entity: e, changes: true, show: false, create: false };
        return;
      }
      case 'hide-entity': {
        const e = this.resolve(line.entity);
        if (e) this.set(e, line.tag, line.value, true);
        return;
      }
      case 'tag-change': {
        const e = this.resolve(line.entity);
        if (!e) return;
        this.set(e, line.tag, line.value, true);
        this.learn(e, line.entity);
        return;
      }
      case 'block-start': {
        this.opening = false;
        const e = this.resolve(line.entity);
        this.listener.blockStart?.(line.blockType, e);
        this.learn(e, line.entity);
        return;
      }
      case 'block-end':
        this.listener.blockEnd?.();
        return;
      case 'create-game':
        return;
    }
  }
}
