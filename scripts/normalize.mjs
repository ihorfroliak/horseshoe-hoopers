// Turns the raw league responses into one compact dataset the site is built from.
import fs from 'node:fs/promises';
import path from 'node:path';
import { API, ORIGIN, TEAM_ID, TEAM_PAGE } from './config.mjs';

const STATS = ['pts', 'reb', 'oreb', 'dreb', 'ast', 'stl', 'blk', 'to', 'fouls', 'fgm', 'fga', 'threePm', 'threePa', 'ftm', 'fta'];
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o?.[k] ?? 0]));
const round4 = (v) => Math.round(v * 1e4) / 1e4;

export const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function normalize(dir) {
  const raw = path.join(dir, 'raw');
  const stamps = [];
  const read = async (name) => {
    const env = JSON.parse(await fs.readFile(path.join(raw, `${name}.json`), 'utf8'));
    stamps.push(env.retrievedAt);
    return env.body;
  };

  const allSeasons = await read('seasons');
  const teams = await read('teams');
  const teamGames = await read('team-games');
  const trend = await read('team-trend');
  const jerseys = await read('jerseys');
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const me = teams.find((t) => t.id === TEAM_ID);

  const seasons = [];
  const games = [];
  const players = new Map();
  const shots = [];
  let upcoming = null;

  for (const s of [...allSeasons].sort((a, b) => a.seasonNumber - b.seasonNumber)) {
    const n = s.seasonNumber;
    const sched = (await read(`seasons/${n}/schedule`))?.games ?? [];
    const played = teamGames.games.filter((g) => g.seasonId === s.id);
    if (!sched.length && !played.length) {
      // A season the league has announced but not scheduled for this team yet.
      if (s.seasonStatus !== 'Closed') upcoming = { number: n, start: s.startDate, end: s.endDate };
      continue;
    }

    // A season that is only starting may lack a table, statistics or a roster.
    const team = (await read(`seasons/${n}/team`)) ?? {};
    const leagues = (await read(`seasons/${n}/leagues`)) ?? [];
    const standings = (await read(`seasons/${n}/standings`)) ?? { leagues: [] };
    const playoffs = await read(`seasons/${n}/playoffs`);
    const stats = (await read(`seasons/${n}/player-stats`)) ?? { players: [] };
    const staff = (await read(`seasons/${n}/staff`)) ?? [];
    const shotchart = await read(`seasons/${n}/shotchart`);

    const table = standings.leagues.find((l) => l.standings.some((r) => r.teamId === TEAM_ID));
    const row = table?.standings.find((r) => r.teamId === TEAM_ID) ?? null;

    const playoffRound = new Map();
    for (const b of playoffs?.brackets ?? []) {
      for (const r of b.rounds) for (const m of r.matchups) if (m.gameId) playoffRound.set(m.gameId, r.roundName);
    }

    for (const g of sched) {
      const home = g.homeTeamId === TEAM_ID;
      const oppId = home ? g.awayTeamId : g.homeTeamId;
      const d = await read(`games/${g.gameId}`);
      const side = (own) => (own === home ? 'home' : 'away');
      const q = (own) => d?.[`${side(own)}QuarterScores`] ?? [];
      const game = {
        id: g.gameId,
        season: n,
        date: g.scheduledTime,
        home,
        opponent: { id: oppId, name: (home ? g.awayTeamName : g.homeTeamName) ?? teamName.get(oppId) ?? null },
        venue: g.venue ?? null,
        status: g.status,
        league: g.leagueName ?? null,
        round: playoffRound.get(g.gameId) ?? null,
        source: `${ORIGIN}/dashboard/games/${g.gameId}`,
      };
      if (g.status === 'final') {
        game.score = [home ? g.homeScore : g.awayScore, home ? g.awayScore : g.homeScore];
        const listed = played.find((x) => x.gameId === g.gameId);
        game.listedScore = listed ? [listed.pts, listed.oppPts] : null;
        game.quarters = q(true).map((v, i) => [v, q(false)[i]]);
        game.team = pick(d[`${side(true)}TeamStats`], [...STATS, 'possessions', 'teamOreb', 'teamDreb', 'teamTo']);
        game.opp = pick(d[`${side(false)}TeamStats`], [...STATS, 'possessions', 'teamOreb', 'teamDreb', 'teamTo']);
        const starters = new Set(d[`${side(true)}Starters`] ?? []);
        game.box = d[`${side(true)}Players`].map((p) => ({
          player: p.playerId,
          no: d.playerJerseyLabels?.[p.playerId] ?? d.playerJerseyNumbers?.[p.playerId]?.toString() ?? null,
          starter: starters.has(p.playerId),
          min: p.minutes ?? 0,
          ...pick(p, STATS),
          pm: p.plusMinus ?? 0,
          eff: p.efficiency ?? 0,
        }));
        // Opponents are shown as team totals only, but their players' points are summed for reconciliation.
        game.oppPlayerPts = d[`${side(false)}Players`].reduce((a, p) => a + p.pts, 0);
        game.video = (d.videoUrls ?? []).filter((u) => /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(u));
        for (const p of d[`${side(true)}Players`]) {
          if (!players.has(p.playerId)) players.set(p.playerId, { id: p.playerId, name: d.playerNames[p.playerId], seasons: {} });
        }
      }
      games.push(game);
    }

    for (const p of team.roster ?? []) {
      if (!players.has(p.playerId)) players.set(p.playerId, { id: p.playerId, name: p.playerName, seasons: {} });
      const listed = stats.players.find((x) => x.playerId === p.playerId);
      players.get(p.playerId).seasons[n] = {
        no: p.jerseyLabel ?? p.jerseyNumber?.toString() ?? null,
        pos: p.position ?? null,
        height: p.heightCm ?? null,
        listed: listed ? {
          gp: listed.gamesPlayed, pts: listed.totalPts, reb: listed.totalReb, ast: listed.totalAst,
          stl: listed.totalStl, blk: listed.totalBlk, fgm: listed.totalFgm, fga: listed.totalFga,
          threePm: listed.totalThreePm, threePa: listed.totalThreePa, ftm: listed.totalFtm, fta: listed.totalFta,
          min: listed.totalMin, to: listed.totalTo,
        } : null,
      };
    }

    for (const e of shotchart?.events ?? []) {
      if (e.teamId !== TEAM_ID) continue;
      shots.push([n, e.playerId, round4(e.x), round4(e.y), e.shotType === '3PT' ? 3 : 2, e.result === 'made' ? 1 : 0, e.gameId]);
    }

    if (!sched.some((g) => g.status === 'final') && s.seasonStatus !== 'Closed') upcoming = { number: n, start: s.startDate, end: s.endDate, scheduled: true };
    const t = trend.dataPoints.find((x) => x.seasonId === s.id);
    seasons.push({
      number: n,
      id: s.id,
      start: s.startDate,
      end: s.endDate,
      status: s.seasonStatus,
      league: team.leagueName ?? sched[0]?.leagueName ?? null,
      level: team.leagueLevel ?? null,
      levels: leagues.length,
      staff: staff.map((x) => ({ role: x.role, player: x.playerId, name: x.personName })),
      standing: row,
      table: (table?.standings ?? []).map((r) => ({
        team: teamName.get(r.teamId) ?? null, us: r.teamId === TEAM_ID, rank: r.rank, group: r.conference,
        w: r.wins, l: r.losses, pf: r.pointsFor, pa: r.pointsAgainst,
      })),
      listed: team.teamStats && {
        gp: team.teamStats.gamesPlayed, w: team.teamStats.wins, l: team.teamStats.losses,
        ppg: team.teamStats.ppg, oppPpg: team.teamStats.oppPpg,
      },
      trend: t ? { gp: t.gamesPlayed, w: t.wins, l: t.losses, pts: t.totalPts } : null,
    });
  }

  games.sort((a, b) => a.date.localeCompare(b.date));
  const used = new Set();
  const list = [...players.values()].sort((a, b) => a.name.localeCompare(b.name));
  for (const p of list) {
    let slug = slugify(p.name);
    while (used.has(slug)) slug += '-2';
    used.add(slug);
    p.slug = slug;
  }
  stamps.sort();

  return {
    meta: {
      source: TEAM_PAGE,
      api: API,
      retrievedFrom: stamps[0],
      retrievedTo: stamps.at(-1),
    },
    team: {
      id: TEAM_ID,
      name: me.name,
      abbreviation: me.abbreviation,
      colours: [jerseys?.primary, jerseys?.secondary].filter(Boolean),
    },
    upcoming,
    seasons,
    games,
    players: list,
    shots,
  };
}
