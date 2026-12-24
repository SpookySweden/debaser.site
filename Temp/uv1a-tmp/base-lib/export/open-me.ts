import { boardCommentHref, boardThreadHref } from '../forum/anchors';
import { FALLBACK_THEME, THEME_TOKEN_NAMES } from '../ui/themes';
import { BROWSER_ONLY, EXPORT_PARTS, LEFT_OUT, MAX_ROWS_PER_PART, type ExportGathered, type ExportPart, type ExportRow } from './contents';
import type { ExportFile, ExportLeftOut } from './export-files';

/**
 * DOWNLOAD MY THINGS, the page in the zip (SPEC-download-my-things.md, push 3): OPEN-ME.html, one page in the site's plain
 * look that lists what the file holds. Pure: no DOM, no Node, so it can never fail on the machine it runs on, and the same
 * input always gives the same bytes (dates are UTC text, never the machine's own time).
 *
 * It never throws, whatever a row holds (a date that does not parse is written as it came; a missing field, a number, an
 * object or null each show as plain text), and it writes nothing a row or the browser sent into a style, a CSS rule, an
 * `href` or a `src`. The only addresses in it are the two board links (`https://debaser.site` + the board's own address
 * for a post or a reply), the zipped files' names (each is its path inside the zip, folder first) and `#` links within the
 * page. No script, no outside font, no picture from outside: a picture is shown only from the zip's own folders.
 *
 * `browser` is whatever the pressing browser sent, read as an object keyed by BROWSER_ONLY's keys:
 *   { 'reading-pace': <rows>, 'downloads': <rows> }, where <rows> is an array (one row each: an object's fields, or the
 *   value as text) or an object (one row per key: the key, then its value), anything else one row of text.
 */

const SITE = 'https://debaser.site';

/** Plain text of any value, never throwing: null is nothing, an object is its JSON (cut when long). */
function plain(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  try {
    const json = JSON.stringify(value);
    if (typeof json !== 'string') return '';
    return json.length > 1500 ? `${json.slice(0, 1500)}...` : json;
  } catch {
    return '';
  }
}

/** Every value goes through here, in text and in attributes. */
function esc(value: unknown): string {
  return plain(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** A date as UTC text, or the value as it came when it is not a date. */
function when(value: unknown): string {
  const text = plain(value);
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(text)) return text;
  try {
    const time = Date.parse(text);
    if (!Number.isFinite(time)) return text;
    return `${new Date(time).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  } catch {
    return text;
  }
}

const isDateKey = (key: string) => key === 'at' || key.endsWith('_at');

function asRow(value: unknown): ExportRow {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as ExportRow) : {};
}

function rowsOf(gathered: ExportGathered, key: string): ExportRow[] {
  const parts = asRow(asRow(gathered).parts);
  const rows = Object.prototype.hasOwnProperty.call(parts, key) ? parts[key] : [];
  return Array.isArray(rows) ? rows.map(asRow) : [];
}

const list = (value: unknown): string => (Array.isArray(value) ? value.map(plain).join(', ') : plain(value));
const slug = (key: string): string => key.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const STYLE = [
  '*{box-sizing:border-box}',
  'body{margin:0;padding:1.5rem 1rem;background:var(--color-paper);color:var(--color-ink);font-size:15px;line-height:1.5}',
  'main{max-width:52rem;margin:0 auto}',
  'h1{margin:0 0 .5rem;font-size:22px;font-weight:400;color:var(--color-accent-ink)}',
  'h2{margin:2rem 0 .75rem;padding-bottom:.25rem;font-size:17px;font-weight:700;color:var(--color-accent-ink);border-bottom:2px dotted var(--color-ink)}',
  'h3{margin:0;font-size:15px;font-weight:700;color:var(--color-ink)}',
  'a{color:var(--color-accent-ink)}',
  'p,ul,ol{margin:.25rem 0}',
  'ul{padding:0;list-style:none}',
  'li{padding:.375rem 0;border-bottom:1px dotted var(--color-ink)}',
  '.quiet{color:var(--color-ink-quiet)}',
  '.k{color:var(--color-ink-quiet)}',
  '.body{margin:.25rem 0;white-space:pre-wrap;overflow-wrap:anywhere}',
  '.empty{font-weight:700}',
  'img{display:block;max-width:100%;max-height:24rem;height:auto;margin:.25rem 0;border:2px solid var(--color-ink)}',
  'nav ul{display:flex;flex-wrap:wrap;gap:.25rem 1rem}nav li{border:0;padding:0}',
].join('\n');

/** A file the zip holds is shown from the zip's own folder, by its path inside the zip (folder already in front). */
function zipPath(name: string): string {
  return name.split('/').map(encodeURIComponent).join('/');
}

type Context = {
  gathered: ExportGathered;
  files: Map<string, ExportFile>;
  leftOut: Map<string, ExportLeftOut>;
  threads: Map<string, string>;
  names: Map<string, string>;
  conversations: Map<string, ExportRow>;
};

const fileKey = (part: string, id: string) => `${part}\u0000${id}`;

/** The picture or file a row has in the zip (shown from there), or why it is not, or nothing when the row had none. */
function fileBlock(ctx: Context, part: string, id: string, label: string, picture: boolean): string {
  const file = ctx.files.get(fileKey(part, id));
  if (file !== undefined) {
    const href = zipPath(plain(file.name));
    const shown = picture ? `<img src="${esc(href)}" alt="${esc(label)}">` : '';
    return `${shown}<p><a href="${esc(href)}">${esc(file.name)}</a></p>`;
  }
  const left = ctx.leftOut.get(fileKey(part, id));
  if (left !== undefined) return `<p class="quiet">${esc(label)}: NOT IN THE ZIP. ${esc(left.why)}</p>`;
  return '';
}

const field = (label: string, value: unknown): string => (plain(value) === '' ? '' : `<p><span class="k">${esc(label)}</span> ${esc(value)}</p>`);
const dated = (label: string, value: unknown): string => (plain(value) === '' ? '' : `<p><span class="k">${esc(label)}</span> ${esc(when(value))}</p>`);
const bodyOf = (value: unknown): string => (plain(value) === '' ? '' : `<div class="body">${esc(value)}</div>`);
const item = (inner: string): string => `<li>${inner}</li>`;

/** Any row, field by field: used for every part with no renderer of its own, and the parts that only support another. */
function plainRow(row: ExportRow): string {
  const cells = Object.keys(row).map((key) => `<span class="k">${esc(key)}</span> ${esc(isDateKey(key) ? when(row[key]) : row[key])}`);
  return item(cells.join(' <span class="quiet">/</span> '));
}

/** Who a COMMS line went to: the other people in its conversation, by name; never the member themself. */
function toWhom(ctx: Context, threadId: unknown): string {
  const conversation = ctx.conversations.get(plain(threadId));
  if (conversation === undefined) return 'SOMEONE';
  const me = plain(ctx.gathered.member);
  const named = (id: unknown) => ctx.names.get(plain(id)) ?? 'SOMEONE';
  if (plain(conversation.kind) === 'dm') {
    const others = [conversation.participant_a, conversation.participant_b].filter((id) => plain(id) !== '' && plain(id) !== me);
    return others.length === 0 ? 'YOURSELF' : others.map(named).join(', ');
  }
  const members = rowsOf(ctx.gathered, 'comms-members')
    .filter((row) => plain(row.thread_id) === plain(threadId) && plain(row.user_id) !== me)
    .map((row) => named(row.user_id));
  const name = plain(conversation.name);
  if (name !== '') return members.length === 0 ? name : `${name} (${members.join(', ')})`;
  return members.length === 0 ? 'SOMEONE' : members.join(', ');
}

type Renderer = (ctx: Context, rows: ExportRow[]) => string;

const RENDERERS: Record<string, Renderer> = {
  profile: (_ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.display_name)}</h3>${field('STATUS', row.status)}${field('LOCATION', row.location)}${bodyOf(row.bio)}${dated('JOINED', row.created_at)}${dated('CHANGED', row.updated_at)}`))
      .join(''),
  pictures: (ctx, rows) =>
    rows
      .map((row) => item(`<h3>PICTURE v${esc(row.version)}</h3>${dated('MADE', row.created_at)}${field('NOTE', row.note)}${fileBlock(ctx, 'pictures', plain(row.id), `PICTURE v${plain(row.version)}`, true)}`))
      .join(''),
  'profile-songs': (ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.title)}</h3>${field('CREDIT', row.credit)}${dated('MADE', row.created_at)}${fileBlock(ctx, 'profile-songs', plain(row.id), plain(row.title), false)}`))
      .join(''),
  posts: (_ctx, rows) =>
    rows
      .map((row) => item(`<h3><a href="${esc(`${SITE}${boardThreadHref(plain(row.id))}`)}">${esc(row.title)}</a></h3>${dated('POSTED', row.created_at)}${field('FILED UNDER', row.anchor_label)}${field('TAGS', list(row.tags))}${bodyOf(row.body)}`))
      .join(''),
  replies: (ctx, rows) =>
    rows
      .map((row) => {
        const title = ctx.threads.get(plain(row.thread_id));
        const where = title === undefined ? '' : `<p><span class="k">IN</span> <a href="${esc(`${SITE}${boardThreadHref(plain(row.thread_id))}`)}">${esc(title)}</a></p>`;
        return item(`${where}${dated('REPLIED', row.created_at)}${field('TAGS', list(row.tags))}${bodyOf(row.body)}<p><a href="${esc(`${SITE}${boardCommentHref(plain(row.id))}`)}">OPEN THIS REPLY ON THE SITE</a></p>`);
      })
      .join(''),
  letters: (ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.name)}</h3>${field('', row.description)}${field('SHOWN TO', row.is_public === true ? 'EVERYONE' : row.is_public === false ? 'ONLY YOU' : '')}${dated('MADE', row.created_at)}${dated('CHANGED', row.updated_at)}${fileBlock(ctx, 'letters', plain(row.id), `${plain(row.name)} STAMP`, true)}`))
      .join(''),
  'comms-lines': (ctx, rows) =>
    rows
      .map((row) => item(`<p><span class="k">${esc(when(row.created_at))} TO</span> ${esc(toWhom(ctx, row.thread_id))}</p>${bodyOf(plain(row.body) === '' ? plain(row.event_kind) : row.body)}`))
      .join(''),
  characters: (_ctx, rows) => rows.map((row) => item(`<h3>${esc(row.name)}</h3>${dated('SAVED', row.saved_at)}`)).join(''),
  'character-pictures': (ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.mood)}</h3>${dated('BAKED', row.baked_at)}${fileBlock(ctx, 'character-pictures', `${plain(row.character_id)}:${plain(row.mood)}`, `${plain(row.character_id)} ${plain(row.mood)}`, true)}`))
      .join(''),
  songs: (ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.title)}</h3>${field('CREDIT', row.credit)}${field('TAGS', list(row.tags))}${dated('UPLOADED', row.created_at)}${fileBlock(ctx, 'songs', plain(row.id), plain(row.title), false)}`))
      .join(''),
  uploads: (ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.title)}</h3>${field('KIND', row.kind)}${field('CREDIT', row.credit)}${field('TAGS', list(row.tags))}${dated('UPLOADED', row.created_at)}${fileBlock(ctx, 'uploads', plain(row.id), plain(row.title), plain(row.kind) === 'image')}`))
      .join(''),
  playlists: (_ctx, rows) =>
    rows
      .map((row) => {
        const entries = Array.isArray(row.items) ? row.items.map((each) => (typeof each === 'string' ? each : plain(asRow(each).title) || plain(asRow(each).name) || plain(each))) : [];
        return item(`<h3>${esc(row.name)}</h3>${field('SHOWN TO', row.is_public === true ? 'EVERYONE' : row.is_public === false ? 'ONLY YOU' : '')}${dated('MADE', row.created_at)}${entries.length === 0 ? '' : `<p>${esc(entries.join(', '))}</p>`}`);
      })
      .join(''),
  docs: (_ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.title)}</h3>${field('SHARED', row.access)}${field('', row.summary)}${dated('MADE', row.created_at)}${dated('CHANGED', row.updated_at)}${bodyOf(row.body_text)}`))
      .join(''),
  beatbox: (_ctx, rows) =>
    rows
      .map((row) => item(`<h3>${esc(row.title)}</h3>${dated('MADE', row.created_at)}${dated('CHANGED', row.updated_at)}<p class="quiet">THE SONG ITSELF IS IN data/my-things.json.</p>`))
      .join(''),
};

function section(part: ExportPart, ctx: Context): string {
  const { gathered } = ctx;
  const failed = (Array.isArray(asRow(gathered).failed) ? gathered.failed : []).some((each) => plain(asRow(each).part) === part.key);
  const capped = (Array.isArray(asRow(gathered).capped) ? gathered.capped : []).includes(part.key);
  const rows = rowsOf(gathered, part.key);
  const notes: string[] = [];
  if (failed) notes.push('<p class="empty">THIS COULD NOT BE READ THIS TIME. PRESS AGAIN ANOTHER DAY.</p>');
  if (capped) notes.push(`<p class="empty">THERE ARE TOO MANY TO HOLD, SO ONLY THE FIRST ${MAX_ROWS_PER_PART} ARE IN THE FILE.</p>`);
  let body = '';
  if (rows.length > 0) {
    try {
      body = `<ul>${(RENDERERS[part.key] ?? ((_ctx: Context, each: ExportRow[]) => each.map(plainRow).join('')))(ctx, rows)}</ul>`;
    } catch {
      body = '<p class="empty">THIS COULD NOT BE SHOWN HERE: data/my-things.json HOLDS IT.</p>';
    }
  } else if (!failed) notes.push('<p class="empty">NOTHING YET</p>');
  return `<section><h2 id="part-${esc(slug(part.key))}">${esc(part.title)}</h2>${notes.join('')}${body}</section>`;
}

/** What the browser sent for one key, as plain rows. */
function looseRows(value: unknown): string {
  const lines: string[] = [];
  if (Array.isArray(value)) {
    for (const each of value) lines.push(each !== null && typeof each === 'object' && !Array.isArray(each) ? plainRow(asRow(each)) : item(esc(each)));
  } else if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    for (const key of Object.keys(object)) lines.push(item(`<span class="k">${esc(key)}</span> ${esc(object[key])}`));
  } else if (plain(value) !== '') lines.push(item(esc(value)));
  return lines.length === 0 ? '<p class="empty">NOTHING YET</p>' : `<ul>${lines.join('')}</ul>`;
}

function browserSections(browser: unknown): string {
  const sent = browser !== null && typeof browser === 'object' && !Array.isArray(browser) ? (browser as Record<string, unknown>) : null;
  const out: string[] = [];
  const missing: string[] = [];
  for (const each of BROWSER_ONLY) {
    if (sent !== null && Object.prototype.hasOwnProperty.call(sent, each.key)) out.push(`<section><h2 id="browser-${esc(slug(each.key))}">${esc(each.title)}</h2>${looseRows(sent[each.key])}</section>`);
    else missing.push(each.title);
  }
  if (missing.length > 0) out.push(`<p class="quiet">${esc(missing.join(' AND '))}: KEPT ONLY IN YOUR BROWSER, AND NOT SENT THIS TIME.</p>`);
  return out.join('');
}

function build(input: { gathered: ExportGathered; made: number; files: readonly ExportFile[]; leftOut: readonly ExportLeftOut[]; browser: unknown }): string {
  const { gathered, made, browser } = input;
  const files = new Map<string, ExportFile>();
  for (const file of Array.isArray(input.files) ? input.files : []) files.set(fileKey(plain(asRow(file).part), plain(asRow(file).id)), file);
  const leftOut = new Map<string, ExportLeftOut>();
  for (const left of Array.isArray(input.leftOut) ? input.leftOut : []) leftOut.set(fileKey(plain(asRow(left).part), plain(asRow(left).id)), left);
  const ctx: Context = {
    gathered,
    files,
    leftOut,
    threads: new Map(rowsOf(gathered, 'reply-threads').map((row) => [plain(row.id), plain(row.title)] as [string, string])),
    names: new Map(rowsOf(gathered, 'comms-people').map((row) => [plain(row.id), plain(row.display_name)] as [string, string])),
    conversations: new Map(rowsOf(gathered, 'comms-conversations').map((row) => [plain(row.id), row] as [string, ExportRow])),
  };
  const madeSide = EXPORT_PARTS.filter((part) => part.side === 'made');
  const keptSide = EXPORT_PARTS.filter((part) => part.side === 'kept');
  let stamp = plain(made);
  try {
    stamp = when(new Date(made).toISOString());
  } catch {
    // Not a time: written as it came.
  }
  const contents = [...madeSide, ...keptSide].map((part) => `<li><a href="#part-${esc(slug(part.key))}">${esc(part.title)}</a></li>`).join('');
  const colours = THEME_TOKEN_NAMES.map((token) => `--color-${token}:${FALLBACK_THEME.tokens[token]};`).join('');
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="robots" content="noindex">',
    '<title>DEBASER: YOUR THINGS</title>',
    `<style>\n:root{${colours}color-scheme:${FALLBACK_THEME.scheme}}\n${STYLE}\n</style>`,
    '</head>',
    '<body>',
    '<main>',
    '<h1>DEBASER: YOUR THINGS</h1>',
    `<p class="quiet">MADE ${esc(stamp)}. THIS PAGE WORKS OFFLINE: ITS PICTURES AND FILES ARE IN THE FOLDERS BESIDE IT. data/my-things.json HOLDS EVERYTHING AS PLAIN DATA.</p>`,
    `<nav><ul>${contents}</ul></nav>`,
    ...madeSide.map((part) => section(part, ctx)),
    '<h2 id="kept">WHAT THE SITE KEEPS ABOUT YOU</h2>',
    ...keptSide.map((part) => section(part, ctx)),
    browserSections(browser),
    '<h2 id="left-out">LEFT OUT, AND WHY</h2>',
    `<ul>${LEFT_OUT.map((line) => item(esc(line))).join('')}</ul>`,
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** The whole of OPEN-ME.html. `made` is the job's clock (ms); `files` are the files really zipped. Never throws. */
export function exportPage(input: { gathered: ExportGathered; made: number; files: readonly ExportFile[]; leftOut: readonly ExportLeftOut[]; browser: unknown }): string {
  try {
    return build(input);
  } catch {
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>DEBASER: YOUR THINGS</title></head><body><h1>DEBASER: YOUR THINGS</h1><p>THIS PAGE COULD NOT BE WRITTEN: data/my-things.json HOLDS EVERYTHING.</p></body></html>\n';
  }
}
