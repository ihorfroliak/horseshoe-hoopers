(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('on');

  // Names are written in Latin letters, but people may type them in Ukrainian or with accents.
  const UA = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', "'": '', '’': '' };
  const plain = (s) => [...String(s ?? '').toLowerCase()].map((c) => UA[c] ?? c).join('').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/c(?!h)/g, 'k').replace(/w/g, 'v').replace(/[yj]/g, 'i').replace(/g/g, 'h').replace(/(.)\1+/g, '$1').trim();

  // Menu
  const burger = $('.burger'); const navs = $('.navs');
  const setMenu = (open) => { navs.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger?.addEventListener('click', () => setMenu(!navs.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navs.classList.contains('open')) { setMenu(false); burger.focus(); } });

  // Hero: a nail lights up its season's threes
  const hero = $('[data-hero]');
  if (hero) {
    const parts = { big: $('.readout [data-big]', hero), l1: $('.readout [data-l1]', hero), l2: $('.readout [data-l2]', hero) };
    const base = Object.fromEntries(Object.entries(parts).map(([k, el]) => [k, el.textContent]));
    const show = (nail) => {
      hero.classList.toggle('has-on', !!nail);
      $$('.on', hero).forEach((el) => el.classList.remove('on'));
      if (nail) $$(`[data-s="${nail.dataset.s}"]`, hero).forEach((el) => el.classList.add('on'));
      for (const k in parts) parts[k].textContent = nail ? nail.dataset[k] : base[k];
    };
    $$('.nail', hero).forEach((nail) => {
      nail.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(nail); });
      nail.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') show(null); });
      nail.addEventListener('focus', () => show(nail));
      nail.addEventListener('blur', () => show(null));
    });
  }

  // Tooltips
  const targets = $$('[data-tip]');
  if (targets.length) {
    const tip = document.createElement('div'); tip.id = 'tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); document.body.append(tip);
    const place = (x, y) => {
      const r = tip.getBoundingClientRect();
      tip.style.transform = `translate(${Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2))}px,${y - r.height - 14 < 8 ? y + 20 : y - r.height - 14}px)`;
    };
    const fill = (el) => {
      tip.replaceChildren(...el.dataset.tip.split('|').map((s, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: s })));
      tip.hidden = false;
    };
    for (const el of targets) {
      el.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; fill(el); place(e.clientX, e.clientY); });
      el.addEventListener('pointerleave', () => { tip.hidden = true; });
      el.addEventListener('focus', () => { fill(el); const r = el.getBoundingClientRect(); place(r.x + r.width / 2, r.y); });
      el.addEventListener('blur', () => { tip.hidden = true; });
    }
  }

  // Filters keep their state in the address, so a view can be shared
  const sync = (form, apply) => {
    const q = new URLSearchParams(location.search);
    for (const [k, v] of q) { const s = $(`[type=search][name="${CSS.escape(k)}"]`, form); if (s) s.value = v; const i = $$('input', form).find((x) => x.name === k && x.value === v); if (i) i.checked = true; }
    const run = (push) => {
      const d = Object.fromEntries(new FormData(form)); apply(d);
      if (!push) return;
      const p = new URLSearchParams();
      for (const i of $$('input:checked', form)) if (!i.defaultChecked) p.set(i.name, i.value);
      for (const i of $$('[type=search]', form)) if (i.value.trim()) p.set(i.name, i.value.trim());
      history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
    };
    form.addEventListener('input', () => run(true)); form.addEventListener('submit', (e) => e.preventDefault()); run(false);
  };

  const mf = $('[data-filter]');
  if (mf) sync(mf, ({ season, res, q }) => {
    let n = 0; const need = plain(q);
    $$('.mgroup').forEach((g) => {
      let any = false;
      $$('.mrow', g).forEach((r) => { const ok = (!season || r.dataset.season === season) && (!res || r.dataset.res === res) && (!need || plain($('.mopp', r).firstChild.textContent).includes(need)); r.hidden = !ok; if (ok) { any = true; n++; } });
      g.hidden = !any;
    });
    $('.none').hidden = n > 0;
    const c = $('[data-count]'); c.textContent = c.dataset.count.replace('#', n);
  });

  const sf = $('[data-stats]');
  if (sf) sync(sf, ({ season, mode }) => {
    $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== season; });
    $$('[data-panel] td[data-t]').forEach((td) => { td.textContent = mode === 't' ? td.dataset.tt : td.dataset.a; });
    $$('[data-panel] [aria-sort]').forEach((th) => sort(th, th.getAttribute('aria-sort')));
  });

  // Sortable tables
  function sort(th, dir) {
    const table = th.closest('table'); const i = th.cellIndex; const body = table.tBodies[0];
    const total = $('[data-stats] [name=mode]:checked')?.value === 't';
    const val = (tr) => { const d = tr.cells[i].dataset; const v = total && d.t !== undefined ? d.t : d.v; return i ? Number(v) : v; };
    const s = dir === 'ascending' ? 1 : -1;
    const rows = [...body.rows].sort((a, b) => { const x = val(a); const y = val(b); return s * (i ? x - y : x.localeCompare(y)); });
    $$('[aria-sort]', table).forEach((h) => h.removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', dir); body.append(...rows);
  }
  $$('[data-sort]').forEach((b) => b.addEventListener('click', () => {
    const th = b.closest('th'); const cur = th.getAttribute('aria-sort');
    sort(th, cur ? (cur === 'descending' ? 'ascending' : 'descending') : th.cellIndex ? 'descending' : 'ascending');
  }));

  // Search over players, games and seasons
  const finder = $('.finder'); const root = document.body.dataset.root; const dir = document.body.dataset.lang;
  let index;
  const openFinder = async () => {
    if (!finder.open) finder.showModal();
    index ??= fetch(`${root}assets/search-${document.documentElement.lang}.json`).then((r) => r.json()).then((l) => l.map(([title, sub, url]) => ({ title, sub, url, a: title.toLowerCase(), b: plain(title), c: sub.toLowerCase() }))).catch(() => { index = null; return []; });
    draw(await index);
  };
  const draw = (list) => {
    const raw = $('#q').value.trim(); const words = raw.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = words.length ? list.filter((x) => words.every((w) => { const p = plain(w); return x.a.includes(w) || x.c.includes(w) || (p.length > 1 && x.b.includes(p)); })).slice(0, 30) : list.slice(0, 7);
    $('ul', finder).replaceChildren(...hits.map((x) => {
      const li = document.createElement('li'); const a = document.createElement('a'); a.href = `${root}${dir}${x.url}`;
      a.append(Object.assign(document.createElement('b'), { textContent: x.title }), Object.assign(document.createElement('span'), { textContent: x.sub })); li.append(a); return li;
    }));
    $('.fnone', finder).hidden = hits.length > 0 || !words.length;
  };
  $('[data-search]').addEventListener('click', openFinder);
  $('#q').addEventListener('input', async () => draw(await index ?? []));
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ul a', finder)?.click(); } });
  finder.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const l = [$('#q'), ...$$('ul a', finder)]; e.preventDefault();
    l[Math.max(0, Math.min(l.length - 1, l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
  });
  finder.addEventListener('click', (e) => { if (e.target === finder) finder.close(); });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openFinder(); }
  });

  // Shot maps for one player or season
  $$('[data-explorer]').forEach((box) => {
    const data = JSON.parse($('script', box).textContent); const svg = $('svg', box); const map = $('.shotmap', box);
    const made = $('.made', svg); const miss = $('.miss', svg); const rows = [...$('table', box).tBodies[0].rows];
    const base = { m: made.getAttribute('d'), x: miss.getAttribute('d'), cells: rows.map((r) => [...r.cells].slice(1).map((c) => c.textContent)), label: svg.getAttribute('aria-label'), dense: map.classList.contains('dense') };
    $('select', box).addEventListener('change', (e) => {
      const d = data[e.target.value];
      made.setAttribute('d', d ? d.m : base.m); miss.setAttribute('d', d ? d.x : base.x);
      const sum = d && d.z.reduce((s, [a, b]) => [s[0] + a, s[1] + b], [0, 0]);
      map.classList.toggle('dense', d ? sum[1] > 250 : base.dense);
      rows.forEach((r, i) => { const v = d ? [d.z[i][0], d.z[i][1], d.z[i][1] ? `${Math.round((d.z[i][0] / d.z[i][1]) * 100)}%` : '–'] : base.cells[i]; v.forEach((x, k) => { r.cells[k + 1].textContent = x; }); });
      const label = d ? box.dataset.label.replace('#m', sum[0]).replace('#a', sum[1]) : base.label;
      svg.setAttribute('aria-label', label); $('[role=status]', box).textContent = label;
    });
  });

  // Player comparison
  const vs = $('[data-compare]');
  if (vs) {
    const { rows, players } = JSON.parse($('#cmp').textContent); const q = new URLSearchParams(location.search);
    for (const k of ['a', 'b', 's']) { const s = vs.elements[k]; if ([...s.options].some((o) => o.value === q.get(k))) s.value = q.get(k); }
    if (vs.elements.a.value === vs.elements.b.value) { const defaults = ['a', 'b'].map((k) => [...vs.elements[k].options].find((o) => o.defaultSelected).value); vs.elements[q.has('b') ? 'a' : 'b'].value = defaults.find((v) => v !== vs.elements.a.value); }
    const num = (v, d) => (v == null ? '–' : v.toLocaleString(vs.dataset.loc, { minimumFractionDigits: d, maximumFractionDigits: d }));
    const show = (push) => {
      const { a, b, s } = Object.fromEntries(new FormData(vs)); const x = players[a][s]; const y = players[b][s];
      for (const [k, v] of [['a', a], ['b', b]]) { const l = $(`[data-n=${k}]`); l.textContent = vs.elements[k].selectedOptions[0].textContent; l.href = `${root}${dir}players/${v}/`; }
      $('[data-none]').hidden = !!(x && y);
      $('[data-out]').replaceChildren(...(x && y ? rows.map((name, i) => {
        const pct = i > 7; const fmt = (v) => (pct ? (v == null ? '–' : `${num(v * 100, 0)}%`) : num(v, i ? 1 : 0)); const t = (x[i] ?? 0) + (y[i] ?? 0) || 1;
        const row = document.createElement('div'); row.className = 'crow';
        row.innerHTML = '<b></b><span class="cname"></span><b></b><span class="cbar" aria-hidden="true"><i class="us"></i><i class="them"></i></span>';
        const [l, n, r, bar] = row.children; l.textContent = fmt(x[i]); n.textContent = name; r.textContent = fmt(y[i]);
        bar.children[0].style.flex = (x[i] ?? 0) / t; bar.children[1].style.flex = (y[i] ?? 0) / t; return row;
      }) : []));
      if (push) history.replaceState(null, '', `?${new URLSearchParams({ a, b, s })}`);
    };
    vs.addEventListener('change', () => show(true)); show(false);
  }

  // Sharing
  $$('[data-share]').forEach((b) => b.addEventListener('click', async () => {
    const label = $('span', b); const old = label.textContent;
    try {
      if (navigator.share) { await navigator.share({ title: b.dataset.share, url: location.href }); return; }
      await navigator.clipboard.writeText(location.href); label.textContent = b.dataset.done; b.setAttribute('aria-live', 'polite'); setTimeout(() => { label.textContent = old; }, 2500);
    } catch { /* closed by the person */ }
  }));

  // Time left; past events disappear even before the next rebuild
  $$('[data-until]').forEach((el) => {
    const ms = Date.parse(el.dataset.until) - Date.now();
    if (el.tagName === 'LI') { el.hidden = ms < 0; return; }
    if (ms < 0) { el.hidden = true; return; }
    const h = ms / 36e5; const rel = new Intl.RelativeTimeFormat(el.dataset.loc, { numeric: 'auto' });
    el.textContent = h < 1 ? rel.format(Math.round(ms / 6e4), 'minute') : h < 24 ? rel.format(Math.round(h), 'hour') : rel.format(Math.round(h / 24), 'day');
  });

  // Offline copy and installing to the home screen
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(`${root}sw.js`).catch(() => {});
  const net = () => {
    let bar = $('.offline');
    if (navigator.onLine) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('p'); bar.className = 'offline'; bar.setAttribute('role', 'status'); bar.textContent = document.body.dataset.offline; document.body.append(bar); }
  };
  addEventListener('online', net); addEventListener('offline', net); net();
})();
