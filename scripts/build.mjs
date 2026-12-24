// Renders data/dataset.json into the static site in site/.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA, DIST, ORIGIN, REPO, ROOT, SITE_URL } from './config.mjs';
import { createHash } from 'node:crypto';
import { analyse } from './analyse.mjs';
import { validate } from './validate.mjs';
import { LANGS } from '../src/i18n.mjs';
import { pagesFor } from '../src/pages.mjs';
import { calendarFile, serviceWorker, manifest } from './extras.mjs';
import { mark } from '../src/components.mjs';

export async function build({ dataDir = DATA, log = console.log } = {}) {
  const ds = JSON.parse(await fs.readFile(path.join(dataDir, 'dataset.json'), 'utf8'));
  const info = JSON.parse(await fs.readFile(path.join(ROOT, 'src/team.json'), 'utf8'));
  const posts = JSON.parse(await fs.readFile(path.join(ROOT, 'content/posts.json'), 'utf8'));
  const { id: _, ...contacts } = JSON.parse(await fs.readFile(path.join(ROOT, 'content/contacts.json'), 'utf8'));
  info.contacts = { ...info.contacts, ...contacts };
  const css = await fs.readFile(path.join(ROOT, 'src/style.css')); const js = await fs.readFile(path.join(ROOT, 'src/app.js'));
  const version = createHash('sha256').update(css).update(js).digest('hex').slice(0, 8);
  const report = validate(ds);
  if (report.errors.length) throw new Error(`dataset has errors:\n${report.errors.join('\n')}`);
  const a = analyse(ds);

  // Hand-written statements are shown only while the data still supports them.
  const semis = a.games.filter((g) => g.round === 'Semifinals' && !g.won && g.margin === -2);
  const reachedFinal = a.games.some((g) => /^Finals?$/.test(g.round ?? ''));
  const S = (n) => a.seasons.find((s) => s.number === n);
  const astGap = (s) => s.factors.us.ast - s.factors.opp.ast;
  const titleRules = {
    6: (s) => s.rec.w === 8 && s.playoffs.at(-1)?.round === 'Semifinals',
    7: (s) => s.rec.w === 4 && s.league === 'Development',
    8: (s) => s.streak.W === 11,
    9: (s) => s.rec.l === 9 && S(10)?.level > s.level,
    10: (s) => s.level > S(9).level && s.rec.l > s.rec.w,
    11: (s) => s.playoffs.length > 0 && !S(10).playoffs.length,
    12: (s) => s.level < S(11).level && s.rec.w === 1,
    13: (s) => s.rec.w === 4 && s.rec.gp === 10 && Math.abs(s.pf - s.pa) / s.rec.gp <= 3,
  };
  const now = Date.now();
  const feed = [...posts, ...a.games.slice(-12).map((game) => ({ game, date: game.date, top: [...game.box].sort((x, y) => y.pts - x.pts)[0] }))].sort((x, y) => y.date.localeCompare(x.date));
  const ctx = {
    posts, feed, version, search: {}, repo: REPO,
    events: posts.filter((p) => p.kind === 'event' && Date.parse(p.start) > now).sort((x, y) => x.start.localeCompare(y.start)),
    a, ds, info, report,
    siteUrl: SITE_URL,
    playerSource: (id) => `${ORIGIN}/dashboard/players/${id}`,
    nextGame: ds.games.find((g) => g.status !== 'final' && Date.parse(g.date) > now) ?? null,
    twice: semis.length === 2 && !reachedFinal,
    claims: {
      limestone: semis.length === 2 && semis.every((g) => g.opponent.name === 'Limestone Clubs'),
      ast: Math.round(astGap(S(8))) === 11 && a.seasons.every((s) => s.number === 8 || astGap(s) < 6),
    },
    titleOk: (s) => titleRules[s.number]?.(s) ?? false,
    kitOk: ds.team.colours.map((c) => c.nameEn).join() === 'black,white',
  };

  const pages = LANGS.flatMap((t) => pagesFor(t, ctx));
  const tmp = `${DIST}.tmp`;
  await fs.rm(tmp, { recursive: true, force: true });
  const dirs = new Set(pages.map((p) => path.dirname(path.join(tmp, p.path))));
  for (const d of dirs) await fs.mkdir(d, { recursive: true });
  await Promise.all(pages.map((p) => fs.writeFile(path.join(tmp, p.path), p.html)));

  const assets = path.join(tmp, 'assets');
  await fs.mkdir(path.join(assets, 'fonts'), { recursive: true });
  await fs.cp(path.join(ROOT, 'src/fonts'), path.join(assets, 'fonts'), { recursive: true });
  await fs.copyFile(path.join(ROOT, 'src/style.css'), path.join(assets, 'style.css'));
  await fs.copyFile(path.join(ROOT, 'src/app.js'), path.join(assets, 'app.js'));
  await fs.copyFile(path.join(ROOT, 'src/crest.webp'), path.join(assets, 'crest.webp'));
  await fs.copyFile(path.join(ROOT, 'src/og.png'), path.join(assets, 'og.png')).catch(() => log('note: src/og.png is missing, no share image'));
  const icon = mark('i').replace('<svg class="i"', '<svg xmlns="http://www.w3.org/2000/svg"').replace(' aria-hidden="true"', '')
    .replace('<path', '<style>.mk-shoe{stroke:#eef0f3}.mk-nail{fill:#2a0b4f}.mk-ball{stroke:#7cc6ff}</style><rect width="64" height="64" rx="14" fill="#2a0b4f"/><path');
  await fs.writeFile(path.join(assets, 'icon.svg'), icon);
  await fs.writeFile(path.join(tmp, 'robots.txt'), `User-agent: *\nAllow: /\n${SITE_URL ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
  if (SITE_URL) {
    await fs.writeFile(path.join(tmp, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) => `<url><loc>${SITE_URL}/${p.url}</loc><lastmod>${ds.meta.retrievedTo.slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  }
  await fs.cp(path.join(ROOT, 'content/photos'), path.join(assets, 'photos'), { recursive: true, filter: (f) => !f.endsWith('.gitkeep') });
  for (const x of [192, 512]) await fs.copyFile(path.join(ROOT, `src/icon-${x}.png`), path.join(assets, `icon-${x}.png`));
  for (const t of LANGS) await fs.writeFile(path.join(assets, `search-${t.code}.json`), JSON.stringify(ctx.search[t.code]));
  await fs.writeFile(path.join(tmp, 'calendar.ics'), calendarFile(ds, posts, SITE_URL));
  await fs.writeFile(path.join(tmp, 'manifest.webmanifest'), manifest());
  await fs.writeFile(path.join(tmp, 'sw.js'), serviceWorker(version));
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.rename(tmp, DIST);
  log(`built ${pages.length} pages in ${path.relative(ROOT, DIST)}/`);
  return { pages: pages.length };
}

if (process.argv[1]?.endsWith('build.mjs')) await build();
