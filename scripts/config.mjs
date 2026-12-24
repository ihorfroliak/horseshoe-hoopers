import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA = path.join(ROOT, 'data');
export const STAGING = path.join(DATA, '.staging');
export const DIST = path.join(ROOT, 'site');

export const TEAM_ID = '6d0dacf0-65f4-4fd2-ba09-3507df071e15';
export const ORIGIN = 'https://liga-mba.hoopengine.pl';
// SOURCE_API lets tests point the updater at a stand-in for the league.
export const API = process.env.SOURCE_API || `${ORIGIN}/api/v1`;
export const TEAM_PAGE = `${ORIGIN}/dashboard/teams/${TEAM_ID}`;

// Public address of the deployed site. Drives canonical links, hreflang and the sitemap.
// Left empty, those absolute links are simply omitted.
export const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');

// GitHub repository that holds the site ("owner/name"). Set by GitHub Actions; adds the team's "add news" link.
export const REPO = process.env.GITHUB_REPOSITORY || '';
