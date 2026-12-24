// Files besides the pages: calendar feed, web app manifest, offline support.
const stamp = (iso) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
const text = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
// Calendar lines may hold 75 bytes; longer ones continue on the next line after a space.
const fold = (line) => { let out = ''; let len = 0; for (const c of line) { const b = Buffer.byteLength(c); if (len + b > 74) { out += '\r\n '; len = 1; } out += c; len += b; } return out; };

export function calendarFile(ds, posts, siteUrl) {
  const latest = Math.max(...ds.games.map((g) => g.season));
  const now = stamp(ds.meta.retrievedTo);
  const items = [
    ...ds.games.filter((g) => g.season === latest).map((g) => ({ uid: g.id, start: g.date, min: 90, title: `Horseshoe Hoopers – ${g.opponent.name}${g.status === 'final' ? ` ${g.score.join(':')}` : ''}`, place: g.venue })),
    ...posts.filter((p) => p.kind === 'event').map((p) => ({ uid: `post-${p.id}`, start: p.start, min: 90, title: `Horseshoe Hoopers: ${p.title}`, place: p.place, url: siteUrl && `${siteUrl}/news/${p.id}/` })),
  ];
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Horseshoe Hoopers//Site//UK', 'X-WR-CALNAME:Horseshoe Hoopers', 'X-WR-TIMEZONE:Europe/Warsaw', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    ...items.flatMap((e) => ['BEGIN:VEVENT', `UID:${e.uid}@horseshoe-hoopers`, `DTSTAMP:${now}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(Date.parse(e.start) + e.min * 60e3)}`, `SUMMARY:${text(e.title)}`, ...(e.place ? [`LOCATION:${text(e.place)}`] : []), ...(e.url ? [`URL:${e.url}`] : []), 'END:VEVENT']),
    'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}

export const manifest = () => JSON.stringify({
  name: 'Horseshoe Hoopers', short_name: 'Hoopers', start_url: './', scope: './', display: 'standalone', background_color: '#2a0b4f', theme_color: '#2a0b4f', lang: 'uk',
  icons: [192, 512].map((s) => ({ src: `assets/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })),
});

// Pages always come from the network when there is one, so scores are never stale. Saved copies serve only offline.
export const serviceWorker = (version) => `const C = 'hoopers-${version}';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.add('./')).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('hoopers-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const save = (res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(C).then((c) => c.put(r, copy))); } return res; };
  const fixed = u.pathname.includes('/assets/fonts/') || u.searchParams.has('v');
  if (fixed) e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then(save)));
  else e.respondWith(fetch(r).then(save).catch(() => caches.match(r, { ignoreSearch: true }).then((hit) => hit || (r.mode === 'navigate' ? caches.match('./') : null) || Response.error())));
});
`;
