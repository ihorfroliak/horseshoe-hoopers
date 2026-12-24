// Reconciles the dataset with itself and with the totals the league publishes.
// "errors" mean the data must not be published; "discrepancies" are differences
// in the league's own figures that are reported and shown, not hidden.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA } from './config.mjs';

const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

export function validate(ds, previous = null) {
  const errors = [];
  const discrepancies = [];
  let checks = 0;
  const must = (ok, msg) => { checks++; if (!ok) errors.push(msg); };
  const note = (ok, type, where, msg) => { checks++; if (!ok) discrepancies.push({ type, ...where, msg }); };

  must(/horseshoe hoopers/i.test(ds.team.name ?? ''), `unexpected team name "${ds.team.name}"`);
  must(ds.seasons.length > 0, 'no seasons');
  must(ds.games.length > 0, 'no games');
  must(new Set(ds.games.map((g) => g.id)).size === ds.games.length, 'duplicate game ids');
  const names = new Map(ds.players.map((p) => [p.id, p.name]));
  must(ds.players.every((p) => p.name && p.slug), 'player without a name');

  for (const g of ds.games) {
    const at = { season: g.season, game: g.id };
    const label = `S${g.season} ${g.date.slice(0, 10)} vs ${g.opponent.name}`;
    must(!Number.isNaN(Date.parse(g.date)), `${label}: bad date`);
    must(!!g.opponent.name, `${label}: opponent has no name`);
    if (g.status !== 'final') continue;
    must(g.score.every((x) => Number.isInteger(x) && x >= 0 && x < 250), `${label}: bad score ${g.score}`);
    must(g.box.every((p) => names.has(p.player)), `${label}: unknown player in box score`);
    must(g.box.every((p) => p.fgm <= p.fga && p.threePm <= p.threePa && p.ftm <= p.fta && p.threePm <= p.fgm), `${label}: makes exceed attempts`);
    note(g.box.length > 0, 'no-box', at, `${label}: no box score`);
    note(g.score[0] !== g.score[1], 'tie', at, `${label}: tied final score`);
    if (g.listedScore) note(g.listedScore.join() === g.score.join(), 'score-sources', at, `${label}: schedule says ${g.score.join(':')}, team log says ${g.listedScore.join(':')}`);
    if (g.box.length) {
      const pts = sum(g.box, (p) => p.pts);
      note(pts === g.score[0], 'player-points', at, `${label}: players' points ${pts}, team score ${g.score[0]}`);
      note(g.oppPlayerPts === g.score[1], 'opp-player-points', at, `${label}: opponents' player points ${g.oppPlayerPts}, their score ${g.score[1]}`);
      note(g.team.pts === g.score[0], 'team-box', at, `${label}: team box ${g.team.pts}, score ${g.score[0]}`);
      note(g.opp.pts === g.score[1], 'opp-box', at, `${label}: opponent box ${g.opp.pts}, score ${g.score[1]}`);
      const bad = g.box.filter((p) => 2 * (p.fgm - p.threePm) + 3 * p.threePm + p.ftm !== p.pts);
      note(!bad.length, 'shot-math', at, `${label}: points do not equal made shots for ${bad.map((p) => names.get(p.player)).join(', ')}`);
      for (const k of ['ast', 'stl', 'blk', 'fga', 'threePa', 'fta']) {
        const t = sum(g.box, (p) => p[k]);
        note(t === g.team[k], 'team-sum', at, `${label}: players' ${k} ${t}, team ${g.team[k]}`);
      }
      const reb = sum(g.box, (p) => p.reb) + g.team.teamOreb + g.team.teamDreb;
      note(reb === g.team.reb, 'rebounds', at, `${label}: player plus team rebounds ${reb}, team total ${g.team.reb}`);
      const min = sum(g.box, (p) => p.min);
      note(min >= 225 && min <= 300, 'minutes', at, `${label}: players' minutes add up to ${min} (240 expected)`);
    }
    if (g.quarters.length) {
      const q = [sum(g.quarters, (x) => x[0]), sum(g.quarters, (x) => x[1])];
      note(q.join() === g.score.join(), 'quarters', at, `${label}: quarters add up to ${q.join(':')}, score ${g.score.join(':')}`);
    } else note(false, 'no-quarters', at, `${label}: no quarter scores`);
  }

  for (const s of ds.seasons) {
    const at = { season: s.number };
    const gs = ds.games.filter((g) => g.season === s.number && g.status === 'final');
    const w = gs.filter((g) => g.score[0] > g.score[1]).length;
    const l = gs.length - w;
    if (!gs.length) continue;
    const pf = sum(gs, (g) => g.score[0]);
    const pa = sum(gs, (g) => g.score[1]);
    if (s.listed) note(s.listed.w === w && s.listed.l === l, 'record', at, `S${s.number}: results give ${w}-${l}, team page ${s.listed.w}-${s.listed.l}`);
    if (s.trend) note(s.trend.pts === pf && s.trend.gp === gs.length, 'trend', at, `S${s.number}: results give ${pf} pts in ${gs.length}, trend ${s.trend.pts} in ${s.trend.gp}`);
    if (s.standing) {
      const r = s.standing;
      note(r.wins === w && r.losses === l, 'standing-record', at, `S${s.number}: results give ${w}-${l}, league table ${r.wins}-${r.losses}`);
      note(r.pointsFor === pf && r.pointsAgainst === pa, 'standing-points', at, `S${s.number}: results give ${pf}:${pa}, league table ${r.pointsFor}:${r.pointsAgainst}`);
    }
    for (const p of ds.players) {
      const li = p.seasons[s.number]?.listed;
      if (!li) continue;
      const lines = gs.flatMap((g) => g.box.filter((b) => b.player === p.id));
      for (const k of ['pts', 'reb', 'ast', 'stl', 'blk', 'fgm', 'fga', 'threePm', 'threePa', 'ftm', 'fta', 'min']) {
        const t = sum(lines, (b) => b[k]);
        note(t === li[k], 'player-season', { ...at, player: p.slug }, `S${s.number} ${p.name}: box scores give ${t} ${k}, season table ${li[k]}`);
      }
      const gp = lines.filter((b) => b.min > 0).length;
      note(gp === li.gp || lines.length === li.gp, 'player-games', { ...at, player: p.slug }, `S${s.number} ${p.name}: ${lines.length} box scores (${gp} with minutes), season table ${li.gp}`);
    }
    const sh = ds.shots.filter((x) => x[0] === s.number);
    const fga = sum(gs, (g) => g.team.fga);
    const fgm = sum(gs, (g) => g.team.fgm);
    note(sh.length === fga && sum(sh, (x) => x[5]) === fgm, 'shots', at, `S${s.number}: shot map ${sum(sh, (x) => x[5])}/${sh.length}, box scores ${fgm}/${fga}`);
  }

  // History must never shrink silently: a partial league outage would look like that.
  if (previous) {
    const now = new Set(ds.games.filter((g) => g.status === 'final').map((g) => g.id));
    const lost = previous.games.filter((g) => g.status === 'final' && !now.has(g.id));
    must(!lost.length, `${lost.length} finished games disappeared since the last update`);
    must(ds.players.length >= previous.players.length, `players went from ${previous.players.length} to ${ds.players.length}`);
    must(ds.shots.length >= previous.shots.length * 0.98, `shots went from ${previous.shots.length} to ${ds.shots.length}`);
  }
  return { checkedAt: new Date().toISOString(), checks, errors, discrepancies };
}

if (process.argv[1]?.endsWith('validate.mjs')) {
  const ds = JSON.parse(await fs.readFile(path.join(DATA, 'dataset.json'), 'utf8'));
  const r = validate(ds);
  console.log(`${r.checks} checks, ${r.errors.length} errors, ${r.discrepancies.length} discrepancies`);
  for (const e of r.errors) console.log('ERROR', e);
  for (const d of r.discrepancies) console.log('-', d.type, '|', d.msg);
  process.exitCode = r.errors.length ? 1 : 0;
}
