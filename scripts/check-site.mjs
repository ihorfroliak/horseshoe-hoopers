// Static checks of the built site: links, anchors, assets, headings, ids, alt text, metadata.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DIST, SITE_URL } from './config.mjs';

const base = SITE_URL ? new URL(SITE_URL).pathname.replace(/\/$/, '') : '';
const problems = [];
const files = (await fs.readdir(DIST, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
const exists = new Set(files);
const html = new Map(await Promise.all(files.filter((x) => x.endsWith('.html')).map(async (x) => [x, await fs.readFile(x, 'utf8')])));
const ids = new Map([...html].map(([k, v]) => [k, new Set([...v.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const titles = new Map();
let links = 0;

for (const [file, src] of html) {
  const rel = path.relative(DIST, file).replaceAll('\\', '/');
  const bad = (m) => problems.push(`${rel}: ${m}`);
  for (const [, raw] of src.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (/^(https?:|mailto:|webcal:)/.test(raw)) continue;
    links++;
    const [p, hash] = raw.replaceAll('&amp;', '&').split('#').map((x, i) => (i ? x : x.split('?')[0]));
    let target = p === '' ? file : p.startsWith('/') ? path.join(DIST, p.startsWith(`${base}/`) ? p.slice(base.length) : p) : path.resolve(path.dirname(file), p);
    if (p.endsWith('/') || p === '.' || p === './') target = path.join(target, 'index.html');
    if (!exists.has(target)) bad(`broken link ${raw}`);
    else if (hash && !ids.get(target)?.has(hash)) bad(`missing anchor ${raw}`);
  }
  const h1 = (src.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) bad(`${h1} h1 elements`);
  const levels = [...src.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  levels.forEach((l, i) => { if (i && l > levels[i - 1] + 1) bad(`heading jumps from h${levels[i - 1]} to h${l}`); });
  const all = [...src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(all).size !== all.length) bad('duplicate ids');
  if (/<img(?![^>]*\salt=)/.test(src)) bad('image without alt');
  const text = src.replace(/<script[\s\S]*?<\/script>/g, '');
  const leak = text.match(/undefined|NaN|\[object|%[RA]%|\bnull\b/);
  if (leak) bad(`leaked value "${leak[0]}" near "${text.slice(Math.max(0, leak.index - 40), leak.index + 30).replace(/\s+/g, ' ')}"`);
  const title = src.match(/<title>([^<]+)/)?.[1];
  const lang = src.match(/<html lang="(\w+)"/)?.[1];
  if (!title) bad('no title'); else { const k = `${lang}|${title}`; if (titles.has(k)) bad(`same title as ${titles.get(k)}`); titles.set(k, rel); }
  if (!/<meta name="description" content="[^"]{20,}"/.test(src)) bad('description missing or too short');
}
console.log(`${html.size} pages, ${links} internal links, ${problems.length} problems`);
problems.slice(0, 40).forEach((p) => console.log('-', p));
process.exitCode = problems.length ? 1 : 0;
