// Turns GitHub issue forms into site content. Open issues are published, closed or deleted ones are not.
// Only the repository owner and invited collaborators can publish; everyone else is ignored.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT } from './config.mjs';

const POSTS = path.join(ROOT, 'content/posts.json');
const CONTACTS = path.join(ROOT, 'content/contacts.json');
const PHOTOS = path.join(ROOT, 'content/photos');
const TRUSTED = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const LABELS = { text: 'Текст', date: 'Дата', time: 'Час', place: 'Місце', email: 'Пошта', instagram: 'Instagram', facebook: 'Facebook', telegram: 'Telegram' };
const HOSTS = { instagram: ['instagram.com'], facebook: ['facebook.com', 'fb.com'], telegram: ['t.me', 'telegram.me'] };

export class ContentError extends Error {}
const need = (ok, msg) => { if (!ok) throw new ContentError(msg); };

export function parseForm(body) {
  const key = Object.fromEntries(Object.entries(LABELS).map(([k, v]) => [v, k]));
  const out = {}; let cur = null;
  for (const line of String(body ?? '').replace(/\r/g, '').split('\n')) {
    const h = line.match(/^### (.+?)\s*$/)?.[1];
    if (h && key[h] && !(key[h] in out)) { cur = key[h]; out[cur] = ''; } else if (cur) out[cur] += `${line}\n`;
  }
  for (const k in out) { out[k] = out[k].trim(); if (out[k] === '_No response_') out[k] = ''; }
  return out;
}

/** "15.01.2027" + "19:30" in Krakow -> ISO time in UTC. */
export function warsaw(date, time) {
  const d = date.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/) ?? date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)?.map((x, i, a) => [a[0], a[3], a[2], a[1]][i]);
  need(d, `Не розумію дату «${date}». Напишіть так: 15.01.2027`);
  const h = time.match(/^(\d{1,2})[:.](\d{2})$/);
  need(h && +h[1] < 24 && +h[2] < 60, `Не розумію час «${time}». Напишіть так: 19:30`);
  const [day, mon, year] = [+d[1], +d[2], +d[3]];
  const utc = Date.UTC(year, mon - 1, day, +h[1], +h[2]);
  need(new Date(utc).getUTCDate() === day && new Date(utc).getUTCMonth() === mon - 1, `Такої дати немає: ${date}`);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(utc)).map((x) => [x.type, +x.value]));
  return new Date(2 * utc - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)).toISOString();
}

const IMG = /!\[[^\]]*\]\((https:\/\/[^)\s]+)\)|<img\b[^>]*\bsrc="(https:\/\/[^"]+)"[^>]*>/g;
async function photos(text, id) {
  const urls = [...text.matchAll(IMG)].map((m) => m[1] ?? m[2]).filter((u) => u.startsWith('https://github.com/user-attachments/assets/')).slice(0, 6);
  if (!urls.length) return [];
  const { default: sharp } = await import('sharp');
  const names = [];
  for (const [i, url] of urls.entries()) {
    const res = await fetch(url); need(res.ok, 'Не вдалося завантажити фото. Спробуйте додати його ще раз.');
    const name = `${id}-${i + 1}.webp`;
    // Re-encoding drops location and camera data from the photo.
    const img = await sharp(Buffer.from(await res.arrayBuffer()), { limitInputPixels: 1e8 }).rotate().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    await fs.writeFile(path.join(PHOTOS, name), img.data);
    names.push({ name, w: img.info.width, h: img.info.height });
  }
  return names;
}

export function contactsFrom(f) {
  const out = {};
  if (f.email) { need(/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(f.email), `Перевірте пошту: ${f.email}`); out.email = f.email; }
  for (const [k, hosts] of Object.entries(HOSTS)) {
    if (!f[k]) continue;
    const raw = /^https?:/.test(f[k]) ? f[k] : f[k].includes('/') ? `https://${f[k]}` : `https://${hosts[0]}/${f[k].replace(/^@/, '')}`;
    let u; try { u = new URL(raw); } catch { need(false, `Перевірте посилання: ${f[k]}`); }
    need(hosts.includes(u.hostname.replace(/^(www|m)\./, '')), `Посилання для ${k} має вести на ${hosts[0]}`);
    u.protocol = 'https:'; out[k] = u.href;
  }
  need(Object.keys(out).length, 'Заповніть хоча б один контакт.');
  return out;
}

const read = async (f) => JSON.parse(await fs.readFile(f, 'utf8'));
const save = (f, v) => fs.writeFile(f, `${JSON.stringify(v, null, 2)}\n`);
const kindOf = (issue) => ['news', 'event', 'contacts'].find((k) => issue.labels.some((l) => l.name === k));

/** Rebuilds all content from the open issues, so a skipped run never loses an entry. */
export async function sync(issues, { old = [], loadPhotos = photos } = {}) {
  const posts = []; let contacts = {}; const errors = new Map();
  for (const issue of issues.filter((x) => !x.pull_request && x.state === 'open' && TRUSTED.has(x.author_association) && kindOf(x)).sort((a, b) => a.number - b.number)) {
    const id = issue.number; const kind = kindOf(issue);
    try {
      const f = parseForm(issue.body);
      if (kind === 'contacts') { contacts = contactsFrom(f); continue; }
      const title = String(issue.title ?? '').trim();
      need(title, 'Додайте заголовок.');
      const hash = createHash('sha256').update(issue.body).digest('hex').slice(0, 16);
      const post = { id, kind, hash, title: title.slice(0, 140), date: issue.created_at };
      if (kind === 'event') { post.start = warsaw(f.date ?? '', f.time ?? ''); post.place = f.place ?? ''; }
      const same = old.find((p) => p.id === id && p.hash === hash);
      post.photos = same ? same.photos : await loadPhotos(f.text ?? '', id);
      post.text = (f.text ?? '').replace(IMG, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 6000);
      posts.push(post);
    } catch (e) {
      if (!(e instanceof ContentError)) throw e;
      errors.set(id, e.message);
    }
  }
  return { posts: posts.sort((a, b) => b.date.localeCompare(a.date)), contacts, errors };
}

async function openIssues() {
  const { GITHUB_REPOSITORY: repo, GH_TOKEN: token } = process.env;
  const all = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`https://api.github.com/repos/${repo}/issues?state=open&per_page=100&page=${page}`, { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`GitHub issues: HTTP ${res.status}`);
    const list = await res.json(); all.push(...list);
    if (list.length < 100) return all;
  }
}

if (process.argv[1]?.endsWith('content.mjs')) {
  const { posts, contacts, errors } = await sync(await openIssues(), { old: await read(POSTS) });
  await save(POSTS, posts); await save(CONTACTS, contacts);
  const keep = new Set(posts.flatMap((p) => p.photos.map((x) => x.name)));
  for (const f of await fs.readdir(PHOTOS)) if (f.endsWith('.webp') && !keep.has(f)) await fs.rm(path.join(PHOTOS, f));
  console.log(`${posts.length} posts, ${errors.size} rejected`);

  const { issue } = await read(process.env.GITHUB_EVENT_PATH);
  let message = '';
  if (issue && kindOf(issue)) {
    if (issue.state === 'closed') message = 'Прибираю з сайту. Щоб повернути, відкрийте запис знову (Reopen).';
    else if (errors.has(issue.number)) message = `Не опубліковано. ${errors.get(issue.number)}\n\nВиправте запис кнопкою Edit, і він опублікується.`;
    else message = `Готово, запис на сайті: ${process.env.SITE_URL}/\n\nЩоб змінити, відредагуйте цей запис. Щоб прибрати з сайту, закрийте його (Close issue).`;
  }
  await fs.writeFile(path.join(process.env.RUNNER_TEMP ?? '.', 'reply.md'), message);
}
