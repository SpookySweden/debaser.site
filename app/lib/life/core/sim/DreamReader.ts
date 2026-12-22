// The dream reader (docs/design/SYNTHESIS.md section 6; .conductor/CONTRACTS.md step 23): a dream typed in plain English
// is read into ideas the world understands (propositions: do, go, feel, value, belief, relate), with how sure it is and
// the words each came from; words it can't place are kept as the dream's imagery. No AI model, no network, no clock and
// no randomness: the same text and the same dreamer's world always give the same reading. The words and the rules are
// data (public/data/dreams.json); this file has no game imports, so it runs anywhere (`npm test` runs it directly).
//
// The steps, as the design lists them: clean up (lower case, contractions) -> names (fuzzy, among those it knows) ->
// spelling (against the lexicon) -> phrases -> clauses -> a frame for each clause (who, does, modal, negated, what, to
// whom, where) -> references (names, pronouns, roles) -> propositions. What the character makes of them is step 25's.

export interface LexEntry {
  pos: string | string[];
  concept?: string | Record<string, string>;
  synonyms?: string[];
  broader?: string;
  value?: string; // 'LIFE:-': which value "X is good" is about, and which way
  factor?: number; // a modal's: how sure it makes the clause
}

export interface DreamRule {
  verb: string;
  act?: string;
  claim?: string;
  item?: string;
  person?: boolean | 'quant' | 'beast' | 'friend' | 'child';
  bare?: boolean;
  self?: boolean;
  prep?: string;
  confidence?: number;
}

export interface DreamsData {
  maxChars: number;
  imageryMost: number;
  spelling: { minLength: number; slip: number; firstLetter: number; limits: [number, number][]; keyboard: string[] };
  contractions: Record<string, string>;
  irregulars: Record<string, string>;
  grammar: {
    leadIns: string[];
    leadInSubjects: string[];
    hypotheticals: string[];
    copulas: string[];
    serial: string[];
    clauseAlways: string[];
    clauseMaybe: string[];
    carriesNegation: string[];
    hypotheticalClause: string[];
    personPreps: string[];
    placePreps: string[];
    selfWords: string[];
    pronouns: { people: string[]; things: string[]; either: string[] };
    instead: string[];
    except: string[];
    negQuants: string[];
    away: string[];
    awayPreps: string[];
    whyWords: string[];
    whoWords: string[];
    whyModals: string[];
    notObliged: string[];
    sayVerbs: string[];
    elseWords: string[];
    pastMarkers: string[];
    pastBe: string[];
    subjects: string[];
  };
  feelings?: Record<string, number>; // which way each feeling points (joy 1, sadness -1)
  items: Record<string, string>;
  rules: { list: DreamRule[] };
  negate: Record<string, { act?: string; value?: string; sign?: number; needsTarget?: boolean } | string>;
  subjectClaims: { list: DreamRule[] };
  confidence: { base: number; fixFactor: number; partialName: number; firstPerson: number; hypothetical: number; flipped: number; nothing: number; coverage: number };
  lexicon: Record<string, LexEntry>;
}

// The dreamer's world, as far as the reader needs it. `known` is whoever it knows, most liked first.
export interface DreamWorld {
  self: { id: string; name: string };
  known: { id: string; name: string; liking?: number }[];
  partner: string | null;
  parents: string[];
  children: string[];
  feeder: string | null; // whoever feeds it ("the baker", "the one who feeds you")
}

export type PropositionKind = 'do' | 'go' | 'feel' | 'value' | 'belief' | 'relate';

export interface Proposition {
  kind: PropositionKind;
  act?: string;
  item?: string;
  place?: string;
  target?: string;
  feeling?: string;
  value?: string;
  sign?: number;
  claim?: string;
  confidence: number;
  words: string[];
}

export interface DreamReading {
  propositions: Proposition[];
  imagery: string[];
  confidence: number;
}

// One sense of a word: its base form, part of speech and what it means to the world (following `broader` up).
interface Sense {
  base: string;
  pos: string;
  concept: string | null;
  value: string | null;
  factor: number | null;
}

interface Tok {
  text: string; // as typed (lower case)
  word: string; // put right, if it was misspelt
  senses: Sense[];
  fixed: boolean;
  person: string | null; // a name: who
  partial: boolean; // only part of a name, with others that would fit
  poss: boolean; // 's after it
  punct: string | null;
}

type NpKind = 'you' | 'i' | 'person' | 'quant' | 'quantThing' | 'beast' | 'item' | 'place' | 'gerund' | 'other';

interface Np {
  kind: NpKind;
  toks: Tok[];
  people: string[]; // resolved (a character id each)
  role: string | null; // the role word's meaning: friend, child...
  item: string | null;
  place: string | null;
  owner: string | null; // whose: "MARN's home" (a character id)
  feel: string | null;
  claim: string | null;
  relate: number | null;
  value: string | null;
  evalSign: number | null;
  far: boolean;
}

interface Frame {
  subject: Np | null; // null = it's said to the dreamer (an order, "go home")
  verb: Tok | null;
  copula: boolean;
  objects: Np[];
  preps: { prep: string; np: Np }[];
  neg: boolean;
  factor: number;
  hypothetical: boolean;
  firstPerson: boolean;
  sayings: Tok[];
  ignore: boolean; // read as nothing: what to do "rather than" / "instead of", "you don't have to ...", a story about the past
  except: string[]; // "feed everyone except EDDA": a don't for them
  gerund: Tok[]; // "giving apples to edda made you sad": the act talked about, whole
  reported: boolean; // what someone is told or said not to say ("don't say she's a coward")
  insteadAfter: boolean; // "... but I talked instead": the clause before is what it didn't do
}

// What a word's concept is under one part of speech, going up its broader words.
function conceptOf(lex: Record<string, LexEntry>, word: string, pos: string, seen = 0): string | null {
  const e = lex[word];
  if (!e) return null;
  const c = typeof e.concept === 'string' ? e.concept : e.concept?.[pos];
  if (c) return c;
  if (e.broader && seen < 6) return conceptOf(lex, e.broader, pos, seen + 1);
  return null;
}

// Damerau-Levenshtein with the data's costs: a swapped pair or a neighbouring key is a slip, cheaper than anything else;
// a different first letter costs more. `limit` lets it stop early.
function distance(a: string, b: string, slip: number, first: number, near: (x: string, y: string) => boolean, limit: number): number {
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > limit) return Infinity;
  let before: number[] = [];
  let prev: number[] = [];
  for (let j = 0; j <= m; j++) prev.push(j);
  for (let i = 1; i <= n; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= m; j++) {
      const same = a[i - 1] === b[j - 1];
      const sub = same ? 0 : near(a[i - 1], b[j - 1]) ? slip : 1;
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + sub);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2] + slip);
      row.push(d);
      if (d < best) best = d;
    }
    if (best > limit + first) return Infinity;
    before = prev;
    prev = row;
  }
  return prev[m] + (a[0] === b[0] ? 0 : first);
}

export class DreamReader {
  private data: DreamsData;
  private forms = new Map<string, { base: string; pos: string }[]>(); // every form of every word -> what it's a form of
  private phrases = new Map<string, string[][]>(); // a phrase's first word -> its words, longest first
  private keys = new Map<string, [string, number]>(); // a letter -> where it is on the keyboard
  private fixes = new Map<string, string | null>(); // spelling already worked out (the same answer every time)
  private candidates: string[] = [];
  private set: Record<string, Set<string>>;

  constructor(data: DreamsData) {
    this.data = { ...data };
    const g = data.grammar;
    this.set = {
      leadIns: new Set(g.leadIns),
      leadInSubjects: new Set(g.leadInSubjects),
      hypotheticals: new Set(g.hypotheticals),
      copulas: new Set(g.copulas),
      serial: new Set(g.serial),
      clauseAlways: new Set(g.clauseAlways),
      clauseMaybe: new Set(g.clauseMaybe),
      carriesNegation: new Set(g.carriesNegation),
      hypotheticalClause: new Set(g.hypotheticalClause),
      personPreps: new Set(g.personPreps),
      placePreps: new Set(g.placePreps),
      selfWords: new Set(g.selfWords),
      people: new Set(g.pronouns.people),
      things: new Set(g.pronouns.things),
      either: new Set(g.pronouns.either),
      instead: new Set(g.instead),
      except: new Set(g.except),
      negQuants: new Set(g.negQuants),
      away: new Set(g.away),
      awayPreps: new Set(g.awayPreps),
      whyWords: new Set(g.whyWords),
      whoWords: new Set(g.whoWords),
      whyModals: new Set(g.whyModals),
      notObliged: new Set(g.notObliged),
      sayVerbs: new Set(g.sayVerbs),
      elseWords: new Set(g.elseWords),
      pastMarkers: new Set(g.pastMarkers),
      pastBe: new Set(g.pastBe),
      subjects: new Set(g.subjects),
    };
    data.spelling.keyboard.forEach((row, r) => [...row].forEach((k, c) => this.keys.set(k, [String(r), c])));
    this.build();
  }

  // Every word's forms: the lexicon's words and their synonyms, by the plain rules, and the irregular ones.
  private build(): void {
    const add = (form: string, base: string, pos: string) => {
      const list = this.forms.get(form) ?? [];
      if (!list.some((x) => x.base === base && x.pos === pos)) list.push({ base, pos });
      this.forms.set(form, list);
    };
    // (a synonym with no entry of its own is a word of the same kind as the one it's listed under)
    const lex = (this.data.lexicon = { ...this.data.lexicon });
    for (const word of Object.keys(lex).sort()) for (const s of lex[word].synonyms ?? []) lex[s] ??= { pos: lex[word].pos, broader: word };
    for (const word of Object.keys(lex).sort()) {
      if (word.includes(' ')) {
        const parts = word.split(' ');
        const list = this.phrases.get(parts[0]) ?? [];
        list.push(parts);
        this.phrases.set(parts[0], list);
        continue;
      }
      for (const pos of ([] as string[]).concat(lex[word].pos)) {
        add(word, word, pos);
        for (const f of this.inflections(word, pos)) add(f, word, pos);
      }
    }
    for (const list of this.phrases.values()) list.sort((a, b) => b.length - a.length || a.join(' ').localeCompare(b.join(' ')));
    for (const [form, base] of Object.entries(this.data.irregulars)) {
      if (form.startsWith('_') || !lex[base]) continue;
      for (const pos of ([] as string[]).concat(lex[base].pos)) if (pos !== 'adv') add(form, base, pos);
    }
    this.candidates = [...this.forms.keys()].sort();
  }

  private inflections(w: string, pos: string): string[] {
    const consonantY = /[^aeiou]y$/.test(w);
    const sibilant = /(s|x|z|ch|sh|o)$/.test(w);
    const plural = consonantY ? `${w.slice(0, -1)}ies` : sibilant ? `${w}es` : `${w}s`;
    if (pos === 'noun') return [plural];
    if (pos === 'adj') return [`${w}ly`, consonantY ? `${w.slice(0, -1)}ily` : `${w}ly`];
    if (pos !== 'verb') return [];
    const double = /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w);
    const stem = w.endsWith('e') && !w.endsWith('ee') ? w.slice(0, -1) : double ? w + w[w.length - 1] : w;
    const past = consonantY ? `${w.slice(0, -1)}ied` : w.endsWith('e') ? `${w}d` : `${stem}ed`;
    return [plural, past, `${stem}ing`, ...(w.endsWith('ie') ? [`${w.slice(0, -2)}ying`] : [])];
  }

  private sensesOf(word: string): Sense[] {
    const lex = this.data.lexicon;
    return (this.forms.get(word) ?? []).map(({ base, pos }) => ({
      base,
      pos,
      concept: conceptOf(lex, base, pos),
      value: lex[base]?.value ?? null,
      factor: lex[base]?.factor ?? null,
    }));
  }

  // The nearest word in the lexicon to one it doesn't have (null = none near enough): the cheapest; among those, a word
  // that means something to the world or to the grammar, then the first by the alphabet.
  private spell(word: string): string | null {
    const known = this.fixes.get(word);
    if (known !== undefined) return known;
    const s = this.data.spelling;
    let out: string | null = null;
    if (word.length >= s.minLength && /^[a-z]+$/.test(word)) {
      const limit = s.limits.find(([upTo]) => word.length <= upTo)?.[1] ?? 0;
      const near = (x: string, y: string) => {
        const a = this.keys.get(x);
        const b = this.keys.get(y);
        return !!a && !!b && a[0] === b[0] && Math.abs(a[1] - b[1]) === 1;
      };
      let best = Infinity;
      let rank = -1;
      for (const c of this.candidates) {
        if (Math.abs(c.length - word.length) > limit) continue;
        const d = distance(word, c, s.slip, s.firstLetter, near, limit);
        if (d > limit || d > best) continue;
        const senses = this.sensesOf(c);
        // (never a typo put right into a "no": "quilt" isn't "quit")
        if (senses.length && senses.every((x) => x.pos === 'neg')) continue;
        const r = senses.some((x) => x.concept) ? 2 : senses.some((x) => !['noun', 'verb', 'adj'].includes(x.pos)) ? 1 : 0;
        if (d < best || r > rank) {
          best = d;
          rank = r;
          out = c;
        }
      }
    }
    this.fixes.set(word, out);
    return out;
  }

  // ---- Clean up, names, spelling, phrases. ----

  private tokens(text: string, world: DreamWorld): Tok[] {
    const raw = text
      .slice(0, this.data.maxChars)
      .toLowerCase()
      .replace(/[‘’`]/g, "'")
      .replace(/[^a-z0-9'.!?;:,\s-]/g, ' ')
      .replace(/-/g, ' ');
    const out: string[] = [];
    for (const piece of raw.match(/[a-z0-9]+(?:'[a-z]+)?|[.!?;:,]/g) ?? []) {
      const open = this.data.contractions[piece];
      if (open && piece !== '_help') out.push(...open.split(' '));
      else out.push(piece);
    }
    const toks: Tok[] = out.map((t) => {
      if (/^[.!?;:,]$/.test(t)) return { text: t, word: t, senses: [], fixed: false, person: null, partial: false, poss: false, punct: t };
      const poss = /'s$/.test(t);
      const word = t.replace(/'[a-z]*$/, '');
      return { text: word, word, senses: [], fixed: false, person: null, partial: false, poss, punct: null };
    });
    const named = this.names(toks, world);
    for (const t of named) {
      if (t.punct || t.person) continue;
      t.senses = this.sensesOf(t.word);
      if (t.senses.length) continue;
      const fix = this.spell(t.word);
      if (fix) {
        t.word = fix;
        t.fixed = true;
        t.senses = this.sensesOf(fix);
      }
    }
    return this.joinPhrases(named);
  }

  // Finds the names among the words: whole names first (longest first, each word allowed a slip), then a word of a
  // name, if it's no ordinary word and one person has it. Its own name means the dreamer.
  private names(toks: Tok[], world: DreamWorld): Tok[] {
    const people = [...world.known, { id: world.self.id, name: world.self.name }].map((p) => ({ id: p.id, parts: p.name.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean) }));
    people.sort((a, b) => b.parts.length - a.parts.length);
    const lex = (w: string) => this.forms.has(w);
    const close = (typed: string, part: string) => {
      if (typed === part) return true;
      if (/\d/.test(part) || lex(typed) || part.length < 4) return false;
      return distance(typed, part, 0.5, 0.5, () => false, 1.5) <= (part.length >= 7 ? 1.5 : 1);
    };
    const out: Tok[] = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.punct) {
        out.push(t);
        continue;
      }
      let hit: { id: string; n: number } | null = null;
      for (const p of people) {
        if (p.parts.length > 1 && i + p.parts.length <= toks.length && p.parts.every((part, k) => !toks[i + k].punct && close(toks[i + k].word, part))) {
          hit = { id: p.id, n: p.parts.length };
          break;
        }
        if (p.parts.length === 1 && close(t.word, p.parts[0])) {
          hit = { id: p.id, n: 1 };
          break;
        }
      }
      if (hit) {
        const words = toks.slice(i, i + hit.n);
        out.push({ ...t, text: words.map((w) => w.text).join(' '), person: hit.id, poss: words[words.length - 1].poss });
        i += hit.n - 1;
        continue;
      }
      // A name without its number ("PIP", knowing PIP 2 and PIP 3): the first that fits, and less sure if
      // several do. Not "a small one", which is nobody, nor "PIP 9", who is someone else.
      const numbered = people.map((p) => p.parts).filter((parts) => parts.length > 1 && /^\d+$/.test(parts[parts.length - 1]));
      const before = toks[i - 1];
      const fitsBase = (parts: string[]) => i + parts.length - 1 <= toks.length && parts.slice(0, -1).every((part, k) => !toks[i + k].punct && close(toks[i + k].word, part));
      const bases = numbered.filter(fitsBase);
      if (bases.length && !(before && !before.punct && this.sensesOf(before.word).some((s) => s.pos === 'det'))) {
        const n = bases[0].length - 1;
        const after = toks[i + n];
        if (!after || !/^\d+$/.test(after.word)) {
          const who = people.find((p) => p.parts === bases[0]) as { id: string };
          const words = toks.slice(i, i + n);
          out.push({ ...t, text: words.map((w) => w.text).join(' '), person: who.id, partial: bases.length > 1, poss: words[words.length - 1].poss });
          i += n - 1;
          continue;
        }
      }
      if (!lex(t.word) && t.word.length >= 4) {
        const fits = people.filter((p) => p.parts.some((part) => close(t.word, part)));
        if (fits.length) {
          out.push({ ...t, person: fits[0].id, partial: fits.length > 1 });
          continue;
        }
      }
      out.push(t);
    }
    return out;
  }

  // Phrases of several words become one word, by base forms ("stayed away from", "burning lands").
  private joinPhrases(toks: Tok[]): Tok[] {
    const out: Tok[] = [];
    const fits = (t: Tok, w: string) => !t.punct && !t.person && (t.word === w || t.senses.some((s) => s.base === w));
    const lex = this.data.lexicon;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      const firsts = t.punct || t.person ? [] : [t.word, ...t.senses.map((s) => s.base)];
      let hit: string[] | null = null;
      for (const f of new Set(firsts)) {
        for (const parts of this.phrases.get(f) ?? []) {
          if (i + parts.length > toks.length) continue;
          if (parts.every((w, k) => fits(toks[i + k], w)) && (!hit || parts.length > hit.length)) hit = parts;
        }
      }
      if (hit) {
        const key = hit.join(' ');
        const words = toks.slice(i, i + hit.length);
        const senses = ([] as string[]).concat(lex[key].pos).map((pos) => ({ base: key, pos, concept: conceptOf(lex, key, pos), value: lex[key].value ?? null, factor: lex[key].factor ?? null }));
        out.push({ text: words.map((w) => w.text).join(' '), word: key, senses, fixed: words.some((w) => w.fixed), person: null, partial: false, poss: false, punct: null });
        i += hit.length - 1;
      } else out.push(t);
    }
    return out;
  }

  // ---- Clauses. ----

  private has(t: Tok | undefined, pos: string): boolean {
    return !!t && t.senses.some((s) => s.pos === pos);
  }
  private is(t: Tok | undefined, name: string): boolean {
    return !!t && t.senses.some((s) => this.set[name].has(s.base));
  }
  private base(t: Tok | undefined, word: string): boolean {
    return !!t && (t.word === word || t.senses.some((s) => s.base === word));
  }
  private concept(t: Tok | undefined, prefix: string, pos?: string): string | null {
    const s = t?.senses.find((x) => x.concept?.startsWith(prefix) && (!pos || x.pos === pos));
    return s ? (s.concept as string).slice(prefix.length) : null;
  }
  private looksVerb(t: Tok | undefined): boolean {
    return this.has(t, 'verb') && !this.has(t, 'det');
  }
  private nounish(t: Tok | undefined): boolean {
    return !!t && !t.punct && (!!t.person || !t.senses.length || t.senses.some((s) => s.pos === 'noun' || s.pos === 'adj'));
  }

  // Splits on punctuation and the words that join clauses. A comma before a preposition, or between two of a list,
  // isn't a new clause; "and" only starts one if a new verb or subject follows ("share your berries and apples").
  private clauses(toks: Tok[]): { toks: Tok[]; joiner: string | null }[] {
    const out: { toks: Tok[]; joiner: string | null }[] = [];
    let cur: Tok[] = [];
    let joiner: string | null = null;
    const push = () => {
      if (cur.length) out.push({ toks: cur, joiner });
      cur = [];
    };
    const verbAhead = (from: number) => {
      for (let k = from; k < toks.length; k++) {
        const t = toks[k];
        if (t.punct || this.is(t, 'clauseAlways') || this.is(t, 'clauseMaybe')) return false;
        if (k > from && this.looksVerb(t) && !this.has(t, 'noun')) return true;
        if (k > from && this.has(t, 'aux')) return true;
      }
      return false;
    };
    const leftHasVerb = () => cur.some((t) => this.looksVerb(t) || this.has(t, 'aux') || this.has(t, 'modal'));
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      const next = toks[i + 1];
      if (t.punct) {
        if (t.punct === ',' && next && !next.punct) {
          if (this.has(next, 'prep') && !this.has(next, 'conj')) continue;
          const last = cur[cur.length - 1];
          if ((this.concept(last, 'item:') && (this.concept(next, 'item:') || this.has(next, 'det'))) || (last?.person && next.person)) {
            cur.push({ ...t, word: 'and', text: 'and', punct: null, senses: this.sensesOf('and') });
            continue;
          }
        }
        push();
        joiner = t.punct;
        continue;
      }
      if (this.is(t, 'clauseAlways') && this.has(t, 'conj') && !(this.has(t, 'adv') && this.has(next, 'adj') && !this.has(next, 'noun'))) {
        push();
        joiner = t.word;
        continue;
      }
      // A new subject with its own verb starts a new clause, even with no comma: "stay away from TOVA 3 it is not
      // safe", "don't say she's a coward" (what's said: joined by 'that').
      const said = cur[cur.length - 1];
      if (this.set.subjects.has(t.word) && leftHasVerb() && cur.length > 1 && !(this.is(said, 'leadIns') && this.set.leadInSubjects.has(cur[0].word)) && (this.has(next, 'aux') || this.has(next, 'modal') || this.base(next, 'be') || this.has(next, 'neg'))) {
        push();
        joiner = 'that';
        cur.push(t);
        continue;
      }
      // ("tell DANNY no more refusing": what he's told is its own clause)
      if (this.has(t, 'neg') && said?.person && leftHasVerb() && next && /ing$/.test(next.text) && this.looksVerb(next)) {
        push();
        joiner = 'that';
        cur.push(t);
        continue;
      }
      if (this.is(t, 'clauseMaybe')) {
        const last = cur[cur.length - 1];
        const listOfItems = this.concept(last, 'item:') && this.concept(next, 'item:');
        // ("share with A and not with EDDA": a "not" after "and" starts its own clause)
        const newNeg = this.has(next, 'neg') && !!next && next.word !== 'no';
        const newVerb = (this.looksVerb(next) && !listOfItems) || newNeg;
        const newSubject = !!next && (this.has(next, 'pron') || !!next.person || this.has(next, 'det') || this.has(next, 'poss')) && verbAhead(i + 1);
        if (leftHasVerb() && (newVerb || newSubject)) {
          push();
          joiner = t.word;
          continue;
        }
      }
      cur.push(t);
    }
    push();
    return out;
  }

  // ---- A clause's frame. ----

  private emptyNp(kind: NpKind): Np {
    return { kind, toks: [], people: [], role: null, item: null, place: null, owner: null, feel: null, claim: null, relate: null, value: null, evalSign: null, far: false };
  }

  // A noun phrase from `i`: [det|poss|adj]* head, with lists joined by "and". Gives the phrase and where it stopped.
  private nounPhrase(toks: Tok[], i: number, ctx: ReadContext): { np: Np; next: number } | null {
    const np = this.emptyNp('other');
    let j = i;
    let hasHead = false;
    while (j < toks.length) {
      const t = toks[j];
      if (t.person) {
        np.people.push(t.person);
        np.kind = 'person';
        np.toks.push(t);
        hasHead = true;
        ctx.lastPerson = t.person;
        ctx.lastWas = 'person';
        j++;
        if (t.poss) {
          np.owner = t.person;
          np.people.pop();
          np.kind = 'other';
          hasHead = false;
          continue;
        }
      } else if (this.has(t, 'det') && !hasHead) {
        np.toks.push(t);
        j++;
        continue;
      } else if (this.has(t, 'poss') && !hasHead && (!this.has(t, 'pron') || (this.nounish(toks[j + 1]) && !toks[j + 1].person))) {
        np.toks.push(t);
        if (this.set.selfWords.has(t.word) === false && !['your', 'my', 'our', 'thy'].includes(t.word) && ctx.lastPerson) np.owner = ctx.lastPerson;
        j++;
        continue;
      } else if (this.has(t, 'pron') && !hasHead) {
        np.toks.push(t);
        hasHead = true;
        j++;
        if (this.set.selfWords.has(t.word)) np.kind = t.word === 'i' || t.word === 'we' || t.word === 'me' || t.word === 'us' || t.word === 'myself' || t.word === 'ourselves' ? 'i' : 'you';
        else if (this.set.things.has(t.word)) {
          if (ctx.lastItem) {
            np.kind = 'item';
            np.item = ctx.lastItem;
          } else np.kind = 'other';
        } else if (this.set.either.has(t.word) && ctx.lastItem && ctx.lastWas === 'item') {
          // ("TOVA doesn't deserve your apples. Give them to anyone else": the apples, named last)
          np.kind = 'item';
          np.item = ctx.lastItem;
        } else if (this.set.people.has(t.word)) {
          np.kind = 'person';
          np.role = 'pronoun';
          if (ctx.lastPerson) np.people.push(ctx.lastPerson);
        }
      } else if (t.punct || this.has(t, 'prep') || this.has(t, 'conj') && !this.is(t, 'clauseMaybe') || this.has(t, 'modal') || this.has(t, 'aux') || this.has(t, 'neg')) {
        break;
      } else if (this.is(t, 'clauseMaybe')) {
        if (!hasHead || !toks[j + 1]) break;
        np.toks.push(t);
        hasHead = false;
        j++;
        continue;
      } else if (hasHead && this.has(t, 'verb')) {
        break;
      } else if (this.has(t, 'verb') && !this.has(t, 'noun') && !this.has(t, 'adj')) {
        if (/ing$/.test(t.text) && !hasHead) {
          np.kind = 'gerund';
          np.value = t.senses.find((s) => s.value)?.value ?? null;
          np.toks.push(t);
          hasHead = true;
          j++;
          continue;
        }
        break;
      } else if (this.has(t, 'adv') && !this.has(t, 'noun') && !this.has(t, 'adj')) {
        break;
      } else {
        this.readWord(np, t, ctx);
        np.toks.push(t);
        if (this.has(t, 'noun') || !t.senses.length) hasHead = true;
        j++;
        continue;
      }
    }
    if (!np.toks.length || j === i) return null;
    return { np, next: j };
  }

  // What one noun or adjective adds to its phrase.
  private readWord(np: Np, t: Tok, ctx: ReadContext): void {
    const noun = (prefix: string) => this.concept(t, prefix, 'noun');
    const item = noun('item:');
    const place = noun('place:');
    const role = noun('role:');
    const kind = noun('kind:');
    const quant = noun('quant:');
    if (item) {
      np.item ??= item;
      if (np.kind === 'other') np.kind = 'item';
      ctx.lastItem = item;
      ctx.lastWas = 'item';
    }
    if (place && !item) {
      np.place = place;
      if (np.kind === 'other') np.kind = 'place';
    }
    if (kind === 'beasts') np.kind = 'beast';
    if (quant === 'people' && np.kind === 'other') np.kind = 'quant';
    if (quant === 'thing' && np.kind === 'other') np.kind = 'quantThing';
    if (role) {
      np.role = role;
      const owned = np.toks.some((x) => this.has(x, 'poss'));
      const who = this.resolveRole(role, owned, ctx.world);
      if (who.length) {
        np.people.push(...who);
        np.kind = 'person';
        ctx.lastPerson = who[0];
        ctx.lastWas = 'person';
      } else if (np.kind === 'other') np.kind = 'quant';
    }
    if (this.concept(t, 'place:', 'adj') === 'far') np.far = true;
    np.feel ??= this.concept(t, 'feel:');
    np.claim ??= this.concept(t, 'claim:');
    const ev = this.concept(t, 'eval:', 'adj');
    if (ev) np.evalSign = Number(ev);
    np.value ??= t.senses.find((s) => s.value && s.pos !== 'verb')?.value ?? null;
  }

  // A role word's people: "your mother" and the like only with "your"; a plain "a friend" is nobody in particular.
  private resolveRole(role: string, owned: boolean, w: DreamWorld): string[] {
    if (role === 'feeder') return w.feeder ? [w.feeder] : [];
    if (!owned) return [];
    if (role === 'partner') return w.partner ? [w.partner] : [];
    if (role === 'parent') return w.parents.slice(0, 2);
    if (role === 'child') return w.children.slice(0, 3);
    const likes = w.known.filter((k) => (k.liking ?? 0) !== 0);
    if (role === 'friend') {
      const best = likes.filter((k) => (k.liking ?? 0) > 0)[0];
      return best ? [best.id] : [];
    }
    if (role === 'enemy') {
      const worst = likes.filter((k) => (k.liking ?? 0) < 0).pop();
      return worst ? [worst.id] : [];
    }
    return [];
  }

  private frame(clause: Tok[], ctx: ReadContext, joiner: string | null, prev: Frame | null): Frame | null {
    let toks = clause;
    const earlier = ctx.lastPerson; // who was named before this clause ("anyone else")
    let hypothetical = !!joiner && this.set.hypotheticalClause.has(joiner);
    const f: Frame = { subject: null, verb: null, copula: false, objects: [], preps: [], neg: false, factor: 1, hypothetical, firstPerson: false, sayings: [], ignore: !!joiner && this.set.instead.has(joiner), except: [], gerund: [], reported: false, insteadAfter: clause.some((t) => t.word === 'instead') };
    let i = 0;
    // Each "no" before the verb counts once (the same word twice in a row, "never never", is one), and two cancel out
    // ("never stop sharing" = share, "stop not talking" = talk). After the verb a "no" agrees with the one before it
    // ("don't give Edda no coin", "don't talk to him no more"): it makes the clause a don't, never a do. A "don't"
    // carried over from the clause before ("don't fight or steal") counts only when the clause has none of its own.
    const negs = new Set<Tok>();
    let carried = false;
    let after = false;
    // "Why don't you talk to X", "why would you eat X", "who would refuse X": a question meaning the opposite of its words.
    const lead = toks.slice(0, 4);
    const why = lead.findIndex((t) => this.set.whyWords.has(t.word));
    const who = lead.findIndex((t) => this.set.whoWords.has(t.word));
    const rhetorical =
      (why >= 0 && (toks.slice(why + 1, why + 4).some((t) => this.has(t, 'neg')) || this.set.whyModals.has(toks[why + 1]?.word ?? ''))) ||
      (who >= 0 && this.has(toks[who + 1], 'modal') && this.looksVerb(toks[who + 2]));
    const setNeg = () => {
      f.neg = rhetorical !== (after || (negs.size ? negs.size % 2 === 1 : carried));
    };
    setNeg();
    const markNeg = (t: Tok) => {
      if (f.verb) {
        after = true;
        return setNeg();
      }
      const k = toks.indexOf(t);
      if (k > 0 && t.word === 'never' && toks[k - 1].word === t.word && negs.has(toks[k - 1])) return;
      negs.add(t);
      setNeg();
    };
    const skip = () => {
      for (; i < toks.length; i++) {
        const t = toks[i];
        if (t.person) return;
        if (this.has(t, 'hyp')) hypothetical = true;
        else if (this.has(t, 'neg') && !(t.word === 'no' && !/ing$/.test(toks[i + 1]?.text ?? ''))) markNeg(t);
        else if (this.has(t, 'modal')) f.factor = Math.min(f.factor, t.senses.find((s) => s.factor !== null)?.factor ?? 0.9);
        else if (this.is(t, 'hypotheticals') && !this.base(toks[i + 1], 'to')) hypothetical = true;
        else if ((t.word === 'to' && this.looksVerb(toks[i + 1])) || this.base(t, 'do') || this.has(t, 'adv') && !this.has(t, 'verb') && !this.has(t, 'noun') && !this.has(t, 'adj')) continue;
        else return;
      }
    };
    // Sayings are read whole, whatever else the clause says.
    for (const t of toks) if (this.concept(t, 'value:')) f.sayings.push(t);
    toks = toks.filter((t) => !f.sayings.includes(t));
    // "I dreamt (that) you ...", "mostly I think ...": what follows is the dream itself.
    for (let k = 0; k + 2 < toks.length && k < 6; k++) {
      if (!this.set.leadInSubjects.has(toks[k].word)) {
        if (this.has(toks[k], 'adv') || this.has(toks[k], 'hyp') || this.base(toks[k], 'but')) continue;
        break;
      }
      let v = k + 1;
      while (v < toks.length && (this.has(toks[v], 'adv') || this.has(toks[v], 'modal') || this.base(toks[v], 'do') || this.has(toks[v], 'neg'))) v++;
      if (!this.is(toks[v], 'leadIns')) break;
      let rest = v + 1;
      if (toks[rest] && ['that', 'of', 'about'].includes(toks[rest].word)) rest++;
      const after = toks[rest];
      if (after && (this.has(after, 'pron') || after.person || this.has(after, 'det') || this.has(after, 'poss') || this.has(after, 'verb') || this.has(after, 'neg') || this.has(after, 'modal') || after.senses.some((s) => s.pos === 'noun'))) {
        toks = toks.slice(rest);
        break;
      }
      break;
    }
    // "To MARN you should give...": what's put in front is read with the rest.
    const fronted: { prep: string; np: Np }[] = [];
    skip();
    while (this.has(toks[i], 'prep') && !toks[i].person) {
      const got = this.nounPhrase(toks, i + 1, ctx);
      if (!got) break;
      fronted.push({ prep: toks[i].word, np: got.np });
      i = got.next;
      skip();
    }
    f.preps.push(...fronted);
    const first = toks[i];
    // "Share your fish with A and not with EDDA": the verb of the clause before, for whoever is named.
    const elided = (named: { prep: string; np: Np }[], objects: Np[]): Frame | null => {
      // (not for going somewhere: "don't go far from home, not with LITTLE WREN" isn't keeping away from him)
      if (!prev?.verb || !f.neg || !joiner || prev.ignore || prev.copula || this.concept(prev.verb, 'go:', 'verb')) return null;
      f.verb = prev.verb;
      f.subject = prev.subject;
      // (only what was given: "give MARN a coin, not EDDA" is no coin for EDDA, nothing about MARN)
      const things = prev.objects.filter((o) => o.item).map((o) => ({ ...this.emptyNp('item'), item: o.item, toks: o.toks.filter((t) => !t.person) }));
      f.objects = [...things, ...objects];
      f.preps = named;
      f.hypothetical = hypothetical || prev.hypothetical;
      return f;
    };
    if (!first) {
      f.hypothetical = hypothetical;
      if (fronted.length) return elided(fronted, []) ?? (f.sayings.length ? f : null);
      return f.sayings.length ? f : null;
    }
    // Who: an order starts with its verb. A word both noun and verb is a noun if a verb comes straight after it.
    const ing = /ing$/.test(first.text.split(' ')[0]);
    const imperative = (this.looksVerb(first) || this.base(first, 'be')) && !first.person && (() => {
      const next = toks[i + 1];
      if (ing) {
        // ("giving apples to Edda made you sad", "keeping your distance from him is wrong": the act is what's talked about)
        for (let k = i + 1; k < toks.length; k++) if (this.base(toks[k], 'be') || this.has(toks[k], 'modal') || (this.base(toks[k], 'make') && toks[k].text !== 'make')) return false;
      }
      if (!this.has(first, 'noun') && !this.has(first, 'adj')) return true;
      return !(next && (this.has(next, 'modal') || this.base(next, 'be') || (this.looksVerb(next) && !this.has(next, 'noun'))));
    })();
    if (!imperative) {
      if (ing && this.has(first, 'verb')) {
        // "Sharing with friends is good": the act itself is what's talked about.
        const np = this.emptyNp('gerund');
        np.toks.push(first);
        np.value = first.senses.find((s) => s.value)?.value ?? null;
        f.subject = np;
        const from = i;
        i++;
        while (i < toks.length && !this.base(toks[i], 'be') && !this.has(toks[i], 'modal') && !this.has(toks[i], 'verb')) i++;
        f.gerund = toks.slice(from, i);
      } else {
        const got = this.nounPhrase(toks, i, ctx);
        if (!got) {
          f.hypothetical = hypothetical;
          return f.sayings.length ? f : null;
        }
        f.subject = got.np;
        i = got.next;
        // "... but not EDDA": the clause before's verb, done to them.
        if (i >= toks.length && got.np.kind === 'person') {
          const like = prev?.preps.find((p) => p.np.kind === 'person');
          const done = elided(like ? [{ prep: like.prep, np: got.np }] : [], like ? [] : [got.np]);
          if (done) return done;
        }
      }
      if (f.subject.kind === 'you') f.subject = null;
      else if (f.subject.kind === 'i') {
        f.firstPerson = true;
        f.subject = null;
      }
    } else if (prev && prev.subject && joiner && this.set.clauseMaybe.has(joiner)) {
      // "MARN steals and lies": the same one.
      f.subject = prev.subject;
    }
    if (prev && joiner && this.set.carriesNegation.has(joiner) && prev.neg && imperative) {
      carried = true;
      setNeg();
    }
    // "Don't say she's a coward": what's said is reported, and the "don't" goes with it.
    if (prev?.verb && joiner === 'that' && prev.neg && this.is(prev.verb, 'sayVerbs')) {
      f.reported = true;
      carried = true;
      setNeg();
    }
    if (prev && joiner && this.set.clauseMaybe.has(joiner) && prev.hypothetical && imperative) hypothetical = true;
    skip();
    let verb = toks[i];
    if (!verb || !this.has(verb, 'verb') && !this.has(verb, 'aux') && !this.base(verb, 'be')) {
      f.hypothetical = hypothetical;
      f.verb = null;
      return f;
    }
    // "You don't have to like X": no order either way.
    if (negs.size && ((this.is(verb, 'notObliged') && toks[i + 1]?.word === 'to') || toks.slice(0, i).some((t) => this.set.notObliged.has(t.word)))) f.ignore = true;
    // A story about the past, not a wish: "you were cruel to Edda", "I wasn't going to give her my apple", "last week".
    const pastAux = toks.slice(0, i + 1).some((t) => this.set.pastBe.has(t.text) || t.text === 'did');
    i++;
    // be + something done to it, or be doing it.
    if (this.base(verb, 'be') || this.base(verb, 'have')) {
      skip();
      const next = toks[i];
      if (next && !next.person && this.has(next, 'verb') && !this.has(next, 'adj') && (next.text !== next.senses.find((s) => s.pos === 'verb')?.base)) {
        const by = toks.slice(i + 1).findIndex((t) => this.base(t, 'by'));
        const passive = !/ing$/.test(next.text) && this.base(verb, 'be');
        verb = next;
        i++;
        if (passive && f.subject) {
          // "Berries should be given to MARN by you": what it's done to is the subject; the doer is you, unless named.
          f.objects.push(f.subject);
          f.subject = null;
          if (by >= 0) {
            const doer = this.nounPhrase(toks, i + by + 1 - 0, ctx);
            if (doer && (doer.np.kind === 'person' || doer.np.kind === 'other')) f.subject = doer.np;
            toks = [...toks.slice(0, i + by), ...toks.slice(doer ? doer.next : i + by + 1)];
          }
        }
      }
    }
    // Hands over to the next verb: "go fishing", "try to share". What's said after that is the main verb's.
    for (let guard = 0; guard < 4; guard++) {
      if (!this.is(verb, 'serial') || this.concept(verb, 'do:')) break;
      const save = i;
      skip();
      const next = toks[i];
      if (next && !next.person && this.looksVerb(next) && !this.concept(next, 'place:', 'noun') && !this.concept(next, 'item:', 'noun') || next && this.concept(next, 'do:', 'verb') && next.text.endsWith('ing')) {
        verb = next;
        i++;
      } else {
        i = save;
        break;
      }
    }
    f.verb = verb;
    // ("you feel so alone": a word like "so" or "very" before what it's said to be doesn't change that)
    let said = i;
    while (this.has(toks[said], 'adv') && !this.has(toks[said], 'adj') && !this.has(toks[said], 'noun') && this.has(toks[said + 1], 'adj')) said++;
    f.copula = this.is(verb, 'copulas') && (this.base(verb, 'be') || this.has(toks[said], 'adj') || this.has(toks[i], 'det') && this.base(verb, 'become')) && !this.has(toks[i], 'prep');
    // What follows: phrases and prepositions.
    while (i < toks.length) {
      const t = toks[i];
      if (this.has(t, 'prep') && !t.person) {
        // ("fight him with no weapons": what it's done without says nothing either way)
        const without = toks[i + 1]?.word === 'no';
        const got = this.nounPhrase(toks, i + (without ? 2 : 1), ctx);
        if (got) {
          if (!without) f.preps.push({ prep: t.word, np: got.np });
          i = got.next;
        } else i++;
        continue;
      }
      if (this.has(t, 'neg')) {
        markNeg(t);
        i++;
        continue;
      }
      const got = this.nounPhrase(toks, i, ctx);
      if (got) {
        f.objects.push(got.np);
        i = got.next;
      } else i++;
    }
    // "Deny EDDA nothing", "hate nobody", "keep away from nobody": done to nobody, the clause is turned round ("don't
    // give MARN nothing, she needs a potion" = give her something).
    const none = (np: Np) => np.toks.some((t) => this.set.negQuants.has(t.word));
    if (f.objects.some(none) || f.preps.some((p) => none(p.np))) f.neg = !f.neg;
    // "Feed everyone except EDDA", "give them to anyone else": a don't for them.
    f.except = f.preps.filter((p) => this.set.except.has(p.prep)).flatMap((p) => p.np.people);
    f.preps = f.preps.filter((p) => !this.set.except.has(p.prep));
    for (const np of [...f.objects, ...f.preps.map((p) => p.np)]) if (np.kind === 'quant' && earlier && np.toks.some((t) => this.set.elseWords.has(t.word))) f.except.push(earlier);
    // "Share them with LITTLE WREN" (just after berries were named): "them" is the berries, not a person.
    if (ctx.lastItem && f.preps.some((p) => this.set.personPreps.has(p.prep) && p.np.kind === 'person')) {
      for (const o of f.objects) {
        if (o.role === 'pronoun' && o.toks.length === 1 && this.set.either.has(o.toks[0].word)) {
          o.kind = 'item';
          o.item = ctx.lastItem;
          o.people = [];
          o.role = null;
        }
      }
    }
    if (toks.some((t) => this.set.pastMarkers.has(t.word))) f.ignore = true;
    // (a feeling in the past is still the dream's: "you were so scared of the dinosaurs")
    if (pastAux && f.copula && !f.subject && !f.firstPerson && !f.objects.some((o) => o.feel)) f.ignore = true;
    f.hypothetical = hypothetical;
    return f;
  }

  // ---- Propositions. ----

  private readFrame(f: Frame, ctx: ReadContext, out: Proposition[]): void {
    // "Go to the lake rather than the anvil": what it's to do instead of is read as nothing (never as a do).
    if (f.ignore) return;
    let sure = this.data.confidence.base * f.factor;
    if (f.hypothetical) sure *= this.data.confidence.hypothetical;
    if (f.firstPerson) sure *= this.data.confidence.firstPerson;
    const add = (p: Omit<Proposition, 'confidence' | 'words'>, toks: (Tok | null | undefined)[], times = 1) => {
      const used = toks.filter((t): t is Tok => !!t);
      used.forEach((t) => ctx.placed.add(t));
      let c = sure * times;
      for (const t of used) {
        if (t.fixed) c *= this.data.confidence.fixFactor;
        if (t.partial) c *= this.data.confidence.partialName;
      }
      out.push({ ...p, confidence: Math.round(Math.max(0, Math.min(1, c)) * 100) / 100, words: [...new Set(used.map((t) => t.text))] });
    };
    for (const t of f.sayings) {
      const [value, sign] = (this.concept(t, 'value:') as string).split(':');
      add({ kind: 'value', value, sign: (f.neg ? -1 : 1) * Number(sign) }, [t]);
    }
    if (!f.verb) return;
    const verb = f.verb;
    const nps = [...f.objects, ...f.preps.map((p) => p.np)];
    const tokOf = (np: Np) => np.toks.filter((t) => !this.has(t, 'det') && !this.has(t, 'poss') && !this.has(t, 'conj'));
    const peopleIn = (np: Np) => np.people.filter((id) => id !== ctx.world.self.id);

    if (f.copula) return this.readCopula(f, ctx, add, out);

    const subject = f.subject;
    // Someone else doing something says something about them.
    if (subject) {
      if (subject.kind === 'gerund' || subject.value) {
        const ev = this.concept(verb, 'eval:');
        if (ev) this.pull(subject, (f.neg ? -1 : 1) * Number(ev), f, add, [verb]);
        // "Giving apples to Edda made you sad": don't give Edda apples.
        if (subject.kind === 'gerund' && this.base(verb, 'make') && f.objects.some((o) => o.kind === 'you' || o.kind === 'i')) {
          const felt = f.objects.map((o) => o.feel).find(Boolean);
          const verdict = felt ? this.data.feelings?.[felt] ?? 0 : f.objects.map((o) => o.evalSign).find((x) => x !== null) ?? 0;
          if (verdict) this.readGerund(f, verdict * (f.neg ? -1 : 1), ctx, out);
        }
      }
      if (subject.kind !== 'person' || !subject.people.length) return;
      const who = peopleIn(subject);
      // ("EDDA gave me a bad feeling", "she gives me the creeps" isn't generous)
      const unkind = f.objects.some((o) => (o.evalSign ?? 0) < 0 || (o.feel && (this.data.feelings?.[o.feel] ?? 0) < 0));
      const claim = this.concept(verb, 'claim:', 'verb') ?? f.objects.map((o) => o.claim).find(Boolean) ?? (unkind ? null : this.subjectClaim(verb, nps));
      if (claim && !f.neg) for (const id of who) add({ kind: 'belief', target: id, claim }, [verb, ...tokOf(subject)]);
      const feelsAboutYou = f.objects.some((o) => o.kind === 'you');
      const sign = this.likeSign(verb);
      if (sign && feelsAboutYou) for (const id of who) add({ kind: 'relate', target: id, sign: f.neg ? -sign : sign }, [verb, ...tokOf(subject)]);
      return;
    }

    // Said to the dreamer: an act, a place to go, a feeling.
    const feeling = this.concept(verb, 'feel:', 'verb');
    const sign = this.likeSign(verb);
    if (feeling || sign) {
      const targets = nps.flatMap(peopleIn);
      const beast = nps.find((o) => o.kind === 'beast');
      const worth = nps.find((o) => o.value && o.kind !== 'person');
      if (worth && sign) this.pull(worth, (f.neg ? -1 : 1) * sign, f, add, [verb]);
      if (f.neg && feeling) {
        if (sign) for (const id of targets) add({ kind: 'relate', target: id, sign: -sign }, [verb, ...nps.flatMap(tokOf)], this.data.confidence.flipped);
        return;
      }
      if (feeling) {
        if (targets.length) for (const id of targets) add({ kind: 'feel', feeling, target: id }, [verb, ...nps.flatMap(tokOf)]);
        else if (beast) add({ kind: 'feel', feeling, target: 'beasts' }, [verb, ...tokOf(beast)]);
        else if (!worth) add({ kind: 'feel', feeling }, [verb]);
      }
      if (sign) for (const id of targets) add({ kind: 'relate', target: id, sign: f.neg ? -sign : sign }, [verb, ...nps.flatMap(tokOf)]);
      return;
    }

    const goClass = this.concept(verb, 'go:', 'verb');
    const act = this.actOf(verb, nps, f);
    const placeNps = f.objects.filter((o) => o.place || o.owner).concat(f.preps.filter((p) => this.set.placePreps.has(p.prep) && (p.np.place || p.np.far)).map((p) => p.np));
    const placed = placeNps.flatMap((np) => this.places(np, nps, ctx));
    if (goClass) {
      // "Go far away from X", "run from him": keep away from them, never go to them.
      const away = f.preps.filter((p) => this.set.awayPreps.has(p.prep)).flatMap((p) => peopleIn(p.np).map((id) => ({ id, np: p.np })));
      if (!f.neg) for (const { id, np } of away) add({ kind: 'do', act: 'keep_away', target: id }, [verb, ...tokOf(np)]);
      const people = [...f.objects, ...f.preps.filter((p) => this.set.personPreps.has(p.prep) && !this.set.awayPreps.has(p.prep)).map((p) => p.np)].flatMap((np) => peopleIn(np).map((id) => ({ id, np })));
      if (f.neg) {
        for (const { id, np } of people) add({ kind: 'do', act: 'keep_away', target: id }, [verb, ...tokOf(np)], this.data.confidence.flipped);
        return;
      }
      const homeAt = placeNps.find((np) => np.place === 'home');
      if (placed.length) for (const p of placed) add({ kind: 'go', place: p.place }, [verb, ...tokOf(p.np)]);
      if (people.length && !placeNps.some((np) => np.owner)) {
        for (const { id, np } of people) add({ kind: 'go', place: homeAt ? `home_of:${id}` : `near:${id}` }, [verb, ...tokOf(np), ...(homeAt ? tokOf(homeAt) : [])]);
      }
    }
    if (act) {
      const item = act.item;
      const targets = act.targets;
      if (f.neg) {
        const flip = this.data.negate[act.act];
        if (flip && typeof flip === 'object') {
          if (flip.value) add({ kind: 'value', value: flip.value, sign: flip.sign }, [verb, ...act.toks], this.data.confidence.flipped);
          else if (flip.act && (!flip.needsTarget || targets.length)) {
            if (targets.length) for (const id of targets) add({ kind: 'do', act: flip.act, target: id, ...(item ? { item } : {}) }, [verb, ...act.toks], this.data.confidence.flipped);
            else add({ kind: 'do', act: flip.act, ...(item ? { item } : {}) }, [verb, ...act.toks], this.data.confidence.flipped);
          }
        }
        return;
      }
      if (targets.length) for (const id of targets) add({ kind: 'do', act: act.act, target: id, ...(item ? { item } : {}) }, [verb, ...act.toks], act.times);
      else add({ kind: 'do', act: act.act, ...(item ? { item } : {}) }, [verb, ...act.toks], act.times);
      // "Feed everyone except EDDA": a don't for EDDA.
      const flip = this.data.negate[act.act];
      if (flip && typeof flip === 'object' && flip.act) for (const id of f.except) if (id !== this.selfId) add({ kind: 'do', act: flip.act, target: id, ...(item ? { item } : {}) }, [verb], this.data.confidence.flipped);
      if (act.act === 'keep_away') {
        // "Keep away from the stash", "avoid going near BRAMBLE's house": never go there (from their home: away from them).
        for (const np of placeNps) if (np.owner && np.owner !== this.selfId) add({ kind: 'do', act: 'keep_away', target: np.owner }, [verb, ...tokOf(np)]);
      } else if (!goClass) for (const p of placed) add({ kind: 'go', place: p.place }, [...tokOf(p.np)]);
      return;
    }
    // Nothing to do, but said of people in general, or of nobody: "never hurt anyone" is about the value the verb carries.
    const carries = verb.senses.find((s) => s.pos === 'verb' && s.value)?.value;
    if (carries && !goClass && nps.every((o) => o.kind === 'quant')) {
      const [value, way] = carries.split(':');
      add({ kind: 'value', value, sign: (f.neg ? -1 : 1) * (way === '-' ? -1 : 1) }, [verb, ...nps.flatMap(tokOf)], f.neg ? this.data.confidence.flipped : 1);
    }
  }

  private readCopula(f: Frame, ctx: ReadContext, add: (p: Omit<Proposition, 'confidence' | 'words'>, toks: (Tok | null | undefined)[], times?: number) => void, out: Proposition[]): void {
    const tokOf = (np: Np) => np.toks.filter((t) => !this.has(t, 'det') && !this.has(t, 'poss') && !this.has(t, 'conj'));
    const said = f.objects[0] ?? null;
    const of = f.preps.filter((p) => this.set.personPreps.has(p.prep)).map((p) => p.np);
    if (!said) return;
    const subject = f.subject;
    if (subject && subject.kind !== 'person') {
      // "Killing is wrong", "sharing is good".
      if ((subject.value || subject.kind === 'gerund') && said.evalSign !== null) this.pull(subject, (f.neg ? -1 : 1) * said.evalSign, f, add, tokOf(said));
      // "Keeping your distance from him is wrong": don't keep your distance from him.
      if (subject.kind === 'gerund' && said.evalSign !== null) this.readGerund(f, (f.neg ? -1 : 1) * said.evalSign, ctx, out);
      return;
    }
    if (subject) {
      const who = subject.people.filter((id) => id !== ctx.world.self.id);
      const words = [...tokOf(subject), ...tokOf(said)];
      if (f.neg) return;
      // ("MARN is afraid of you" is her feeling about you, not yours about her)
      const ofYou = of.some((np) => np.kind === 'you' || np.kind === 'i');
      for (const id of who) {
        if (said.feel && !ofYou) add({ kind: 'feel', feeling: said.feel, target: id }, words);
        if (said.claim) add({ kind: 'belief', target: id, claim: said.claim }, words);
        if (said.role === 'friend') add({ kind: 'relate', target: id, sign: 1 }, words);
        if (said.role === 'enemy') add({ kind: 'relate', target: id, sign: -1 }, words);
      }
      return;
    }
    // Of the dreamer: "be brave", "you are afraid of the dinosaurs".
    const words = tokOf(said);
    if (said.value) {
      const [value, way] = said.value.split(':');
      add({ kind: 'value', value, sign: (f.neg ? -1 : 1) * (way === '-' ? -1 : 1) }, words, f.neg ? this.data.confidence.flipped : 1);
    }
    if (said.feel && !f.neg) {
      const people = of.flatMap((np) => np.people).filter((id) => id !== ctx.world.self.id);
      const beast = of.find((np) => np.kind === 'beast');
      if (people.length) for (const id of people) add({ kind: 'feel', feeling: said.feel, target: id }, [...words, ...of.flatMap(tokOf)]);
      else if (beast) add({ kind: 'feel', feeling: said.feel, target: 'beasts' }, [...words, ...tokOf(beast)]);
      else add({ kind: 'feel', feeling: said.feel }, words);
    }
  }

  // A clause that warns of what will happen: someone will hurt you, it would be sad, X will be angry.
  private warning(f: Frame): boolean {
    if (!f.verb || f.ignore) return false;
    if (f.copula) {
      const said = f.objects[0];
      return !!said && (((said.feel && (this.data.feelings?.[said.feel] ?? 0) < 0) || (said.evalSign ?? 0) < 0));
    }
    return this.concept(f.verb, 'verb:', 'verb') === 'hurt' && f.objects.some((o) => o.kind === 'you') && !!f.subject;
  }

  // The act a gerund talks about ("giving apples to Edda made you sad", "keeping away from him is wrong"), read as an
  // order: a do if the verdict is good, a don't if it's bad. Only when the gerund says more than the verb alone ("sharing
  // is good" is a value, read by `pull`).
  private readGerund(f: Frame, verdict: number, ctx: ReadContext, out: Proposition[]): void {
    if (f.gerund.length < 2 || !verdict) return;
    const sub = this.frame(f.gerund, ctx, null, null);
    if (!sub || !sub.verb || sub.subject) return;
    sub.neg = verdict < 0 ? !sub.neg : sub.neg;
    sub.hypothetical = sub.hypothetical || f.hypothetical;
    sub.factor = Math.min(sub.factor, f.factor);
    const before = out.length;
    this.readFrame(sub, ctx, out);
    // (a value the gerund carries is read by `pull` already)
    for (let k = out.length - 1; k >= before; k--) if (out[k].kind === 'value') out.splice(k, 1);
  }

  // "X is good" for an X with a value: its value is pulled, the way the word and the verdict say.
  private pull(np: Np, verdict: number, f: Frame, add: (p: Omit<Proposition, 'confidence' | 'words'>, toks: (Tok | null | undefined)[], times?: number) => void, more: Tok[]): void {
    if (!np.value) return;
    const [value, way] = np.value.split(':');
    add({ kind: 'value', value, sign: verdict * (way === '-' ? -1 : 1) }, [...np.toks.filter((t) => !this.has(t, 'det') && !this.has(t, 'poss')), ...more], f.neg ? this.data.confidence.flipped : 1);
  }

  private likeSign(verb: Tok): number {
    const r = this.concept(verb, 'relate:', 'verb');
    if (r) return Number(r);
    const feel = this.concept(verb, 'feel:', 'verb');
    return feel === 'love' ? 1 : feel === 'hate' ? -1 : 0;
  }

  // Where a phrase says: the place, or someone's home.
  private places(np: Np, all: Np[], ctx: ReadContext): { place: string; np: Np }[] {
    if (np.place === 'home' && np.owner && np.owner !== ctx.world.self.id) return [{ place: `home_of:${np.owner}`, np }];
    if (np.place === 'home' && all.some((o) => o !== np && o.people.length)) return [];
    if (np.place) return [{ place: np.place, np }];
    if (np.far) return [{ place: 'far', np }];
    return [];
  }

  private subjectClaim(verb: Tok, nps: Np[]): string | null {
    const cls = this.concept(verb, 'verb:', 'verb');
    if (!cls) return null;
    for (const r of this.data.subjectClaims.list) {
      if (r.verb !== cls) continue;
      if (r.person === true && !nps.some((o) => o.kind === 'person' && o.people.length)) continue;
      if (r.person === 'quant' && !nps.some((o) => o.kind === 'quant')) continue;
      return r.claim ?? null;
    }
    return null;
  }

  // The act a verb means, with these objects: said directly by its concept, or by the first rule that fits.
  private actOf(verb: Tok, nps: Np[], f: Frame): { act: string; item: string | null; targets: string[]; toks: Tok[]; times: number } | null {
    const self = (id: string) => id !== this.selfId;
    const items = nps.filter((o) => o.item);
    // Only what's eaten is eaten: "eat berries with your son", "eat dinner with her" is a meal together, not them.
    const eating = this.concept(verb, 'verb:', 'verb') === 'consume';
    const people = (eating ? f.objects : nps).filter((o) => o.kind === 'person');
    const targets = [...new Set(people.flatMap((o) => o.people))].filter(self);
    const item = items[0]?.item ?? null;
    const tokOf = (list: Np[]) => list.flatMap((np) => np.toks.filter((t) => !this.has(t, 'det') && !this.has(t, 'poss') && !this.has(t, 'conj')));
    const direct = this.concept(verb, 'do:', 'verb');
    if (direct) return { act: direct, item, targets, toks: tokOf([...items, ...people, ...nps.filter((o) => o.kind === 'beast' || o.kind === 'quant')]), times: 1 };
    const cls = this.concept(verb, 'verb:', 'verb') ?? this.concept(verb, 'go:', 'verb');
    if (!cls) return null;
    const objectIsSelf = f.objects.some((o) => o.kind === 'you') && !f.objects.some((o) => o.kind !== 'you');
    // ("keep your mum happy" isn't keeping anything from her)
    if (cls === 'hide' && f.objects.some((o) => o.feel || o.evalSign !== null)) return null;
    const others = f.objects.filter((o) => o.kind === 'other' || o.kind === 'place');
    for (const r of this.data.rules.list) {
      if (r.verb !== cls) continue;
      if (r.self !== undefined && r.self !== objectIsSelf) continue;
      if (r.bare && others.length) continue;
      if (r.prep && !f.preps.some((p) => p.prep === r.prep && p.np.kind === 'person')) continue;
      if (r.item !== undefined) {
        const cl = item ? this.data.items[item] : null;
        if (r.item === 'none' && item) continue;
        if (r.item === 'any' && !item) continue;
        if (!['none', 'any'].includes(r.item) && r.item !== item && r.item !== cl) continue;
      }
      if (r.person === true && !targets.length) continue;
      if (r.person === false && (targets.length || nps.some((o) => o.kind === 'quant'))) continue;
      if (r.person === 'quant' && !(eating ? f.objects : nps).some((o) => o.kind === 'quant')) continue;
      if (r.person === 'beast' && !nps.some((o) => o.kind === 'beast')) continue;
      if (r.person === 'friend' && !nps.some((o) => o.role === 'friend')) continue;
      if (r.person === 'child' && !nps.some((o) => o.role === 'child')) continue;
      const quants = nps.filter((o) => o.kind === 'quant' || o.kind === 'beast' || o.role);
      return { act: r.act as string, item, targets, toks: tokOf([...items, ...people, ...quants]), times: r.confidence ?? 1 };
    }
    return null;
  }

  private selfId = '';

  // The reading.
  read(text: string, world: DreamWorld): DreamReading {
    this.selfId = world.self.id;
    const toks = this.tokens(String(text ?? ''), world);
    const ctx: ReadContext = { world, lastPerson: null, lastItem: null, placed: new Set() };
    const out: Proposition[] = [];
    let prev: Frame | null = null;
    const frames: { f: Frame; joiner: string | null }[] = [];
    for (const clause of this.clauses(toks)) {
      const f = this.frame(clause.toks, ctx, clause.joiner, prev);
      if (!f) continue;
      frames.push({ f, joiner: clause.joiner });
      prev = f;
    }
    frames.forEach(({ f, joiner }, k) => {
      const before = frames[k - 1]?.f;
      // A warning: "EDDA will hurt you if you go near the burning lands", "LITTLE WREN will be sad if you keep ignoring
      // him", "if you go near X, EDDA will hurt you": what the "if" says is a don't (and a "don't" in it a do).
      if (joiner && this.set.hypotheticalClause.has(joiner)) {
        const next = frames[k + 1];
        if ((before && this.warning(before)) || (next && !(next.joiner && this.set.hypotheticalClause.has(next.joiner)) && this.warning(next.f))) f.neg = !f.neg;
      }
      if (before && f.insteadAfter && joiner === 'but' && !before.neg) before.ignore = true;
      // "You could eat MARN but you wouldn't want to": the clause before is a don't.
      if (before && joiner === 'but' && f.neg && !f.objects.length && !f.preps.length && !f.subject && (!f.verb || this.is(f.verb, 'leadIns')) && !before.neg) {
        before.neg = true;
        f.ignore = true;
      }
    });
    for (const { f } of frames) this.readFrame(f, ctx, out);
    // "Find EDDA and avoid him": the finding is only to know where he is, so keep away from EDDA, don't go to him.
    const said = (p: Proposition, concept: string) => p.words.some((w) => this.sensesOf(w).some((x) => x.concept === concept) || this.data.lexicon[w]?.concept === concept);
    const finding = (p: Proposition) => p.kind === 'do' && p.act === 'seek_friend' && said(p, 'verb:seek');
    for (let k = out.length - 1; k >= 0; k--) {
      const p = out[k];
      if (p.kind !== 'do' || p.act !== 'keep_away' || !p.target || !said(p, 'do:keep_away')) continue;
      for (let j = k - 1; j >= 0; j--) {
        if (finding(out[j]) && out[j].target === p.target) {
          out.splice(j, 1);
          k--;
        }
      }
    }
    // The same idea twice: once, with its surest reading and all its words.
    const seen = new Map<string, Proposition>();
    for (const p of out) {
      const key = [p.kind, p.act, p.item, p.place, p.target, p.feeling, p.value, p.sign, p.claim].join('|');
      const had = seen.get(key);
      if (!had) seen.set(key, { ...p });
      else {
        had.confidence = Math.max(had.confidence, p.confidence);
        had.words = [...new Set([...had.words, ...p.words])];
      }
    }
    const propositions = [...seen.values()];
    // What it can't place is the dream's imagery.
    const imagery: string[] = [];
    let content = 0;
    let placed = 0;
    for (const t of toks) {
      if (t.punct) continue;
      const plain = !t.senses.length || t.senses.some((s) => s.pos === 'noun' || s.pos === 'verb' || s.pos === 'adj');
      const grammar = t.senses.some((s) => ['det', 'poss', 'pron', 'prep', 'conj', 'neg', 'modal', 'aux', 'hyp'].includes(s.pos));
      if (!plain || grammar || this.is(t, 'leadIns') || this.is(t, 'serial') || this.is(t, 'copulas') || this.concept(t, 'quant:')) continue;
      content++;
      if (ctx.placed.has(t)) placed++;
      else if (!t.person && /[a-z]/.test(t.word) && !imagery.includes(t.word) && imagery.length < this.data.imageryMost) imagery.push(t.word);
    }
    const c = this.data.confidence;
    const mean = propositions.reduce((a, p) => a + p.confidence, 0) / (propositions.length || 1);
    const confidence = propositions.length ? Math.round(mean * (1 - c.coverage + c.coverage * (content ? placed / content : 1)) * 100) / 100 : c.nothing;
    return { propositions, imagery, confidence };
  }
}

interface ReadContext {
  world: DreamWorld;
  lastPerson: string | null;
  lastItem: string | null;
  lastWas?: 'person' | 'item'; // which was named last ("them" after "your apples" is the apples)
  placed: Set<Tok>;
}
