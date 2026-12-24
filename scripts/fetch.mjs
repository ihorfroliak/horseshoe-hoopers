// Downloads the public league data this site needs into <out>/raw.
// Every file is an envelope: { source, retrievedAt, status, body }.
import fs from 'node:fs/promises';
import path from 'node:path';
import { API, TEAM_ID } from './config.mjs';

const CONCURRENCY = 4;
const PAUSE_MS = 120;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { accept: 'application/json', 'user-agent': 'team-site-updater/1.0' },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 404) return { status: 404, body: null };
      if (res.ok) return { status: res.status, body: await res.json() };
      lastError = new Error(`HTTP ${res.status}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) {
      lastError = e;
    }
    await sleep(1000 * 2 ** attempt);
  }
  throw new Error(`${url}: ${lastError?.message}`);
}

// The league's team list has contact fields. They are never stored.
function stripContacts(value) {
  if (Array.isArray(value)) return value.map(stripContacts);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !/^contact|email|phone/i.test(k))
        .map(([k, v]) => [k, stripContacts(v)]),
    );
  }
  return value;
}

/**
 * @param out      directory that receives raw/
 * @param previous directory with the last good raw/, reused for closed seasons
 * @param full     refetch everything, closed seasons included
 */
export async function fetchAll({ out, previous, full = false, log = console.log }) {
  const raw = path.join(out, 'raw');
  await fs.mkdir(raw, { recursive: true });
  let network = 0;
  let reused = 0;

  async function grab(name, urlPath, { cacheable = false, required = false } = {}) {
    const file = path.join(raw, `${name}.json`);
    await fs.mkdir(path.dirname(file), { recursive: true });
    if (cacheable && !full && previous) {
      try {
        const text = await fs.readFile(path.join(previous, 'raw', `${name}.json`), 'utf8');
        await fs.writeFile(file, text);
        reused++;
        return JSON.parse(text).body;
      } catch { /* not cached yet */ }
    }
    const source = `${API}/${urlPath}`;
    const { status, body } = await getJson(source);
    if (required && !body) throw new Error(`${source}: the league returned nothing`);
    const envelope = { source, retrievedAt: new Date().toISOString(), status, body: stripContacts(body) };
    await fs.writeFile(file, JSON.stringify(envelope));
    network++;
    await sleep(PAUSE_MS);
    return envelope.body;
  }

  async function pool(tasks) {
    const queue = [...tasks];
    await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) await queue.shift()();
    }));
  }

  // A season's files are reused only if it was already closed last time, so the
  // final corrections made while it was still open are always picked up.
  let settled = new Set();
  try {
    const old = JSON.parse(await fs.readFile(path.join(previous, 'raw/seasons.json'), 'utf8'));
    settled = new Set(old.body.filter((s) => s.seasonStatus === 'Closed').map((s) => s.id));
  } catch { /* first run */ }
  const isSettled = (s) => s.seasonStatus === 'Closed' && settled.has(s.id);

  const [seasons, , teamGames] = await Promise.all([
    grab('seasons', 'seasons?leagueType=men', { required: true }),
    grab('teams', 'teams?limit=500', { required: true }),
    grab('team-games', `teams/${TEAM_ID}/games`, { required: true }),
    grab('team-trend', `teams/${TEAM_ID}/trend`, { required: true }),
    grab('jerseys', `jerseys/teams/${TEAM_ID}`),
  ]);

  // The schedule of every league season is asked for, so a season without
  // finished games (or one missing from /games) is still noticed.
  const schedules = new Map();
  await pool(seasons.map((s) => async () => {
    const body = await grab(`seasons/${s.seasonNumber}/schedule`,
      `seasons/${s.id}/schedule?limit=500&teamId=${TEAM_ID}`, { cacheable: isSettled(s) });
    schedules.set(s.id, body?.games ?? []);
  }));

  const played = new Set(teamGames.games.map((g) => g.seasonId));
  const tasks = [];
  for (const s of seasons) {
    if (!played.has(s.id) && !schedules.get(s.id).length) continue;
    const opt = { cacheable: isSettled(s) };
    const add = (name, url) => tasks.push(() => grab(`seasons/${s.seasonNumber}/${name}`, url, opt));
    add('team', `teams/${TEAM_ID}?seasonId=${s.id}`);
    add('staff', `teams/${TEAM_ID}/staff?seasonId=${s.id}`);
    add('player-stats', `seasons/${s.id}/players/stats?page=1&limit=2000&teamId=${TEAM_ID}`);
    add('standings', `seasons/${s.id}/standings/all`);
    add('leagues', `seasons/${s.id}/leagues`);
    add('playoffs', `seasons/${s.id}/playoffs`);
    add('shotchart', `seasons/${s.id}/teams/${TEAM_ID}/shotchart`);
    const ids = new Set([
      ...schedules.get(s.id).map((g) => g.gameId),
      ...teamGames.games.filter((g) => g.seasonId === s.id).map((g) => g.gameId),
    ]);
    for (const id of ids) tasks.push(() => grab(`games/${id}`, `games/${id}`, opt));
  }
  await pool(tasks);
  log(`fetched ${network} responses, reused ${reused} from closed seasons`);
  return { network, reused };
}

if (process.argv[1]?.endsWith('fetch.mjs')) {
  const { DATA } = await import('./config.mjs');
  await fetchAll({ out: DATA, full: true });
}
