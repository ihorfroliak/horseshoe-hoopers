// Refetch -> normalize -> validate -> build -> check. The live data and site are
// replaced only after every step succeeds; otherwise the last good ones stay.
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DATA, ROOT, STAGING } from './config.mjs';
import { fetchAll } from './fetch.mjs';
import { normalize } from './normalize.mjs';
import { validate } from './validate.mjs';
import { build } from './build.mjs';

const full = process.argv.includes('--full');
const LOCK = path.join(DATA, '.update.lock');
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const readJson = async (f) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return null; } };
const comparable = (d) => JSON.stringify({ ...d, meta: null });

async function lock() {
  try {
    await fs.writeFile(LOCK, String(process.pid), { flag: 'wx' });
  } catch {
    const age = Date.now() - (await fs.stat(LOCK)).mtimeMs;
    if (age < 30 * 60e3) throw new Error(`another update is running (${LOCK})`);
    await fs.writeFile(LOCK, String(process.pid));
  }
}

async function main() {
  const previous = await readJson(path.join(DATA, 'dataset.json'));
  await fs.rm(STAGING, { recursive: true, force: true });
  await fs.mkdir(STAGING, { recursive: true });

  log(full ? 'fetching every season' : 'fetching open seasons');
  await fetchAll({ out: STAGING, previous: previous ? DATA : null, full, log });

  const ds = await normalize(STAGING);
  const report = validate(ds, previous);
  log(`${report.checks} checks, ${report.errors.length} errors, ${report.discrepancies.length} discrepancies`);
  if (report.errors.length) throw new Error(`validation failed:\n  ${report.errors.slice(0, 20).join('\n  ')}`);

  const before = await readJson(path.join(DATA, 'validation.json'));
  const old = new Set((before?.discrepancies ?? []).map((d) => d.msg));
  for (const d of report.discrepancies.filter((x) => !old.has(x.msg))) log('new discrepancy:', d.msg);

  await fs.writeFile(path.join(STAGING, 'dataset.json'), JSON.stringify(ds));
  await fs.writeFile(path.join(STAGING, 'validation.json'), JSON.stringify(report, null, 2));
  // Building from staging proves the new data renders before it replaces the old.
  await build({ dataDir: STAGING, log });
  const check = spawnSync(process.execPath, [path.join(ROOT, 'scripts/check-site.mjs')], { encoding: 'utf8' });
  log(check.stdout.trim().split('\n')[0]);
  if (check.status) throw new Error(`site check failed:\n${check.stdout}`);

  for (const name of ['raw', 'dataset.json', 'validation.json']) {
    const live = path.join(DATA, name);
    await fs.rm(`${live}.old`, { recursive: true, force: true });
    await fs.rename(live, `${live}.old`).catch((e) => { if (e.code !== 'ENOENT') throw e; });
    await fs.rename(path.join(STAGING, name), live);
    await fs.rm(`${live}.old`, { recursive: true, force: true });
  }
  const changed = !previous || comparable(previous) !== comparable(ds);
  await fs.writeFile(path.join(DATA, '.changed'), changed ? 'yes' : 'no');
  log(changed ? 'done: new data published to site/' : 'done: no changes in the league data');
}

await fs.mkdir(DATA, { recursive: true });
let locked = false;
try {
  await lock();
  locked = true;
  await main();
} catch (e) {
  console.error(`UPDATE FAILED: ${e.message}`);
  if (locked && await readJson(path.join(DATA, 'dataset.json'))) {
    await build({ log: () => {} }).then(() => console.error('The last good data and site are kept.'), (x) => console.error(`Rebuild of the last good site failed: ${x.message}`));
  }
  process.exitCode = 1;
} finally {
  await fs.rm(STAGING, { recursive: true, force: true });
  if (locked) await fs.rm(LOCK, { force: true });
}
