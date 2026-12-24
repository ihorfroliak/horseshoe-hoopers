import { foldShot, zoneOf } from '../scripts/analyse.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = (v) => Math.round(v * 10) / 10;

export function formatters(t) {
  const num = (v, d = 1) => (v == null || Number.isNaN(v) ? '–' : v.toLocaleString(t.locale, { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−'));
  const date = (iso, o) => new Intl.DateTimeFormat(t.locale, { timeZone: 'Europe/Warsaw', ...o }).format(new Date(iso));
  return {
    num,
    int: (v) => num(v, 0),
    signed: (v, d = 1) => (v > 0 ? '+' : '') + num(v, d),
    pct: (v, d = 1) => (v == null || Number.isNaN(v) ? '–' : `${num(v * 100, d)}%`),
    day: (iso) => date(iso, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\sр\.$/, ''),
    month: (iso) => date(iso, { month: 'long', year: 'numeric' }).replace(/\sр\.$/, ''),
    short: (iso) => date(iso, { day: 'numeric', month: 'short' }),
    dayShort: (iso) => date(iso, { day: '2-digit', month: '2-digit', year: 'numeric' }),
    time: (iso) => date(iso, { weekday: 'long', hour: '2-digit', minute: '2-digit' }),
  };
}

// The mark: a horseshoe, open end up, catching a basketball.
export const mark = (cls = 'mark') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><path class="mk-shoe" d="M15 5C5 24 7 56 32 56S59 24 49 5" fill="none" stroke-width="12"/><g class="mk-nail"><circle cx="13" cy="17" r="1.7"/><circle cx="12.6" cy="29" r="1.7"/><circle cx="16.5" cy="41" r="1.7"/><circle cx="51" cy="17" r="1.7"/><circle cx="51.4" cy="29" r="1.7"/><circle cx="47.5" cy="41" r="1.7"/></g><g class="mk-ball" fill="none" stroke-width="2"><circle cx="32" cy="24" r="11"/><path d="M21 24h22M32 13v22M24.3 16.2c4.6 4.4 4.6 11.2 0 15.6M39.7 16.2c-4.6 4.4-4.6 11.2 0 15.6"/></g></svg>`;

/* ---------- court ---------- */
const lines = `<path d="M50.5 0V58H99.5V0M57 58a18 18 0 0 0 36 0M66 12H84"/><circle cx="75" cy="15.750" r="2.3"/>`;
const arc = 'M9 0V29.9A67.5 67.5 0 0 0 141 29.9V0';
const toSvg = (x, y) => { const [mx, my] = foldShot(x, y); return [r1(75 + mx * 10), r1(my * 10)]; };
const dots = (list) => list.map((s) => { const [x, y] = toSvg(s[2], s[3]); return `M${x} ${y}h0`; }).join('');

export function shotMap(t, shots) {
  const near = shots.filter((s) => toSvg(s[2], s[3])[1] <= 138);
  const made = near.filter((s) => s[5]);
  const miss = near.filter((s) => !s[5]);
  const dense = near.length > 250 ? ' dense' : '';
  return `<div class="shotmap${dense}"><svg viewBox="0 0 150 116" role="img" aria-label="${esc(t.shot.label(shots.filter((s) => s[5]).length, shots.length))}">
<g class="court-lines">${lines}<path d="${arc}"/></g><path class="miss" d="${dots(miss)}"/><path class="made" d="${dots(made)}"/></svg>
<p class="legend"><span><i class="k made"></i>${t.shot.made}</span><span><i class="k miss"></i>${t.shot.miss}</span><span class="note">${t.shot.note}</span></p></div>`;
}

export function zoneTable(t, f, shots) {
  const z = Object.fromEntries(['rim', 'mid', 'corner3', 'arc3'].map((k) => [k, [0, 0]]));
  for (const s of shots) { const k = z[zoneOf(s[2], s[3], s[4])]; k[1]++; k[0] += s[5]; }
  return `<div class="scroll"><table class="data"><thead><tr><th scope="col">${t.th.zone}</th><th scope="col">${t.th.made}</th><th scope="col">${t.th.attempts}</th><th scope="col">${t.th.pct}</th></tr></thead><tbody>${Object.entries(z).map(([k, [m, a]]) => `<tr><th scope="row">${t.zones[k]}</th><td>${f.int(m)}</td><td>${f.int(a)}</td><td>${a ? f.pct(m / a, 0) : '–'}</td></tr>`).join('')}</tbody></table></div>`;
}

/** Hero court: the three-point line is a horseshoe and its nails are seasons. */
export function heroCourt(t, f, a, href) {
  const n = a.seasons.length;
  // Shoe centre line. Its outer edge follows the real three-point arc, so threes land just outside the iron.
  const rad = 60.5; const cy = 15.75; const side = 14;
  const bend = rad * Math.PI; const total = 2 * side + bend;
  const at = (d) => {
    if (d < side) return [75 - rad, cy - side + d];
    if (d > side + bend) return [75 + rad, cy - (d - side - bend)];
    const th = Math.PI - (d - side) / rad;
    return [75 + rad * Math.cos(th), cy + rad * Math.sin(th)];
  };
  const shoe = `M${75 - rad} ${cy - side}V${cy}A${rad} ${rad} 0 0 0 ${75 + rad} ${cy}V${cy - side}`;
  const threes = (s) => s.shots.filter((x) => x[4] === 3 && x[5]);
  const groups = a.seasons.map((s) => `<path class="three" data-s="${s.number}" d="${dots(threes(s).filter((x) => toSvg(x[2], x[3])[1] < 118))}"/>`).join('');
  const nails = a.seasons.map((s, i) => {
    const [x, y] = at(total * (0.06 + (0.88 * i) / (n - 1)));
    return `<a href="${href(`seasons/${s.number}/`)}" class="nail" data-s="${s.number}" data-big="${s.totals.threePm}" data-l1="${esc(t.n(s.totals.threePm, 'three').replace(/^\S+\s/, ''))}" data-l2="${esc(`${t.season(s.number)}. ${t.hero.one(s.rec.w, s.rec.l)}`)}" aria-label="${esc(`${t.season(s.number)}. ${t.hero.one(s.rec.w, s.rec.l)}. ${t.n(s.totals.threePm, 'three')}`)}"><circle class="hit" cx="${r1(x)}" cy="${r1(y)}" r="7.5"/><circle class="head" cx="${r1(x)}" cy="${r1(y)}" r="4.6"/><text x="${r1(x)}" y="${r1(y + 1.6)}">${s.number}</text></a>`;
  }).join('');
  const all = a.seasons.reduce((k, s) => k + s.totals.threePm, 0);
  return `<figure class="hero-court" data-hero><div class="court-wrap"><svg viewBox="0 0 150 116" role="group" aria-label="${esc(t.hero.map)}">
<g class="court-lines">${lines}</g><g class="threes" aria-hidden="true">${groups}</g><path class="shoe" d="${shoe}"/><path class="fuller" d="${shoe}"/>${nails}</svg>
<div class="readout" aria-hidden="true"><b data-big>${all}</b><span data-l1>${t.n(all, 'three').replace(/^\S+\s/, '')}</span><span data-l2>${t.hero.all(t.n(a.all.gp, 'game'))}</span></div></div>
<figcaption>${t.hero.caption}</figcaption></figure>`;
}

/* ---------- charts ---------- */
const topRound = (x, y, w, h, r) => { r = Math.min(r, w / 2, h); return `M${r1(x)} ${r1(y + h)}V${r1(y + r)}q0 ${-r} ${r} ${-r}h${r1(w - 2 * r)}q${r} 0 ${r} ${r}V${r1(y + h)}z`; };
const botRound = (x, y, w, h, r) => { r = Math.min(r, w / 2, h); return `M${r1(x)} ${r1(y)}V${r1(y + h - r)}q0 ${r} ${r} ${r}h${r1(w - 2 * r)}q${r} 0 ${r} ${-r}V${r1(y)}z`; };

/** One diverging bar per game, grouped by season. */
export function marginChart(t, f, a, href, matchHref) {
  const W = 1000; const H = 300; const mid = 150; const gap = 14; const left = 34;
  const max = 60; const n = a.games.length;
  const step = (W - left - gap * (a.seasons.length - 1)) / n;
  const y = (v) => mid - (v / max) * 125;
  let x = left; let bars = ''; let labels = '';
  for (const s of a.seasons) {
    const x0 = x;
    for (const g of s.games) {
      const h = Math.max(2, (Math.abs(g.margin) / max) * 125);
      const w = step - 2;
      bars += `<a href="${matchHref(g)}" tabindex="-1" data-tip="${esc(`${f.signed(g.margin, 0)}|${t.season(s.number)}, ${f.day(g.date)}|${g.opponent.name} ${g.score.join(':')}`)}"><rect class="hitbox" x="${r1(x - 1)}" y="10" width="${r1(step)}" height="280"/><path class="${g.won ? 'us' : 'them'}" d="${g.won ? topRound(x, mid - h, w, h, 3) : botRound(x, mid, w, h, 3)}"/></a>`;
      x += step;
    }
    labels += `<div style="left:${r1(((x0 + x) / 2 / W) * 100)}%"><a href="${href(`seasons/${s.number}/`)}" aria-label="${esc(`${t.season(s.number)}, ${s.rec.w}–${s.rec.l}`)}"><b>${s.number}</b><span>${s.rec.w}–${s.rec.l}</span></a></div>`;
    x += gap;
  }
  const grid = [50, 25, 0, -25, -50].map((v) => `<line x1="${left}" x2="${W}" y1="${y(v)}" y2="${y(v)}"${v ? '' : ' class="zero"'}/>`).join('');
  const ticks = [50, 25, 0, -25, -50].map((v) => `<span style="top:${r1((y(v) / H) * 100)}%">${f.signed(v, 0)}</span>`).join('');
  return `<figure class="chart margin-chart"><div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(t.chartMargin)}"><g class="grid">${grid}</g>${bars}</svg><div class="yticks" aria-hidden="true">${ticks}</div></div><div class="xlabels">${labels}</div>
<p class="legend"><span><i class="k us"></i>${t.win}</span><span><i class="k them"></i>${t.loss}</span></p></figure>`;
}

/** Paired columns, own points against the opponents', one pair per season. */
export function scoringChart(t, f, a, href) {
  const max = 100;
  const cols = a.seasons.map((s) => {
    const u = s.pf / s.rec.gp; const o = s.pa / s.rec.gp;
    return `<a class="pair" href="${href(`seasons/${s.number}/`)}" data-tip="${esc(`${f.num(u)} : ${f.num(o)}|${t.season(s.number)}|${t.seasons.us} : ${t.seasons.them}`)}" aria-label="${esc(`${t.season(s.number)}. ${t.seasons.us} ${f.num(u)}, ${t.seasons.them} ${f.num(o)}`)}"><span class="bars"><i class="us" style="height:${r1((u / max) * 100)}%"></i><i class="them" style="height:${r1((o / max) * 100)}%"></i></span><b>${s.number}</b></a>`;
  }).join('');
  return `<figure class="chart"><div class="cols"><div class="gridl" aria-hidden="true">${[100, 75, 50, 25, 0].map((v) => `<span style="bottom:${v}%"><em>${v}</em></span>`).join('')}</div>${cols}</div><p class="legend"><span><i class="k us"></i>${t.seasons.us}</span><span><i class="k them"></i>${t.seasons.them}</span></p></figure>`;
}

/** Single-series columns with the value on each cap (few points). */
export function columns(items, max) {
  return `<div class="cols single">${items.map((i) => `<div class="pair" ><span class="bars"><i class="us" style="height:${r1((i.v / max) * 100)}%"><em>${i.label}</em></i></span><b>${esc(i.name)}</b></div>`).join('')}</div>`;
}

export function quarterBars(t, f, quarters) {
  const m = Math.max(20, ...quarters.map(([u, o]) => Math.abs(u - o)));
  return `<div class="qbars">${quarters.map(([u, o], i) => { const d = u - o; const w = r1((Math.abs(d) / m) * 50); return `<div><span>${t.s.q(i + 1)}</span><span class="track"><i class="${d >= 0 ? 'us' : 'them'}" style="width:${w}%;${d >= 0 ? 'left:50%' : `right:50%`}"></i></span><b>${f.signed(d, 0)}</b></div>`; }).join('')}</div>`;
}

export function compareRows(rows) {
  return `<div class="compare">${rows.map((r) => { const s = r.a + r.b || 1; return `<div class="crow"><b>${r.fa}</b><span class="cname">${r.name}</span><b>${r.fb}</b><span class="cbar" aria-hidden="true"><i class="us" style="flex:${r1((r.a / s) * 100)}"></i><i class="them" style="flex:${r1((r.b / s) * 100)}"></i></span></div>`; }).join('')}</div>`;
}

/** Shot map and zone table that can be narrowed to one player or season. Without JavaScript it shows everything. */
export function shotExplorer(t, f, shots, label, keyOf, options) {
  const full = shotMap(t, shots) + zoneTable(t, f, shots);
  const opts = options.filter(([k]) => shots.some((s) => String(keyOf(s)) === String(k)));
  if (opts.length < 2) return full;
  const zones = ['rim', 'mid', 'corner3', 'arc3'];
  const data = {};
  for (const [k] of opts) {
    const mine = shots.filter((s) => String(keyOf(s)) === String(k));
    const near = mine.filter((s) => toSvg(s[2], s[3])[1] <= 138);
    data[k] = { m: dots(near.filter((s) => s[5])), x: dots(near.filter((s) => !s[5])), z: zones.map((z) => { const q = mine.filter((s) => zoneOf(s[2], s[3], s[4]) === z); return [q.filter((s) => s[5]).length, q.length]; }) };
  }
  return `<div class="explorer" data-explorer data-label="${esc(t.shot.label('#m', '#a'))}"><label class="pick js"><span>${label}</span><select><option value="">${t.x.all}</option>${opts.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('')}</select></label><p class="vh" role="status"></p>${full}<script type="application/json">${JSON.stringify(data)}</script></div>`;
}

const I = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', matches: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', team: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500', stats: 'M5 20v-7M12 20V5M19 20v-11', news: 'M4 5h13v15H4zM17 9h3v9a2 2 0 0 1-3 0M8 9h5M8 13h5M8 16h5', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21', share: 'M12 15V4M8 7.500 12 3.500l4 4M5 12v8h14v-8',
};
export const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${I[k]}"/></svg>`;

/** Plain text written by the team: paragraphs and links, nothing else. */
export const prose = (text) => text.split(/\n{2,}/).filter(Boolean).map((p) => `<p>${esc(p).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" rel="noopener nofollow">${u.replace(/^https:\/\/(www\.)?/, '')}</a>`).replace(/\n/g, '<br>')}</p>`).join('');
