// Everything the site states beyond raw box scores is computed here.
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
export const KEYS = ['pts', 'reb', 'oreb', 'dreb', 'ast', 'stl', 'blk', 'to', 'fouls', 'fgm', 'fga', 'threePm', 'threePa', 'ftm', 'fta', 'min', 'eff', 'pm'];
export const COURT = { width: 15, length: 28, basket: 1.575, arc: 6.75, corner: 6.6 };

/** Shots are recorded on a full court; both ends are folded onto one basket. Metres from the basket's centre line and baseline. */
export function foldShot(x, y) {
  const flip = y > 0.5;
  return [((flip ? 1 - x : x) - 0.5) * COURT.width, (flip ? 1 - y : y) * COURT.length];
}
export function zoneOf(x, y, type) {
  const [mx, my] = foldShot(x, y);
  const d = Math.hypot(mx, my - COURT.basket);
  if (type === 3) return Math.abs(mx) > 5.5 && my < 4 ? 'corner3' : 'arc3';
  return d <= 2.5 ? 'rim' : 'mid';
}

export function lineTotals(lines) {
  const t = Object.fromEntries(KEYS.map((k) => [k, sum(lines, (l) => l[k] ?? 0)]));
  t.gp = lines.length;
  return withRates(t);
}
export function withRates(t) {
  const r = (a, b) => (b ? a / b : null);
  return { ...t, fg: r(t.fgm, t.fga), tp: r(t.threePm, t.threePa), ft: r(t.ftm, t.fta), efg: r(t.fgm + 0.5 * t.threePm, t.fga) };
}

function factors(gs) {
  const add = (side, k) => sum(gs, (g) => g[side][k]);
  const make = (a, b) => ({
    efg: (add(a, 'fgm') + 0.5 * add(a, 'threePm')) / add(a, 'fga'),
    tp: add(a, 'threePm') / add(a, 'threePa'),
    ft: add(a, 'ftm') / add(a, 'fta'),
    tov: add(a, 'to') / gs.length,
    orb: add(a, 'oreb') / (add(a, 'oreb') + add(b, 'dreb')),
    ast: add(a, 'ast') / gs.length,
    stl: add(a, 'stl') / gs.length,
    blk: add(a, 'blk') / gs.length,
    reb: add(a, 'reb') / gs.length,
    fta: add(a, 'fta') / gs.length,
  });
  return { us: make('team', 'opp'), opp: make('opp', 'team') };
}

// A gap only counts as a strength or weakness when it clears these margins.
// `scale` lets gaps in different units be ranked against each other.
const TRAITS = [
  { key: 'efg', better: 1, scale: 0.05 },
  { key: 'tp', better: 1, scale: 0.05 },
  { key: 'ft', better: 1, scale: 0.08 },
  { key: 'tov', better: -1, scale: 3 },
  { key: 'orb', better: 1, scale: 0.05 },
  { key: 'ast', better: 1, scale: 3 },
  { key: 'stl', better: 1, scale: 2.5 },
  { key: 'blk', better: 1, scale: 1.5 },
];

function streaks(results) {
  let best = { W: 0, L: 0 };
  let cur = { r: null, n: 0 };
  for (const r of results) {
    cur = r === cur.r ? { r, n: cur.n + 1 } : { r, n: 1 };
    best = { ...best, [r]: Math.max(best[r], cur.n) };
  }
  return { ...best, current: cur };
}

export function record(gs) {
  const w = gs.filter((g) => g.won).length;
  return { gp: gs.length, w, l: gs.length - w };
}

export function analyse(ds) {
  const players = new Map(ds.players.map((p) => [p.id, p]));
  // Players listed in a box score with no minutes did not play. The league does not count those games either.
  const games = ds.games.filter((g) => g.status === 'final').map((g) => ({
    ...g, won: g.score[0] > g.score[1], margin: g.score[0] - g.score[1],
    box: g.box.filter((b) => b.min > 0), dnp: g.box.filter((b) => !b.min).map((b) => b.player),
  }));
  // A shot map with far more shots than the box score (events entered twice) is left out entirely.
  const mapped = Map.groupBy(ds.shots, (x) => x[6]);
  const badMaps = new Set(games.filter((g) => Math.abs((mapped.get(g.id)?.length ?? 0) - g.team.fga) > 10).map((g) => g.id));
  const goodShots = ds.shots.filter((x) => !badMaps.has(x[6]));

  // Seasons with a schedule but no finished games have nothing to analyse yet.
  const seasons = ds.seasons.filter((s) => games.some((g) => g.season === s.number)).map((s) => {
    const gs = games.filter((g) => g.season === s.number);
    const f = factors(gs);
    const traits = TRAITS.map((t) => {
      const diff = f.us[t.key] - f.opp[t.key];
      return { key: t.key, us: f.us[t.key], opp: f.opp[t.key], score: (diff * t.better) / t.scale };
    }).sort((a, b) => b.score - a.score);
    const roster = ds.players.filter((p) => p.seasons[s.number] || gs.some((g) => g.box.some((b) => b.player === p.id))).map((p) => ({
      player: p, info: p.seasons[s.number] ?? { no: gs.flatMap((g) => g.box).find((b) => b.player === p.id)?.no ?? null, pos: null, height: null, listed: null },
      ...lineTotals(gs.flatMap((g) => g.box.filter((b) => b.player === p.id))),
    })).filter((r) => r.gp).sort((a, b) => b.pts - a.pts);
    const need = Math.ceil(gs.length / 2);
    const lead = (k) => roster.filter((r) => r.gp >= need).sort((a, b) => b[k] / b.gp - a[k] / a.gp).slice(0, 3);
    const q = [0, 1, 2, 3].map((i) => gs.reduce((t, g) => (g.quarters.length === 4 || g.quarters.length > 4 ? [t[0] + g.quarters[i][0], t[1] + g.quarters[i][1]] : t), [0, 0]));
    const playoffs = gs.filter((g) => g.round);
    return {
      ...s,
      games: gs,
      rec: record(gs),
      pf: sum(gs, (g) => g.score[0]), pa: sum(gs, (g) => g.score[1]),
      factors: f,
      strengths: traits.filter((t) => t.score >= 0.6).slice(0, 3),
      weaknesses: traits.filter((t) => t.score <= -0.6).reverse().slice(0, 3),
      quarters: q,
      home: record(gs.filter((g) => g.home)), away: record(gs.filter((g) => !g.home)),
      close: record(gs.filter((g) => Math.abs(g.margin) <= 5)),
      streak: streaks(gs.map((g) => (g.won ? 'W' : 'L'))),
      bestWin: [...gs].filter((g) => g.won).sort((a, b) => b.margin - a.margin)[0] ?? null,
      worstLoss: [...gs].filter((g) => !g.won).sort((a, b) => a.margin - b.margin)[0] ?? null,
      roster, need,
      leaders: { pts: lead('pts'), reb: lead('reb'), ast: lead('ast'), stl: lead('stl'), blk: lead('blk') },
      playoffs,
      topShare: sum(roster.slice(0, 3), (r) => r.pts) / sum(roster, (r) => r.pts),
      totals: withRates(Object.fromEntries(KEYS.map((k) => [k, sum(gs, (g) => g.team[k] ?? 0)]))),
      shots: goodShots.filter((x) => x[0] === s.number),
    };
  });

  const career = ds.players.map((p) => {
    const log = games.flatMap((g) => g.box.filter((b) => b.player === p.id).map((b) => ({ ...b, game: g })));
    const bySeason = seasons.map((s) => ({ season: s.number, row: s.roster.find((r) => r.player.id === p.id) })).filter((x) => x.row);
    return { player: p, log, bySeason, total: lineTotals(log), rec: record(log.map((l) => l.game)) };
  }).filter((c) => c.log.length).sort((a, b) => b.total.pts - a.total.pts);

  const lines = career.flatMap((c) => c.log.map((l) => ({ ...l, who: c.player })));
  // Ties keep every holder.
  const top = (k) => { const m = Math.max(...lines.map((l) => l[k])); return { value: m, lines: lines.filter((l) => l[k] === m) }; };
  const isDouble = (l) => ['pts', 'reb', 'ast', 'stl', 'blk'].filter((k) => l[k] >= 10).length;
  const extreme = (f) => [...games].sort((a, b) => f(b) - f(a))[0];
  const h2h = [...Map.groupBy(games, (g) => g.opponent.id)].map(([id, gs]) => ({
    id, name: gs.at(-1).opponent.name, ...record(gs), pf: sum(gs, (g) => g.score[0]), pa: sum(gs, (g) => g.score[1]), games: gs,
  })).sort((a, b) => b.gp - a.gp || b.w - a.w);

  return {
    seasons, games, career, players, h2h, shots: goodShots, badMaps,
    all: { ...record(games), pf: sum(games, (g) => g.score[0]), pa: sum(games, (g) => g.score[1]), streak: streaks(games.map((g) => (g.won ? 'W' : 'L'))), close: record(games.filter((g) => Math.abs(g.margin) <= 5)) },
    records: {
      player: Object.fromEntries(['pts', 'reb', 'ast', 'stl', 'blk', 'threePm'].map((k) => [k, top(k)])),
      doubles: lines.filter((l) => isDouble(l) >= 2), triples: lines.filter((l) => isDouble(l) >= 3),
      mostPts: extreme((g) => g.score[0]), bestWin: extreme((g) => g.margin), worstLoss: extreme((g) => -g.margin), fewestAllowed: extreme((g) => -g.score[1]),
    },
  };
}
