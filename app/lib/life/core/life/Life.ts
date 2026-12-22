import { Emitter } from '../engine/Emitter';
import {
  Body, corruptBody, countBody, gainBody, gildBody, goldMost, heartShape, heartSlots, isArmour, LifeConfig, Loss, loseBody, PixelKind,
  pixelColour, Point, regrowBody, restoreBody, uncorruptBody,
} from './lifeMath';
import { clamp, hexColour } from '../sim/maths';

// A character's life: a row of heart pixels (see lifeMath.ts) and how many of them are still there.
// The body's pixels (purple, gold, pink) are on the bar and in the heart; armour pixels (brown, silver) only on the bar,
// at its right end. They're counted separately: damage takes armour first, hunger and food only touch the body.
// Gold pixels are tough: hurt (damage, blows) takes them, hunger never does (see "the body's pixels" in lifeMath.ts).
// The bar and the heart are both drawn from this; nothing else stores life.
// Emits 'change' when anything changes, and 'resize' when the number of armour pixels changes (armour put on or off)
// or the body grows (regrow).
export class Life extends Emitter {
  heart: { w: number; h: number; pixels: Point[] }; // where each body pixel sits in the heart (a new shape when the body grows)
  private body: PixelKind[]; // the body's pixels, in bar order: the ones still there, then the lost ones (lifeMath.ts)
  private baseArmour: PixelKind[]; // armour pixels it always has (the player's from life.json)
  private armourKinds: PixelKind[]; // all its armour pixels: base, then worn armour's
  private all: PixelKind[] = []; // body then armour: the whole bar
  private bodyLeft: number;
  private armourLeft: number;
  private dents = 0; // blows the outermost armour pixel has taken without going (tough armour, see blow)
  goldLost = 0; // gold pixels it has lost to hurt (for Dev Info)
  hungerHeld = 0; // heart pixels hunger couldn't take because only gold was left (for Dev Info)
  hurt = 0; // body pixels it has lost to hurt (bites, blows, the black hole...: not hunger), all told (a carried potion is drunk after it: Things.ts)

  // `basePixels` = how many pixels the character is drawn with. `extra` = their gold, purple and armour pixels
  // (the player's come from life.json; other characters have none for now).
  constructor(readonly config: LifeConfig, basePixels: number, extra: LifeConfig['player'] = config.player) {
    super();
    // At most gold.maxShare of a heart may be gold, whatever life.json's player.gold says (or a test run's &set=).
    const most = goldMost(config, basePixels);
    if (extra.gold > most) {
      console.warn(`life.json: player.gold is ${extra.gold}, but gold.maxShare lets a ${basePixels}-pixel heart have only ${most} gold: it starts with ${most}`);
      extra = { ...extra, gold: most };
    }
    const slots = heartSlots(config, basePixels, extra);
    this.body = slots.filter((k) => !isArmour(k));
    this.baseArmour = slots.filter(isArmour);
    this.armourKinds = [...this.baseArmour];
    this.rebuild();
    this.heart = heartShape(this.body.length);
    this.bodyLeft = this.body.length;
    this.armourLeft = this.armourKinds.length;
  }

  // Every pixel, in bar order: the body's, then the armour's.
  get slots(): readonly PixelKind[] {
    return this.all;
  }

  // How many body pixels are still there (the health that hunger and food change).
  get value(): number {
    return this.bodyLeft;
  }

  // How many body pixels a full heart has.
  get max(): number {
    return this.body.length;
  }

  // How many armour pixels are still there, and how many there are in all.
  get armour(): number {
    return this.armourLeft;
  }

  get armourMax(): number {
    return this.armourKinds.length;
  }

  // Colour of bar pixel i, as a number Phaser can draw with.
  colour(i: number): number {
    return hexColour(pixelColour(this.config, this.all, i, this.bodyLeft, this.armourLeft));
  }

  // How many of the body pixels still there are gold (tough: hunger can't take them).
  get gold(): number {
    return countBody(this.bodyNow, 'gold');
  }

  // How many of its body pixels may be gold at most (life.json gold.maxShare of a full heart).
  get goldMost(): number {
    return goldMost(this.config, this.body.length);
  }

  // How many more pixels a potion could turn gold now (0 = its heart is as gold as it may be, or has no pink).
  get goldRoom(): number {
    return Math.max(0, Math.min(this.goldMost - this.gold, this.body.filter((k) => k === 'pink').length));
  }

  // Turns one pink pixel purple ("corrupted"), keeping the bar order from life.json: one still there if it can,
  // else a lost one (it comes back purple). Never gold. Returns false if there is no pink pixel left to corrupt.
  corrupt(): boolean {
    return this.setBody(corruptBody(this.config, this.bodyNow), true);
  }

  // Turns one purple ("corrupted") pixel back to pink. Returns false if none is corrupted.
  uncorrupt(): boolean {
    return this.setBody(uncorruptBody(this.config, this.bodyNow), true);
  }

  // A potion (src/sim/Potions.ts): up to `pixels` pink pixels turn gold (lost ones come back gold first, so it heals
  // them), never more than goldMost gold in all. Returns how many turned gold.
  gild(pixels: number): number {
    const { body, made } = gildBody(this.config, this.bodyNow, Math.round(pixels), this.goldMost);
    if (made > 0) this.setBody(body, true);
    return made;
  }

  // Adds pixels to the body (eating), or with a negative amount, takes pixels away (damage: hurt): the armour's first
  // (from the right end of the bar), then the body's (gold too).
  change(amount: number): void {
    amount = Math.round(amount);
    if (amount < 0) {
      const absorbed = Math.min(this.armourLeft, -amount);
      this.armourLeft -= absorbed;
      if (this.take(-amount - absorbed, 'hurt') === 0 && absorbed > 0) this.emit('change', this.bodyLeft);
    } else this.give(amount);
  }

  // Takes `blows` blows in a fight (src/sim/Combat.ts): each knocks off one armour pixel (from the right end of the
  // bar), then, once the armour is gone, one body pixel. Some armour is tougher: `takes` says how many blows one pixel
  // of a kind takes before it goes (metal: 2), so it only gets dented by the first. Returns how many pixels went.
  blow(blows: number, takes: Partial<Record<PixelKind, number>> = {}): number {
    let body = 0;
    let armour = this.armourLeft;
    for (let i = 0; i < blows; i++) {
      if (armour > 0) {
        if (++this.dents < (takes[this.armourKinds[armour - 1]] ?? 1)) continue;
        this.dents = 0;
        armour--;
      } else body++;
    }
    const knocked = this.armourLeft - armour;
    this.armourLeft = armour;
    const lost = this.take(body, 'hurt');
    if (lost === 0 && knocked > 0) this.emit('change', this.bodyLeft);
    return knocked + lost;
  }

  // How many blows the armour it has left can still take (see blow: a metal pixel takes `takes.silver`), e.g. to
  // work out whether a fight can be won.
  armourBlows(takes: Partial<Record<PixelKind, number>> = {}): number {
    let n = 0;
    for (let i = 0; i < this.armourLeft; i++) n += takes[this.armourKinds[i]] ?? 1;
    return Math.max(0, n - this.dents);
  }

  // Adds or takes away body pixels only, whatever armour it has on: hunger (armour doesn't stop it, and it can't take
  // gold pixels: it stops at them), or healing.
  changeBody(amount: number): void {
    amount = Math.round(amount);
    if (amount < 0) {
      const want = Math.min(-amount, this.bodyLeft);
      this.hungerHeld += want - this.take(want, 'hunger');
    } else this.give(amount);
  }

  // Puts the body back as saved (loading a world, travelling, coming back from out in the world): `value` pixels
  // still there, `gold` of them gold (left out = as many gold as it has now: an older save). Neither hurt nor hunger.
  restore(value: number, gold = this.gold): void {
    this.setBody(restoreBody(this.config, this.body, value, Math.min(gold, this.goldMost))); // (never more gold than it may have)
  }

  // Puts armour on (or, with none, takes it off): `kinds` = its armour pixels (brown, silver), `left` = how many of
  // them are still there (armour that has been hit before has lost some). Any armour it always has stays.
  setArmour(kinds: PixelKind[], left = kinds.length): void {
    const { order } = this.config;
    const before = this.armourKinds.length;
    this.armourKinds = [...this.baseArmour, ...kinds.filter(isArmour)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    this.armourLeft = clamp(this.baseArmour.length + left, 0, this.armourKinds.length);
    this.dents = 0;
    this.rebuild();
    if (this.armourKinds.length !== before) this.emit('resize');
    this.emit('change', this.bodyLeft);
  }

  // The body grows (or shrinks) to `basePixels` pixels: your child growing up (src/sim/GrowingUp.ts), one pink pixel
  // for every pixel it is drawn with. It keeps the share of its heart it has (grownLeft in lifeMath.ts), its purple
  // and gold pixels and its armour; the heart takes the shape for its new size.
  regrow(basePixels: number): void {
    if (basePixels === this.body.length || basePixels < 1) return;
    const grown = regrowBody(this.config, this.bodyNow, basePixels);
    this.body = grown.kinds;
    this.bodyLeft = grown.left;
    this.heart = heartShape(this.body.length);
    this.rebuild();
    this.emit('resize');
    this.emit('change', this.bodyLeft);
  }

  // How many of the worn armour's pixels are gone (worn armour takes the hits before any armour it always has).
  get wornDamage(): number {
    const worn = this.armourKinds.length - this.baseArmour.length;
    return Math.min(worn, this.armourKinds.length - this.armourLeft);
  }

  // The body as it is now (lifeMath.ts works on it).
  private get bodyNow(): Body {
    return { kinds: this.body, left: this.bodyLeft };
  }

  // Takes up to `n` body pixels by hurt or hunger (lifeMath.ts loseBody). Returns how many went.
  private take(n: number, by: Loss): number {
    if (n <= 0) return 0;
    const { body, lost, gold } = loseBody(this.config, this.bodyNow, n, by);
    this.goldLost += gold;
    if (by === 'hurt') this.hurt += lost;
    if (lost > 0) this.setBody(body);
    return lost;
  }

  // Brings up to `n` lost body pixels back (eating, healing).
  private give(n: number): void {
    if (n > 0 && this.bodyLeft < this.body.length) this.setBody(gainBody(this.config, this.bodyNow, n));
  }

  // The body is now `b` (null = nothing changed). `always` = emit 'change' even if as many pixels are left (some
  // changed colour). Returns whether there was a new body.
  private setBody(b: Body | null, always = false): boolean {
    if (!b) return false;
    const changed = always || b.left !== this.bodyLeft || b.kinds.some((k, i) => k !== this.body[i]);
    this.body = b.kinds;
    this.bodyLeft = b.left;
    this.rebuild();
    if (changed) this.emit('change', this.bodyLeft);
    return true;
  }

  private rebuild(): void {
    this.all = [...this.body, ...this.armourKinds];
  }
}

// (Drawing the heart is the drawing side's: src/ui/heartArt.ts.)
