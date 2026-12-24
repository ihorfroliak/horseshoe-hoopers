import { esc, formatters, mark, shotMap, zoneTable, heroCourt, marginChart, scoringChart, columns, quarterBars, compareRows, shotExplorer, icon, prose } from './components.mjs';
import { LANGS } from './i18n.mjs';
import { slugify } from '../scripts/normalize.mjs';

export const matchSlug = (g) => `s${g.season}-${g.date.slice(0, 10)}-${slugify(g.opponent.name)}`;

export function pagesFor(t, ctx) {
  const { a, ds, info, report, siteUrl, playerSource } = ctx;
  const f = formatters(t);
  const latest = a.seasons.at(-1);
  const lastGame = a.games.at(-1);
  const nameOf = (id) => a.players.get(id);
  const out = [];

  const levelName = (s) => s.league;
  const n = t.n;
  const levelText = (s) => (s.level ? t.seasons.level(s.level, s.levels) : '');
  const badge = (g) => `<span class="res ${g.won ? 'w' : 'l'}"><span aria-hidden="true">${g.won ? t.winShort : t.lossShort}</span><span class="vh">${g.won ? t.win : t.loss}</span></span>`;

  function page(path, { title, desc, body, cls = '', ld, og = 'website' }) {
    const depth = (t.dir + path).split('/').filter(Boolean).length;
    const up = '../'.repeat(depth) || './';
    const fill = (s) => s.replaceAll('%R%', up + t.dir).replaceAll('%A%', up);
    const full = path === '' ? `Horseshoe Hoopers — ${{ uk: 'баскетбольна команда, Краків', pl: 'drużyna koszykarska, Kraków', en: 'basketball team, Krakow' }[t.code]}` : title.startsWith('Horseshoe') ? `${title}, ${path.match(/2\d{3}-\d\d-\d\d/)?.[0] ?? ''}` : `${title} — Horseshoe Hoopers`;
    const abs = (l) => `${siteUrl}/${l.dir}${path}`;
    const tab = (k, href, label) => `<a href="${href}"${(k === 'home' ? path === '' : path.startsWith(`${k}/`) || (k === 'team' && path.startsWith('players/'))) ? ' aria-current="true"' : ''}>${icon(k)}<span>${label}</span></a>`;
    const nav = ['news', 'matches', 'team', 'stats', 'seasons', 'about'].map((k) => `<a href="%R%${k}/"${path.startsWith(`${k}/`) || (k === 'team' && path.startsWith('players/')) ? ` aria-current="${path === `${k}/` ? 'page' : 'true'}"` : ''}>${t.nav[k] ?? t.x[k]}</a>`).join('');
    const langs = LANGS.map((l) => `<a href="%A%${l.dir}${path}" lang="${l.code}" hreflang="${l.code}" aria-label="${l.label}"${l === t ? ' aria-current="true"' : ''}>${l.short}</a>`).join('');
    const html = `<!doctype html>
<html lang="${t.code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#2a0b4f">
<meta property="og:site_name" content="Horseshoe Hoopers"><meta property="og:type" content="${og}"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:locale" content="${t.locale.replace('-', '_')}">
${siteUrl ? `<link rel="canonical" href="${abs(t)}">${LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${abs(l)}">`).join('')}<link rel="alternate" hreflang="x-default" href="${abs(LANGS[0])}"><meta property="og:url" content="${abs(t)}"><meta property="og:image" content="${siteUrl}/assets/og.png"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="%A%assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="%A%assets/icon-192.png"><link rel="manifest" href="%A%manifest.webmanifest">
<link rel="preload" href="%A%assets/fonts/unbounded-${t.code === 'uk' ? 'cyrillic' : 'latin'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="%A%assets/style.css?v=${ctx.version}">
<script src="%A%assets/app.js?v=${ctx.version}" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="${cls}" data-root="%A%" data-lang="${t.dir}" data-offline="${esc(t.x.installed)}">
<a class="skip" href="#main">${t.skip}</a>
<header class="top"><div class="wrap"><a class="brand" href="%R%"${path === '' ? ' aria-current="page"' : ''}>${mark()}<span>Horseshoe<br>Hoopers</span></a>
<button class="find-btn js" type="button" data-search aria-haspopup="dialog">${icon('search')}<span>${t.x.search}</span></button>
<button class="burger" aria-expanded="false" aria-controls="nav"><span class="vh">${t.menu}</span><i></i></button>
<div class="navs" id="nav"><nav aria-label="${t.menu}">${nav}</nav><nav class="langs" aria-label="${t.langs}">${langs}</nav></div></div></header>
<main id="main">${body}</main>
<footer class="foot"><div class="wrap"><div class="fbrand">${mark()}<p><b>Horseshoe Hoopers</b><br>${esc(info.alias)}, ${esc(info.city[t.code])}</p></div><p><a href="${ds.meta.source}" rel="noopener">${t.foot.data}</a><br>${t.foot.updated}: ${f.day(ds.meta.retrievedTo)}</p><p>${t.foot.note}<br><a href="%R%about/#data">${t.about.data}</a>${ctx.repo ? `<br><a href="https://github.com/${ctx.repo}/issues/new/choose" rel="noopener nofollow">${t.x.forTeam}</a>` : ''}</p></div></footer>
<nav class="tabs" aria-label="${t.x.quick}">${tab('home', '%R%', t.nav.home)}${tab('matches', '%R%matches/', t.nav.matches)}${tab('team', '%R%team/', t.nav.team)}${tab('stats', '%R%stats/', t.nav.stats)}${tab('news', '%R%news/', t.x.news)}</nav>
<dialog class="finder" aria-label="${t.x.search}"><form method="dialog"><label for="q" class="vh">${t.x.search}</label><input id="q" type="search" autocomplete="off" placeholder="${t.x.searchHint}"><button>${t.close}</button></form><ul></ul><p class="fnone" role="status" hidden>${t.x.nothing}</p></dialog>
</body>
</html>
`;
    out.push({ path: t.dir + path + (path.endsWith('.html') ? '' : 'index.html'), url: t.dir + path, html: fill(html) });
  }
  const R = (p) => `%R%${p}`;
  const matchHref = (g) => R(`matches/${matchSlug(g)}/`);
  const playerLink = (p) => `<a href="${R(`players/${p.slug}/`)}">${esc(p.name)}</a>`;
  const head = (title, lead, extra = '') => `<div class="phead"><div class="wrap">${extra}<h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></div>`;
  const sec = (title, body, { id = '', cls = '', lead = '', more = '' } = {}) => `<section class="sec ${cls}"${id ? ` id="${id}"` : ''}><div class="wrap"><div class="shead"><h2>${title}</h2>${more}${lead ? `<p>${lead}</p>` : ''}</div>${body}</div></section>`;

  const matchRow = (g) => `<li class="mrow" data-season="${g.season}" data-res="${g.won ? 'w' : 'l'}"><a href="${matchHref(g)}">${badge(g)}<span class="mdate">${f.dayShort(g.date)}</span><span class="mopp">${esc(g.opponent.name)}${g.round ? ` <em>${t.round[g.round] ?? esc(g.round)}</em>` : ''}</span><span class="mscore">${g.score[0]}<i>:</i>${g.score[1]}</span></a></li>`;

  const avg = (r, k) => r[k] / r.gp;
  const statCols = ['gp', 'min', 'pts', 'reb', 'ast', 'stl', 'blk', 'to', 'fg', 'tp', 'ft', 'eff'];
  const th = (k, sortable) => (sortable
    ? `<th scope="col"${k === 'pts' ? ' aria-sort="descending"' : ''}><button type="button" data-sort>${`<abbr title="${t.thFull[k] ?? t.th[k]}">${t.th[k]}</abbr>`}</button></th>`
    : `<th scope="col">${t.thFull[k] ? `<abbr title="${t.thFull[k]}">${t.th[k]}</abbr>` : t.th[k]}</th>`);
  const statCell = (r, k) => {
    if (k === 'gp') return `<td data-v="${r.gp}">${r.gp}</td>`;
    if (['fg', 'tp', 'ft'].includes(k)) return `<td data-v="${r[k] ?? -1}">${f.pct(r[k], 0)}</td>`;
    return `<td data-v="${avg(r, k)}" data-t="${r[k]}" data-a="${f.num(avg(r, k))}" data-tt="${f.int(r[k])}">${f.num(avg(r, k))}</td>`;
  };
  const statTable = (rows, { first, firstTh, sortable = true, caption }) => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table class="data stats"${sortable ? ' data-sortable' : ''}><caption class="vh">${caption}</caption><thead><tr>${th(firstTh, sortable)}${statCols.map((k) => th(k, sortable)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row"${sortable ? ` data-v="${esc(r.sort)}"` : ''}>${first(r)}</th>${statCols.map((k) => statCell(r, k)).join('')}</tr>`).join('')}</tbody></table></div>`;
  const byAvg = (rows) => rows.sort((x, y) => y.pts / y.gp - x.pts / x.gp);
  const rosterRows = (s) => byAvg(s.roster.map((r) => ({ ...r, sort: r.player.name })));

  const leaderList = (s, keys = ['pts', 'reb', 'ast', 'stl', 'blk']) => `<div class="leaders">${keys.map((k) => `<div><h3>${t.thFull[k]}</h3><ol>${s.leaders[k].map((r) => `<li>${playerLink(r.player)}<b>${f.num(avg(r, k))}</b></li>`).join('')}</ol></div>`).join('')}</div><p class="small">${t.minGames(n(s.need, 'game'))}</p>`;

  const count = (iso) => `<p class="count-to" data-until="${iso}" data-loc="${t.locale}"></p>`;
  const share = (title) => `<button class="share js" type="button" data-share="${esc(title)}" data-done="${esc(t.x.copied)}">${icon('share')}<span>${t.x.share}</span></button>`;
  const calUrl = siteUrl && `${siteUrl.replace(/^https?/, 'webcal')}/calendar.ics`;
  const calendar = `<p class="links cal">${calUrl ? `<a href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(calUrl)}" rel="noopener">${t.x.calG}</a><a href="${calUrl}">${t.x.calI}</a>` : `<a href="%A%calendar.ics">${t.x.calI}</a>`}</p><p class="small">${t.x.calNote}</p>`;
  const events = ctx.events.map((e) => `<li data-until="${e.start}"><a href="${R(`news/${e.id}/`)}"><b>${esc(e.title)}</b><span>${f.day(e.start)}, ${f.time(e.start)}${e.place ? `. ${esc(e.place)}` : ''}</span></a></li>`).join('');
  const eventList = events ? `<div class="events"><h3>${t.x.event2}</h3><ul>${events}</ul></div>` : '';
  const newsCard = (x) => (x.game
    ? `<li class="card"><a href="${matchHref(x.game)}">${badge(x.game)}<span class="cdate">${f.day(x.date)}</span><b>${t.x.recap(esc(x.game.opponent.name), x.game.score.join(':'), x.game.won)}</b><span>${x.top ? t.x.best(esc(nameOf(x.top.player).name), n(x.top.pts, 'point')) : ''}</span></a></li>`
    : `<li class="card post"><a href="${R(`news/${x.id}/`)}">${x.photos[0] ? `<img src="%A%assets/photos/${x.photos[0].name}" width="${x.photos[0].w}" height="${x.photos[0].h}" alt="" loading="lazy">` : ''}<span class="cdate">${x.kind === 'event' ? t.x.event : t.x.teamPost}, ${f.day(x.start ?? x.date)}</span><b lang="uk">${esc(x.title)}</b><span lang="uk">${esc(x.text.length > 140 ? `${x.text.slice(0, 140).replace(/\s\S*$/, '')}…` : x.text)}</span></a></li>`);

  const nextUp = () => {
    const nxt = ctx.nextGame;
    if (nxt) return `<h2>${t.nextMatch}</h2><p class="big">${esc(nxt.opponent.name)}</p><p>${f.day(nxt.date)}, ${f.time(nxt.date)}<br>${esc(nxt.venue)}</p>${count(nxt.date)}`;
    if (ds.upcoming && !ds.upcoming.scheduled) return `<h2>${t.next}</h2><p class="big">${t.season(ds.upcoming.number)}</p><p>${t.upcoming(ds.upcoming.number, f.day(ds.upcoming.start))}</p>${count(ds.upcoming.start)}`;
    return `<h2>${t.next}</h2><p>${t.noUpcoming}</p>`;
  };

  /* ---------- home ---------- */
  const [h1a, h1b] = ctx.twice ? t.hero.twice : t.hero.plain;
  page('', {
    title: t.nav.home, desc: t.desc, cls: 'home',
    ld: { '@context': 'https://schema.org', '@type': 'SportsTeam', name: 'Horseshoe Hoopers', alternateName: info.alias, sport: 'Basketball', address: { '@type': 'PostalAddress', addressLocality: 'Kraków', addressCountry: 'PL' }, memberOf: { '@type': 'SportsOrganization', name: 'Liga MBA' }, sameAs: [ds.meta.source] },
    body: `<section class="hero"><div class="wrap"><div class="htext"><h1>${h1a} <span>${h1b}</span></h1><p class="lead">${t.hero.lead(n(a.seasons.length, 'season'), n(a.all.gp, 'game'))}</p><p class="cta"><a class="btn" href="${R('about/#join')}">${t.hero.join}</a><a class="btn ghost" href="${matchHref(lastGame)}">${t.hero.cta}</a></p></div>${heroCourt(t, f, a, R)}</div></section>
<section class="now"><div class="wrap"><div class="lastm"><h2>${t.last}</h2><p class="big">${esc(lastGame.opponent.name)}</p><p class="bigscore">${badge(lastGame)}<span>${lastGame.score[0]}<i>:</i>${lastGame.score[1]}</span></p><p>${f.day(lastGame.date)}<br>${esc(lastGame.venue)}</p></div><div class="nextm">${nextUp()}${eventList}${calendar}</div><div class="recent"><h2>${t.recent}</h2><ul class="mlist">${a.games.slice(-6, -1).reverse().map(matchRow).join('')}</ul><a class="more" href="${R('matches/')}">${t.allMatches}</a></div></div></section>
${ctx.posts.length ? sec(t.x.news, `<ul class="cards">${ctx.posts.slice(0, 3).map(newsCard).join('')}</ul>`, { more: `<a class="more" href="${R('news/')}">${t.x.allNews}</a>` }) : ''}
${sec(t.storyN(n(a.all.gp, 'game')), marginChart(t, f, a, R, matchHref), { lead: t.storyLead, cls: 'mist', more: `<a class="more" href="${R('seasons/')}">${t.nav.seasons}</a>` })}
${sec(t.leadersNow(latest.number), leaderList(latest), { more: `<a class="more" href="${R('stats/')}">${t.nav.stats}</a>` })}
${sec(t.recordsTitle, `<div class="records">${Object.entries(a.records.player).map(([k, r]) => `<div><b class="rnum">${r.value}</b><div><h3>${t.records[k]}</h3>${r.lines.slice(0, 3).map((l) => `<p>${playerLink(l.who)}, <a class="quiet" href="${matchHref(l.game)}">${esc(l.game.opponent.name)}, ${t.season(l.game.season).toLowerCase()}</a></p>`).join('')}</div></div>`).join('')}</div>`)}
<section class="join"><div class="wrap">${mark('mark huge')}<div><h2>${t.joinTitle}</h2><p>${t.joinText}</p><a class="btn" href="${R('about/#join')}">${t.joinBtn}</a></div></div></section>`,
  });

  /* ---------- news ---------- */
  page('news/', {
    title: t.x.news, desc: t.x.newsLead,
    body: `${head(t.x.news, t.x.newsLead)}<section class="sec"><div class="wrap"><ul class="cards">${ctx.feed.map(newsCard).join('')}</ul></div></section>`,
  });
  for (const x of ctx.posts) {
    page(`news/${x.id}/`, {
      title: `${x.title} (${x.id})`, og: 'article', desc: `${x.title}. Horseshoe Hoopers, ${f.day(x.start ?? x.date)}.`,
      body: `${head(esc(x.title), x.kind === 'event' ? `${f.day(x.start)}, ${f.time(x.start)}${x.place ? `. ${esc(x.place)}` : ''}` : f.day(x.date), `<p class="crumb"><a href="${R('news/')}">${t.x.news}</a></p>`)}<section class="sec"><div class="wrap"><article class="prose" lang="uk">${prose(x.text)}</article>${x.photos.length ? `<div class="photos">${x.photos.map((p) => `<img src="%A%assets/photos/${p.name}" width="${p.w}" height="${p.h}" alt="${esc(x.title)}" loading="lazy">`).join('')}</div>` : ''}${share(x.title)}</div></section>`,
    });
  }

  /* ---------- player comparison ---------- */
  const cmpKeys = ['pts', 'reb', 'ast', 'stl', 'blk', 'to', 'min'];
  const cmpRow = (x) => [x.gp, ...cmpKeys.map((k) => Math.round(avg(x, k) * 10) / 10), x.fg, x.tp, x.ft].map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : null));
  const cmp = Object.fromEntries(a.career.map((c) => [c.player.slug, { all: cmpRow(c.total), ...Object.fromEntries(c.bySeason.map((b) => [b.season, cmpRow(b.row)])) }]));
  const topTwo = [...a.career].sort((x, y) => y.total.pts - x.total.pts).slice(0, 2).map((c) => c.player.slug);
  const names = [...a.career].sort((x, y) => x.player.name.localeCompare(y.player.name));
  const pickP = (id, label, sel) => `<label class="pick"><span>${label}</span><select name="${id}">${names.map((c) => `<option value="${c.player.slug}"${c.player.slug === sel ? ' selected' : ''}>${esc(c.player.name)}</option>`).join('')}</select></label>`;
  page('compare/', {
    title: t.x.compare, desc: t.x.compareLead,
    body: `${head(t.x.compare, t.x.compareLead, `<p class="crumb"><a href="${R('stats/')}">${t.nav.stats}</a></p>`)}
<section class="sec"><div class="wrap"><noscript><p class="notice">${t.x.js}</p></noscript><form class="versus js" data-compare data-loc="${t.locale}">${pickP('a', t.x.p1, topTwo[0])}${pickP('b', t.x.p2, topTwo[1])}<label class="pick"><span>${t.x.which}</span><select name="s"><option value="all">${t.x.all}</option>${[...a.seasons].reverse().map((s) => `<option>${s.number}</option>`).join('')}</select></label></form>
<p class="legend js"><span><i class="k us"></i><a data-n="a" href="#"></a></span><span><i class="k them"></i><a data-n="b" href="#"></a></span></p><div class="compare js" data-out aria-live="polite"></div><p class="notice" data-none hidden>${t.x.noSeason}</p>${share(t.x.compare)}
<script type="application/json" id="cmp">${JSON.stringify({ rows: [t.x.games, ...cmpKeys.map((k) => t.thFull[k] ?? t.th[k]), t.thFull.fg, t.thFull.tp, t.thFull.ft], players: cmp })}</script></div></section>`,
  });

  /* ---------- matches ---------- */
  const chips = (name, opts) => `<fieldset class="chips"><legend>${name.label}</legend>${opts.map(([v, l], i) => `<label><input type="radio" name="${name.id}" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</fieldset>`;
  page('matches/', {
    title: t.matches.title, desc: t.matches.lead(n(a.all.gp, 'game'), n(a.all.w, 'win'), n(a.all.l, 'loss')),
    body: `${head(t.matches.title, t.matches.lead(n(a.all.gp, 'game'), n(a.all.w, 'win'), n(a.all.l, 'loss')))}
<section class="sec"><div class="wrap"><form class="filters js" data-filter>${chips({ id: 'season', label: t.matches.filterSeason }, [['', t.matches.all], ...[...a.seasons].reverse().map((s) => [s.number, s.number])])}${chips({ id: 'res', label: t.matches.filterResult }, [['', t.matches.all], ['w', t.matches.wins], ['l', t.matches.losses]])}<label class="pick"><span>${t.x.opp}</span><input type="search" name="q" autocomplete="off" placeholder="${t.x.oppHint}"></label><p class="count" role="status" data-count="${esc(t.matches.count('#'))}"></p></form>
${[...a.seasons].reverse().map((s) => `<div class="mgroup"><h2><a href="${R(`seasons/${s.number}/`)}">${t.season(s.number)}</a> <small>${levelName(s)}, ${s.rec.w}–${s.rec.l}</small></h2><ul class="mlist">${[...s.games].reverse().map(matchRow).join('')}</ul></div>`).join('')}<p class="none" hidden>${t.matches.none}</p></div></section>`,
  });

  /* ---------- match pages ---------- */
  a.games.forEach((g, i) => {
    const prev = a.games[i - 1]; const next = a.games[i + 1];
    const pct = (m, x) => (x ? m / x : 0);
    const row = (key, name, p) => {
      const va = p ? pct(g.team[key], g.team[p]) : g.team[key]; const vb = p ? pct(g.opp[key], g.opp[p]) : g.opp[key];
      return { name, a: va, b: vb, fa: p ? f.pct(va, 0) : f.int(va), fb: p ? f.pct(vb, 0) : f.int(vb) };
    };
    const shots = a.shots.filter((x) => x[6] === g.id);
    const odd = g.listedScore && g.listedScore.join() !== g.score.join();
    const boxCols = ['min', 'pts', 'reb', 'ast', 'stl', 'blk', 'to', 'pm'];
    const boxHead = `<tr>${th('player')}${boxCols.slice(0, 7).map((k) => th(k)).join('')}<th scope="col"><abbr title="${t.thFull.fg}">${t.th.fg}</abbr></th><th scope="col"><abbr title="${t.thFull.tp}">${t.th.tp}</abbr></th><th scope="col"><abbr title="${t.thFull.ft}">${t.th.ft}</abbr></th>${th('pm')}</tr>`;
    const boxRows = [...g.box].sort((x, y) => y.starter - x.starter || y.pts - x.pts).map((b) => `<tr><th scope="row"><span class="jno">${esc(b.no ?? '')}</span>${playerLink(nameOf(b.player))}${b.starter ? `<span class="st" title="${t.match.starter}">•<span class="vh">${t.match.starter}</span></span>` : ''}</th>${boxCols.slice(0, 7).map((k) => `<td>${b[k]}</td>`).join('')}<td>${b.fgm}/${b.fga}</td><td>${b.threePm}/${b.threePa}</td><td>${b.ftm}/${b.fta}</td><td>${f.signed(b.pm, 0)}</td></tr>`).join('');
    const title = `Horseshoe Hoopers ${g.score.join(':')} ${g.opponent.name}`;
    page(`matches/${matchSlug(g)}/`, {
      title, og: 'article',
      desc: `${title}. ${t.season(g.season)}, ${f.day(g.date)}, ${g.venue}.`,
      ld: { '@context': 'https://schema.org', '@type': 'SportsEvent', name: `Horseshoe Hoopers – ${g.opponent.name}`, startDate: g.date, sport: 'Basketball', eventStatus: 'https://schema.org/EventCompleted', location: { '@type': 'Place', name: g.venue, address: 'Kraków' }, homeTeam: { '@type': 'SportsTeam', name: g.home ? 'Horseshoe Hoopers' : g.opponent.name }, awayTeam: { '@type': 'SportsTeam', name: g.home ? g.opponent.name : 'Horseshoe Hoopers' } },
      body: `<div class="phead mhead"><div class="wrap"><p class="crumb"><a href="${R(`seasons/${g.season}/`)}">${t.season(g.season)}</a>, ${levelName(g)}${g.round ? `, ${t.round[g.round] ?? esc(g.round)}` : ''}</p><h1><span class="side">Horseshoe Hoopers</span><span class="sc">${g.score[0]}<i>:</i>${g.score[1]}</span><span class="side opp">${esc(g.opponent.name)}</span></h1><p>${badge(g)} ${f.day(g.date)}, ${f.time(g.date)}. ${esc(g.venue)}. ${g.home ? t.match.home : t.match.away}.</p><p class="links"><a href="${g.source}" rel="noopener">${t.match.source}</a>${(g.video ?? []).map((v, k) => `<a href="${esc(v)}" rel="noopener">${t.match.video}${g.video.length > 1 ? ` ${k + 1}` : ''}</a>`).join('')}${share(title)}</p>${odd ? `<p class="notice">${t.match.scoreNote(g.listedScore[1], g.score[1])}</p>` : ''}</div></div>
<section class="sec"><div class="wrap two"><div><h2>${t.match.quarters}</h2><div class="scroll"><table class="data qt"><thead><tr><th scope="col">${t.th.team}</th>${g.quarters.map((_, k) => `<th scope="col">${k + 1}</th>`).join('')}<th scope="col">${t.match.total}</th></tr></thead><tbody><tr><th scope="row">Horseshoe Hoopers</th>${g.quarters.map((q) => `<td>${q[0]}</td>`).join('')}<td><b>${g.score[0]}</b></td></tr><tr><th scope="row">${esc(g.opponent.name)}</th>${g.quarters.map((q) => `<td>${q[1]}</td>`).join('')}<td><b>${g.score[1]}</b></td></tr></tbody></table></div>
<h2>${t.match.compare}</h2><p class="legend"><span><i class="k us"></i>Horseshoe Hoopers</span><span><i class="k them"></i>${esc(g.opponent.name)}</span></p>${compareRows([row('fgm', t.thFull.fg, 'fga'), row('threePm', t.thFull.tp, 'threePa'), row('ftm', t.thFull.ft, 'fta'), row('reb', t.thFull.reb), row('ast', t.thFull.ast), row('stl', t.thFull.stl), row('blk', t.thFull.blk), row('to', t.thFull.to)])}<p class="small">${t.match.oppNote}</p></div>
<div><h2>${t.match.shots}</h2>${shots.length ? shotExplorer(t, f, shots, t.x.who, (x) => x[1], g.box.map((b) => [b.player, nameOf(b.player).name])) : `<p class="notice">${t.match.noMap}</p>`}</div></div></section>
<section class="sec mist"><div class="wrap"><h2>${t.match.box}</h2><div class="scroll" tabindex="0" role="region" aria-label="${t.match.box}"><table class="data stats"><thead>${boxHead}</thead><tbody>${boxRows}</tbody></table></div><p class="small">• ${t.match.starter}.${g.dnp.length ? ` ${t.match.dnp}: ${g.dnp.map((id) => playerLink(nameOf(id))).join(', ')}.` : ''}</p></div></section>
<nav class="pn wrap">${prev ? `<a href="${matchHref(prev)}"><small>${t.match.prev}</small>${esc(prev.opponent.name)} ${prev.score.join(':')}</a>` : '<span></span>'}${next ? `<a href="${matchHref(next)}"><small>${t.match.next}</small>${esc(next.opponent.name)} ${next.score.join(':')}</a>` : '<span></span>'}</nav>`,
    });
  });

  /* ---------- team ---------- */
  const role = (p) => latest.staff.filter((s) => s.player === p.id).map((s) => t.team[s.role] ?? s.role);
  const current = new Set(latest.roster.map((r) => r.player.id));
  page('team/', {
    title: t.team.title, desc: t.team.lead(latest.number, n(a.career.length, 'player')),
    body: `${head(t.team.title, t.team.lead(latest.number, n(a.career.length, 'player')))}
${sec(t.team.now(latest.number), `<ul class="roster">${latest.roster.map((r) => `<li><a href="${R(`players/${r.player.slug}/`)}"><span class="shoe-no" aria-hidden="true">${esc(r.info.no ?? '–')}</span><span class="rname">${esc(r.player.name)}</span><span class="rpos">${[t.pos[r.info.pos], ...role(r.player)].filter(Boolean).join(', ')}</span><span class="rst"><span><b>${f.num(avg(r, 'pts'))}</b>${t.th.pts}</span><span><b>${f.num(avg(r, 'reb'))}</b>${t.th.reb}</span><span><b>${f.num(avg(r, 'ast'))}</b>${t.th.ast}</span></span></a></li>`).join('')}</ul>`)}
${sec(t.team.before, `<ul class="past">${a.career.filter((c) => !current.has(c.player.id)).map((c) => `<li>${playerLink(c.player)}<span>${t.team.seasonsPlayed}: ${c.bySeason.map((b) => b.season).join(', ')}</span><b>${n(c.total.gp, 'game')}, ${n(c.total.pts, 'point')}</b></li>`).join('')}</ul>`, { cls: 'mist' })}`,
  });

  /* ---------- players ---------- */
  for (const c of a.career) {
    const p = c.player; const last = c.bySeason.at(-1); const infoP = last.row.info;
    const shots = a.shots.filter((x) => x[1] === p.id);
    const best = [...c.log].sort((x, y) => y.pts - x.pts || y.eff - x.eff).slice(0, 5);
    const isD = (l) => ['pts', 'reb', 'ast', 'stl', 'blk'].filter((k) => l[k] >= 10).length;
    const dd = c.log.filter((l) => isD(l) >= 2).length; const td = c.log.filter((l) => isD(l) >= 3).length;
    const solid = c.bySeason.filter((b) => b.row.gp >= 4);
    let trend = '';
    if (solid.length > 1) {
      const [x, y] = [solid[0], solid.at(-1)]; const d = avg(y.row, 'pts') - avg(x.row, 'pts');
      trend = Math.abs(d) < 0.5 ? t.player.same(x.season, y.season) : t.player[d > 0 ? 'up' : 'down'](x.season, y.season, f.num(Math.abs(d)));
    }
    const mx = Math.max(10, ...c.bySeason.map((b) => avg(b.row, 'pts'))) * 1.12;
    page(`players/${p.slug}/`, {
      title: p.name, og: 'profile',
      desc: `${p.name}, Horseshoe Hoopers: ${n(c.total.gp, 'game')}, ${n(c.total.pts, 'point')}, ${f.num(avg(c.total, 'pts'))} ${t.perGame}.`,
      body: `<div class="phead plhead"><div class="wrap"><span class="shoe-no xl" aria-hidden="true">${esc(infoP.no ?? '–')}</span><div><p class="crumb"><a href="${R('team/')}">${t.team.title}</a></p><h1>${esc(p.name)}</h1><p>${[t.pos[infoP.pos], infoP.height ? `${infoP.height} ${t.cm}` : '', ...role(p)].filter(Boolean).join(', ')}</p><p class="links"><a href="${R('compare/')}?a=${p.slug}&amp;b=${p.slug === topTwo[0] ? topTwo[1] : topTwo[0]}">${t.x.compareWith}</a>${share(p.name)}</p></div></div></div>
<section class="sec"><div class="wrap"><h2>${t.player.career}</h2><dl class="facts"><div><dt>${t.thFull.gp}</dt><dd>${c.total.gp}</dd></div><div><dt>${t.thFull.pts} ${t.perGame}</dt><dd>${f.num(avg(c.total, 'pts'))}</dd></div><div><dt>${t.thFull.reb} ${t.perGame}</dt><dd>${f.num(avg(c.total, 'reb'))}</dd></div><div><dt>${t.thFull.ast} ${t.perGame}</dt><dd>${f.num(avg(c.total, 'ast'))}</dd></div><div><dt>${t.player.dd}</dt><dd>${dd}</dd></div>${td ? `<div><dt>${t.player.td}</dt><dd>${td}</dd></div>` : ''}<div><dt>${t.player.withRecLabel}</dt><dd>${c.rec.w}–${c.rec.l}</dd></div></dl>${c.total.gp < 10 ? `<p class="notice">${t.player.few(n(c.total.gp, 'game'))}</p>` : ''}</div></section>
${sec(t.player.bySeason, `${c.bySeason.length > 1 ? `<h3>${t.player.chart}</h3>${columns(c.bySeason.map((b) => ({ v: avg(b.row, 'pts'), label: f.num(avg(b.row, 'pts')), name: b.season })), mx)}<p>${trend}</p>` : ''}${statTable(c.bySeason.map((b) => b.row), { caption: t.player.bySeason, firstTh: 'season', sortable: false, first: (r) => { const s = c.bySeason.find((b) => b.row === r).season; return `<a href="${R(`seasons/${s}/`)}">${s}</a>`; } })}`, { cls: 'mist' })}
<section class="sec"><div class="wrap two"><div><h2>${t.player.shots}</h2>${shots.length ? shotExplorer(t, f, shots, t.x.which, (x) => x[0], c.bySeason.map((b) => [b.season, t.season(b.season)]).reverse()) : `<p>${t.player.noTracked}</p>`}</div><div><h2>${t.player.highs}</h2><ul class="mlist">${best.map((l) => `<li class="mrow"><a href="${matchHref(l.game)}">${badge(l.game)}<span class="mdate">${f.dayShort(l.game.date)}</span><span class="mopp">${esc(l.game.opponent.name)}<small>${t.th.reb} ${l.reb}, ${t.th.ast} ${l.ast}, ${t.th.stl} ${l.stl}</small></span><span class="mscore">${l.pts} <small>${t.th.pts}</small></span></a></li>`).join('')}</ul>
<details><summary>${t.player.log} (${c.log.length})</summary><div class="scroll"><table class="data stats"><thead><tr><th scope="col">${t.th.date}</th><th scope="col">${t.th.opp}</th>${['min', 'pts', 'reb', 'ast', 'stl', 'blk'].map((k) => th(k)).join('')}</tr></thead><tbody>${[...c.log].reverse().map((l) => `<tr><th scope="row">${f.dayShort(l.game.date)}</th><td class="tl"><a href="${matchHref(l.game)}">${esc(l.game.opponent.name)}</a></td>${['min', 'pts', 'reb', 'ast', 'stl', 'blk'].map((k) => `<td>${l[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
<p class="links"><a href="${playerSource(p.id)}" rel="noopener">${t.player.source}</a></p></div></div></section>`,
    });
  }

  /* ---------- stats ---------- */
  const careerRows = byAvg(a.career.map((c) => ({ ...c.total, player: c.player, sort: c.player.name })));
  const first = (r) => playerLink(r.player);
  const teamRows = [...a.seasons].reverse().map((s) => ({ ...s.totals, gp: s.rec.gp, min: 0, eff: 0, s }));
  const tcols = ['pts', 'reb', 'ast', 'stl', 'blk', 'to', 'fg', 'tp', 'ft'];
  page('stats/', {
    title: t.stats.title, desc: `${t.stats.title} Horseshoe Hoopers: ${n(a.career.length, 'player')}, ${n(a.seasons.length, 'season')}, ${n(a.all.gp, 'game')}.`,
    body: `${head(t.stats.title, t.stats.lead + ` <a href="${R('compare/')}">${t.x.compare}</a>`)}
<section class="sec"><div class="wrap"><form class="filters js" data-stats>${chips({ id: 'season', label: t.th.season }, [...[...a.seasons].reverse().map((s) => [s.number, s.number]), ['all', t.matches.all]])}${chips({ id: 'mode', label: t.stats.mode }, [['a', t.stats.avg], ['t', t.stats.tot]])}</form>
${[...a.seasons].reverse().map((s) => `<div data-panel="${s.number}"><h2>${t.season(s.number)} <small>${levelName(s)}, ${s.rec.w}–${s.rec.l}</small></h2>${statTable(rosterRows(s), { first, firstTh: 'player', caption: t.season(s.number) })}</div>`).join('')}<div data-panel="all"><h2>${t.allSeasons}</h2>${statTable(careerRows, { first, firstTh: 'player', caption: t.allSeasons })}</div><p class="small">${t.stats.legend}</p></div></section>
${sec(t.stats.teamTitle, `<div class="scroll" tabindex="0" role="region" aria-label="${t.stats.teamTitle}"><table class="data stats"><thead><tr>${th('season')}<th scope="col">${t.th.w}–${t.th.l}</th>${tcols.map((k) => th(k)).join('')}</tr></thead><tbody>${teamRows.map((r) => `<tr><th scope="row"><a href="${R(`seasons/${r.s.number}/`)}">${r.s.number}</a></th><td>${r.s.rec.w}–${r.s.rec.l}</td>${tcols.map((k) => `<td>${['fg', 'tp', 'ft'].includes(k) ? f.pct(r[k], 0) : f.num(k === 'pts' ? r.s.pf / r.gp : avg(r, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, { cls: 'mist', lead: t.perGame[0].toUpperCase() + t.perGame.slice(1) + '.' })}
<section class="sec"><div class="wrap two"><div><h2>${t.stats.zones}</h2>${shotExplorer(t, f, a.shots, t.x.which, (x) => x[0], [...a.seasons].reverse().map((s) => [s.number, t.season(s.number)]))}</div><div><h2>${t.stats.h2h}</h2><p>${t.stats.h2hLead}</p><div class="scroll"><table class="data"><thead><tr><th scope="col">${t.th.opp}</th>${th('w')}${th('l')}<th scope="col">${t.th.diff}</th></tr></thead><tbody>${a.h2h.filter((h) => h.gp > 1).map((h) => `<tr><th scope="row">${esc(h.name)}</th><td>${h.w}</td><td>${h.l}</td><td>${f.signed(h.pf - h.pa, 0)}</td></tr>`).join('')}</tbody></table></div></div></div></section>`,
  });

  /* ---------- seasons ---------- */
  const ftR = a.seasons.map((s) => s.factors.us.ft);
  const lvl = (k) => { const g = a.seasons.filter((s) => s.level === k); const w = g.reduce((x, s) => x + s.rec.w, 0); const tot = g.reduce((x, s) => x + s.rec.gp, 0); return [w, tot]; };
  const levels = new Set(a.seasons.map((s) => s.level));
  const findings = [
    levels.has(3) && levels.has(4) && t.find.level(...lvl(3), ...lvl(4)),
    ctx.claims.limestone && t.find.limestone,
    t.find.close(a.all.close.w, a.all.close.l),
    ctx.claims.ast && t.find.ast,
    Math.max(...ftR) < 0.62 && t.find.ft(f.pct(Math.min(...ftR), 0), f.pct(Math.max(...ftR), 0)),
  ].filter(Boolean);
  const titleOf = (s) => (ctx.titleOk(s) && t.titles[s.number]) || `${n(s.rec.w, 'win')}, ${n(s.rec.l, 'loss')}`;
  page('seasons/', {
    title: t.seasons.title, desc: t.seasons.lead,
    body: `${head(t.seasons.title, t.seasons.lead)}
<section class="sec"><div class="wrap"><ol class="slist" reversed>${[...a.seasons].reverse().map((s) => `<li><a href="${R(`seasons/${s.number}/`)}"><span class="shoe-no" aria-hidden="true">${s.number}</span><span class="stitle"><small>${t.season(s.number)}, ${f.month(s.games[0].date)}</small>${titleOf(s)}</span><span class="sinfo">${levelName(s)}<small>${levelText(s)}</small></span><b>${s.rec.w}–${s.rec.l}</b></a></li>`).join('')}</ol></div></section>
${sec(t.seasons.findings, `<ul class="find">${findings.map((x) => `<li>${x}</li>`).join('')}</ul>`, { cls: 'night' })}
${sec(t.storyN(n(a.all.gp, 'game')), marginChart(t, f, a, R, matchHref), { lead: t.storyLead })}
<section class="sec mist"><div class="wrap"><h2>${t.seasons.scoring}</h2>${scoringChart(t, f, a, R)}<h2>${t.seasons.compare}</h2><div class="scroll" tabindex="0" role="region" aria-label="${t.seasons.compare}"><table class="data"><thead><tr>${th('season')}<th scope="col">${t.th.league}</th>${th('w')}${th('l')}<th scope="col">${t.th.pf}</th><th scope="col">${t.th.pa}</th><th scope="col">${t.th.diff}</th><th scope="col">${t.th.place}</th></tr></thead><tbody>${a.seasons.map((s) => `<tr><th scope="row"><a href="${R(`seasons/${s.number}/`)}">${s.number}</a></th><td class="tl">${levelName(s)}</td><td>${s.rec.w}</td><td>${s.rec.l}</td><td>${f.num(s.pf / s.rec.gp)}</td><td>${f.num(s.pa / s.rec.gp)}</td><td>${f.signed((s.pf - s.pa) / s.rec.gp)}</td><td>${s.standing ? `${s.standing.rank}/${s.table.length}` : '–'}</td></tr>`).join('')}</tbody></table></div></div></section>
${sec(t.recordsTitle, `<div class="records">${['mostPts', 'bestWin', 'fewestAllowed', 'worstLoss'].map((k) => { const g = a.records[k]; const v = { mostPts: g.score[0], fewestAllowed: g.score[1] }[k] ?? f.signed(g.margin, 0); return `<div><b class="rnum">${v}</b><div><h3>${t.teamRecords[k]}</h3><p><a href="${matchHref(g)}">${esc(g.opponent.name)} ${g.score.join(':')}</a>, ${t.season(g.season).toLowerCase()}</p></div></div>`; }).join('')}<div><b class="rnum">${a.all.streak.W}</b><div><h3>${t.teamRecords.streak}</h3><p>${t.season(a.seasons.find((s) => s.streak.W === a.all.streak.W)?.number ?? '').toLowerCase()}</p></div></div></div>`)}`,
  });

  const fmtTrait = (x, v) => (['efg', 'tp', 'ft', 'orb'].includes(x.key) ? f.pct(v, 0) : f.num(v));
  a.seasons.forEach((s, i) => {
    const prev = a.seasons[i - 1]; const next = a.seasons[i + 1];
    const g = s.rec.gp; const per = (v) => v / g;
    const done = s.status === 'Closed' || !ctx.nextGame;
    const text = [];
    if (s.standing) text.push(t.s.place(s.standing.rank, s.table.length, s.league, s.level, s.levels));
    text.push(t.s.pts(f.num(per(s.pf)), f.num(per(s.pa)), f.signed(per(s.pf - s.pa))));
    if (prev) text.push(t.s.vsPrev(prev.number, f.signed(per(s.pf) - prev.pf / prev.rec.gp), f.signed(per(s.pa) - prev.pa / prev.rec.gp)));
    const po = s.playoffs.at(-1);
    if (po) text.push(po.won ? t.s.poWin(t.round[po.round] ?? po.round, po.opponent.name, po.score.join(':')) : t.s.po(t.round[po.round] ?? po.round, po.opponent.name, po.score.join(':'), -po.margin));
    else if (done) text.push(t.s.noPo);
    if (s.streak.W >= 3) text.push(t.s.streakW(s.streak.W));
    if (s.streak.L >= 3) text.push(t.s.streakL(s.streak.L));
    if (s.close.gp) text.push(t.s.close(s.close.w, s.close.l));
    if (prev) {
      const up = s.roster.filter((r) => r.gp >= s.need).map((r) => { const o = prev.roster.find((x) => x.player.id === r.player.id); return o && o.gp >= prev.need ? { r, o, d: avg(r, 'pts') - avg(o, 'pts') } : null; }).filter(Boolean).sort((x, y) => y.d - x.d)[0];
      if (up && up.d >= 1) text.push(t.s.rise(playerLink(up.r.player), f.num(avg(up.r, 'pts')), f.num(avg(up.o, 'pts')), prev.number));
    }
    text.push(t.s.share(f.pct(s.topShare, 0)));
    if (next && next.level !== s.level) text.push(t.s.move[next.level < s.level ? 'up' : 'down'](next.number, next.league));
    const traits = (list, empty) => (list.length ? `<ul class="traits">${list.map((x) => `<li><span>${t.trait[x.key]}</span><b>${t.s.usVs(fmtTrait(x, x.us), fmtTrait(x, x.opp))}</b></li>`).join('')}</ul>` : `<p>${empty}</p>`);
    page(`seasons/${s.number}/`, {
      title: `${t.season(s.number)}: ${titleOf(s)}`, desc: `${t.season(s.number)}, ${s.league}. ${n(s.rec.w, 'win')}, ${n(s.rec.l, 'loss')}. ${titleOf(s)}.`,
      body: `<div class="phead shd"><div class="wrap"><div><p class="crumb"><a href="${R('seasons/')}">${t.seasons.title}</a></p><h1><small>${t.season(s.number)}</small>${titleOf(s)}</h1><p>${[s.league, levelText(s)].filter(Boolean).join(', ')}. ${f.day(s.games[0].date)} – ${f.day(s.games.at(-1).date)}</p></div><p class="rec"><b>${s.rec.w}–${s.rec.l}</b></p></div></div>
<section class="sec"><div class="wrap two"><div><h2>${t.s.story}</h2><ul class="story">${text.map((x) => `<li>${x}</li>`).join('')}</ul><p class="notice">${t.s.small(n(g, 'game'))}</p></div><div><h2>${t.s.plus}</h2>${traits(s.strengths, t.s.noPlus)}<h2>${t.s.minus}</h2>${traits(s.weaknesses, t.s.noMinus)}<p class="small">${t.s.traitNote}</p><h2>${t.s.quarters}</h2>${quarterBars(t, f, s.quarters)}</div></div></section>
${sec(t.s.leaders, leaderList(s), { cls: 'mist' })}
<section class="sec"><div class="wrap two"><div><h2>${t.s.games}</h2><ul class="mlist">${s.games.map(matchRow).join('')}</ul></div><div><h2>${t.s.shots}</h2>${shotExplorer(t, f, s.shots, t.x.who, (x) => x[1], rosterRows(s).map((r) => [r.player.id, r.player.name]))}</div></div></section>
${sec(t.s.players, `${statTable(rosterRows(s), { first, firstTh: 'player', caption: t.s.players })}<p class="small">${t.stats.legend}</p>`, { cls: 'mist', lead: t.perGame[0].toUpperCase() + t.perGame.slice(1) + '.' })}
${sec(t.s.table, `<div class="scroll" tabindex="0" role="region" aria-label="${t.s.table}"><table class="data"><thead><tr><th scope="col">${t.th.place}</th><th scope="col">${t.th.team}</th><th scope="col">${t.s.group}</th>${th('w')}${th('l')}<th scope="col">${t.th.pf}</th><th scope="col">${t.th.pa}</th><th scope="col">${t.th.diff}</th></tr></thead><tbody>${s.table.map((r) => `<tr${r.us ? ' class="me"' : ''}><td>${r.rank}</td><th scope="row">${esc(r.team)}</th><td class="tl">${esc(r.group)}</td><td>${r.w}</td><td>${r.l}</td><td>${r.pf}</td><td>${r.pa}</td><td>${f.signed(r.pf - r.pa, 0)}</td></tr>`).join('')}</tbody></table></div>`, { lead: s.league })}
<nav class="pn wrap">${prev ? `<a href="${R(`seasons/${prev.number}/`)}"><small>${t.s.prev}</small>${t.season(prev.number)}</a>` : '<span></span>'}${next ? `<a href="${R(`seasons/${next.number}/`)}"><small>${t.s.next}</small>${t.season(next.number)}</a>` : '<span></span>'}</nav>`,
    });
  });

  /* ---------- about ---------- */
  const manager = latest.staff.find((s) => s.role === 'Manager')?.name;
  const contacts = Object.entries(info.contacts).filter(([, v]) => v);
  const D = report.discrepancies; const known = new Set(['score-sources', 'opp-player-points', 'opp-box', 'record', 'shots']);
  const shotSeasons = [...new Set(D.filter((d) => d.type === 'shots').map((d) => d.season))];
  const shotTxt = shotSeasons.map((k) => { const s = a.seasons.find((x) => x.number === k); return `${t.season(k).toLowerCase()} — ${ds.shots.filter((x) => x[0] === k).length} / ${s.totals.fga}`; }).join('; ');
  const oddGames = a.games.filter((g) => g.listedScore && g.listedScore.join() !== g.score.join());
  const other = D.filter((d) => !known.has(d.type)).length;
  const fact = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '');
  page('about/', {
    title: t.about.title, desc: t.about.lead,
    body: `${head(t.about.title, t.about.lead)}
<section class="sec"><div class="wrap two"><div id="join"><h2>${t.about.join}</h2>${manager ? `<p>${t.about.joinText(esc(manager))}</p>` : ''}${contacts.length ? `<ul class="contacts">${contacts.map(([k, v]) => `<li><a href="${esc(k === 'email' ? `mailto:${v}` : v)}">${esc(k === 'email' ? v : k[0].toUpperCase() + k.slice(1))}</a></li>`).join('')}</ul>` : `<p class="notice">${t.about.noContacts}</p>`}<div class="nextbox">${nextUp()}${eventList}${calendar}<p>${t.about.find}</p><a class="btn" href="${ds.meta.source}" rel="noopener">${t.about.leaguePage}</a></div></div>
<div><h2>${t.about.facts}</h2><dl class="flist">${fact(t.about.name, 'Horseshoe Hoopers (HOR)')}${fact(t.about.city, esc(info.city[t.code]))}${fact(t.about.league, `Liga MBA, ${latest.league}`)}${fact(t.about.since, f.day(a.games[0].date))}${fact(t.about.kit, ctx.kitOk ? t.about.kitV : '')}${fact(t.about.manager, esc(manager))}${fact(t.about.halls, esc(lastGame.venue))}</dl><img class="crest" src="%A%assets/crest.webp" width="300" height="300" alt="${t.about.crest}" loading="lazy"></div></div></section>
<section class="sec mist" id="data"><div class="wrap two"><div><h2>${t.about.data}</h2><p>${t.about.dataText(f.day(ds.meta.retrievedTo))}</p><p>${t.about.checks(f.int(report.checks), D.length)}</p><h2>${t.about.missing}</h2><p>${t.about.missingText}</p></div><div><h2>${t.about.discr}</h2><ul class="story">${oddGames.map((g) => `<li>${t.about.dScore(`<a href="${matchHref(g)}">${esc(g.opponent.name)}</a>`, g.score.join(':'), g.listedScore.join(':'))}</li>`).join('')}${shotTxt ? `<li>${t.about.dShots(shotTxt)}</li>` : ''}${[...a.badMaps].map((id) => { const g = a.games.find((x) => x.id === id); return `<li>${t.about.dMap(g.season, `<a href="${matchHref(g)}">${esc(g.opponent.name)}</a>`)}</li>`; }).join('')}${other ? `<li>${t.about.dOther(other)}</li>` : ''}</ul></div></div></section>`,
  });

  ctx.search[t.code] = [
    ...['news', 'matches', 'team', 'stats', 'seasons', 'about', 'compare'].map((k) => [t.nav[k] ?? t.x[k], t.x.kPage, `${k}/`]),
    ...a.career.map((c) => [c.player.name, `${t.x.kPlayer}, ${n(c.total.gp, 'game')}`, `players/${c.player.slug}/`]),
    ...[...a.seasons].reverse().map((s) => [`${t.season(s.number)}: ${titleOf(s)}`, `${t.x.kSeason}, ${s.rec.w}–${s.rec.l}`, `seasons/${s.number}/`]),
    ...ctx.posts.map((x) => [x.title, t.x.kNews, `news/${x.id}/`]),
    ...[...a.games].reverse().map((g) => [`${g.opponent.name} ${g.score.join(':')}`, `${t.x.kMatch}, ${f.dayShort(g.date)}`, `matches/${matchSlug(g)}/`]),
  ];

  if (t.dir === '') {
    // Hosts serve 404.html from any depth, so its links are absolute.
    page('404.html', { title: t.e404.title, desc: t.e404.text, body: `${head(t.e404.title, t.e404.text)}<section class="sec"><div class="wrap"><a class="btn" href="${R('')}">${t.e404.btn}</a></div></section>` });
    const p = out.at(-1); const root = siteUrl ? new URL(siteUrl).pathname.replace(/\/$/, '') : ''; p.html = p.html.replaceAll('"../', '"/').replaceAll('data-root="./"', 'data-root="/"').replace('"./manifest', '"/manifest').replaceAll('/404.html"', '/"').replace(/(href|src)="\/(?!\/)/g, `$1="${root}/`); p.noindex = true;
  }
  return out;
}
