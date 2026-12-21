/* Hisn Daily — a calm habit app for the adhkar of Hisn al-Muslim. No build step, no tracking. */
(() => {
  'use strict';

  // Keep the layout fixed: block every kind of zoom (pinch, double-tap, ctrl+wheel, ctrl +/-).
  (() => {
    const stop = (e) => e.preventDefault();
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => document.addEventListener(t, stop, { passive: false }));
    document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
    // Double-tap zoom is turned off by touch-action: manipulation in styles.css, so fast taps on the counter still register.
    document.addEventListener('dblclick', stop, { passive: false });
    window.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) e.preventDefault();
    });
  })();

  const $ = (sel, el = document) => el.querySelector(sel);
  const view = $('#view');
  const STORE = 'hisn-daily:v1';

  const ROUTINE_STYLE = {
    wake:    { color: 'var(--wake)',    icon: 'sunrise' },
    morning: { color: 'var(--morning)', icon: 'sun' },
    evening: { color: 'var(--evening)', icon: 'sunset' },
    sleep:   { color: 'var(--sleep)',   icon: 'moon' },
    salah:   { color: 'var(--salah)',   icon: 'beads' },
  };
  const TRACKED = ['wake', 'morning', 'evening', 'sleep'];

  const ICONS = {
    book: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5a.5.5 0 0 0 0 1H20v2H6.5A2.5 2.5 0 0 1 4 19.5zM8 6v2h8V6z"/></svg>',
    sunrise: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 18h18v2H3zM12 8a6 6 0 0 1 6 6v2H6v-2a6 6 0 0 1 6-6Zm-1-6h2v4h-2zM3.5 6.9l1.4-1.4 2.8 2.8-1.4 1.4zm13.4 1.4 2.8-2.8 1.4 1.4-2.8 2.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="currentColor"/><path fill="currentColor" d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4.2 5.6l1.4-1.4 2.8 2.8L7 8.4zm11.4 11.4 1.4-1.4 2.8 2.8-1.4 1.4zM4.2 18.4l2.8-2.8 1.4 1.4-2.8 2.8zM15.6 7l2.8-2.8 1.4 1.4L17 8.4z"/></svg>',
    sunset: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 18h18v2H3zm3-2a6 6 0 0 1 12 0zM11 3h2v3.6l1.6-1.6 1.4 1.4L12 10.4 8 6.4 9.4 5 11 6.6z"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M14.5 2.5A9.5 9.5 0 1 0 21.5 17 8 8 0 0 1 14.5 2.5Z"/><circle cx="18" cy="5" r="1.4" fill="currentColor"/><circle cx="20.5" cy="9.5" r="1" fill="currentColor"/></svg>',
    beads: '<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="12" cy="3.5" r="2"/><circle cx="17.5" cy="5.8" r="2"/><circle cx="20" cy="11" r="2"/><circle cx="17.5" cy="16.2" r="2"/><circle cx="6.5" cy="5.8" r="2"/><circle cx="4" cy="11" r="2"/><circle cx="6.5" cy="16.2" r="2"/><path d="M11 17h2v3l1.5 2.5h-5L11 20z"/></g></svg>',
    search: '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M10 3a7 7 0 0 1 5.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg>',
  };

  const TIERS = [
    { id: 'all', name: 'All' },
    { id: 'anchor', name: 'Daily anchors' },
    { id: 'moment', name: 'Daily moments' },
    { id: 'situational', name: 'Feelings & needs' },
    { id: 'occasional', name: 'Occasions & travel' },
    { id: 'extra', name: 'Extra duas' },
  ];

  const METHODS = {
    MuslimWorldLeague: 'Muslim World League',
    Egyptian: 'Egyptian General Authority',
    Karachi: 'University of Islamic Sciences, Karachi',
    UmmAlQura: 'Umm al-Qura, Makkah',
    Dubai: 'Dubai',
    Qatar: 'Qatar',
    Kuwait: 'Kuwait',
    MoonsightingCommittee: 'Moonsighting Committee',
    Singapore: 'Singapore',
    Turkey: 'Turkey (Diyanet)',
    Tehran: 'Tehran',
    NorthAmerica: 'ISNA (North America)',
  };

  /* ---------- State ---------- */
  const defaults = {
    settings: { lat: null, lng: null, place: '', method: 'MuslimWorldLeague', madhab: 'Shafi', showEn: true, arSize: 30, theme: 'auto', bedtime: '22:30' },
    log: {},      // { 'YYYY-MM-DD': { wake: true, morning: true, ... } }
    salah: {},    // { 'YYYY-MM-DD': 3 }
  };
  let state;
  try { state = Object.assign(structuredClone(defaults), JSON.parse(localStorage.getItem(STORE) || '{}')); }
  catch { state = structuredClone(defaults); }
  state.settings = Object.assign({}, defaults.settings, state.settings);
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));

  let DATA = null;
  let session = null; // { routineId, items, index, counts }

  /* ---------- Helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmtTime = (d) => d ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '–';
  const chapter = (id) => DATA.chapters.find((c) => c.id === id);
  const routine = (id) => DATA.routines.find((r) => r.id === id);
  const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* not supported */ } };

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function applyTheme() {
    const s = state.settings;
    const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.setProperty('--ar-size', `${s.arSize}px`);
  }

  function routineItems(r) {
    const ch = chapter(r.chapter);
    const idx = r.pick || ch.items.map((_, i) => i);
    return idx.map((i) => ({ ...ch.items[i], chapter: ch.id, pos: i + 1 }));
  }

  function estimateMinutes(items) {
    let secs = 0;
    for (const it of items) secs += Math.max(1.6, it.ar.length / 20) * it.n;
    return Math.max(1, Math.round(secs / 60));
  }

  /* ---------- Prayer windows ---------- */
  function prayerTimes(date = new Date()) {
    const s = state.settings;
    if (window.adhan && s.lat != null && s.lng != null) {
      try {
        const coords = new adhan.Coordinates(s.lat, s.lng);
        const params = (adhan.CalculationMethod[s.method] || adhan.CalculationMethod.MuslimWorldLeague)();
        params.madhab = s.madhab === 'Hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
        const p = new adhan.PrayerTimes(coords, date, params);
        return { fajr: p.fajr, sunrise: p.sunrise, dhuhr: p.dhuhr, asr: p.asr, maghrib: p.maghrib, isha: p.isha, real: true };
      } catch { /* fall through to estimates */ }
    }
    const at = (h, m) => { const d = new Date(date); d.setHours(h, m, 0, 0); return d; };
    return { fajr: at(5, 0), sunrise: at(6, 15), dhuhr: at(12, 15), asr: at(15, 30), maghrib: at(18, 0), isha: at(19, 30), real: false };
  }

  function windows(now = new Date()) {
    const p = prayerTimes(now);
    const [bh, bm] = (state.settings.bedtime || '22:30').split(':').map(Number);
    const bed = new Date(now); bed.setHours(bh, bm, 0, 0);
    return {
      wake: [p.fajr, p.dhuhr],
      morning: [p.fajr, p.dhuhr],
      evening: [p.asr, p.isha],
      sleep: [new Date(Math.min(p.isha, bed)), addDays(p.fajr, 1)],
      salah: [null, null],
      times: p,
    };
  }
  const isOpen = (w, now = new Date()) => w[0] && now >= w[0] && now < w[1];

  /* ---------- Rings ---------- */
  function ring(pct, color, done) {
    const r = 19, c = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 46 46" aria-hidden="true">
      <circle class="track" cx="23" cy="23" r="${r}"/>
      <circle class="fill" cx="23" cy="23" r="${r}" stroke="${color}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/>
      ${done ? '<path class="check" d="M16 23.5l5 5 9-10"/>' : ''}
    </svg>`;
  }

  function dayPie(key) {
    const entry = state.log[key] || {};
    const parts = TRACKED.map((id, i) => {
      const on = !!entry[id];
      const a0 = (i / 4) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / 4) * 2 * Math.PI - Math.PI / 2;
      const R = 15, cx = 17, cy = 17, g = 0.09;
      const x0 = cx + R * Math.cos(a0 + g), y0 = cy + R * Math.sin(a0 + g);
      const x1 = cx + R * Math.cos(a1 - g), y1 = cy + R * Math.sin(a1 - g);
      return `<path d="M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${on ? ROUTINE_STYLE[id].color : 'var(--surface-2)'}"/>`;
    }).join('');
    return `<svg class="pie" viewBox="0 0 34 34" aria-hidden="true">${parts}</svg>`;
  }

  /* ---------- Views ---------- */
  function greeting(now) {
    const h = now.getHours();
    if (h < 12) return 'Sabah al-khayr';
    if (h < 17) return 'Assalamu alaikum';
    return 'Masa al-khayr';
  }

  function hijri(now) {
    try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(now); }
    catch { return ''; }
  }

  function renderToday() {
    const now = new Date();
    const key = dayKey(now);
    const w = windows(now);
    const doneToday = state.log[key] || {};
    const open = TRACKED.filter((id) => isOpen(w[id], now) && !doneToday[id]);
    const next = open[0];

    const cards = DATA.routines.map((r) => {
      const st = ROUTINE_STYLE[r.id];
      const items = routineItems(r);
      const done = r.id === 'salah' ? false : !!doneToday[r.id];
      const salahCount = state.salah[key] || 0;
      const isNow = isOpen(w[r.id], now) && !done;
      const meta = r.id === 'salah'
        ? `${items.length} adhkar · ${salahCount}/5 prayers today`
        : `${items.length} adhkar · about ${estimateMinutes(items)} min${w[r.id][0] ? ` · ${fmtTime(w[r.id][0])}–${fmtTime(w[r.id][1])}` : ''}`;
      const pct = r.id === 'salah' ? Math.min(1, salahCount / 5) : (done ? 1 : 0);
      return `<a class="routine clay tappable ${done ? 'done' : ''}" href="#/session/${r.id}">
        <span class="badge" style="background:${st.color}">${ICONS[st.icon]}</span>
        <span>
          <h3>${esc(r.name)}</h3>
          <p class="ar-title" lang="ar" dir="rtl">${esc(r.ar)}</p>
          <p class="meta">${meta}</p>
          ${isNow ? '<span class="tag-now">Open now</span>' : ''}
        </span>
        ${ring(pct, st.color, done)}
      </a>`;
    }).join('');

    const week = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6)).map((d) => `
      <div class="day ${dayKey(d) === key ? 'today' : ''}">${dayPie(dayKey(d))}<span>${d.toLocaleDateString([], { weekday: 'narrow' })}</span></div>`).join('');

    const completeCount = TRACKED.filter((id) => doneToday[id]).length;
    const nowLine = next
      ? `<span class="pill clay-pressed"><span class="dot"></span>${esc(routine(next).name)} is open now</span>`
      : `<span class="pill clay-pressed"><span class="dot" style="background:var(--gold)"></span>${completeCount}/4 routines done today</span>`;
    const locLine = w.times.real ? '' : `<a class="pill clay-pressed" href="#/settings">Set your location for prayer-time windows</a>`;

    view.innerHTML = `<section class="view">
      <div class="hero clay">
        <div class="hero-blob"></div>
        <h1 class="greet">${greeting(now)}</h1>
        <p class="dates">${now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })} · ${esc(hijri(now))}</p>
        <div class="now">${nowLine}${locLine}</div>
      </div>
      <div class="section-title"><h2>Today’s fortress</h2><span class="muted">${completeCount}/4</span></div>
      <div class="stack">${cards}</div>
      <div class="section-title"><h2>This week</h2><a href="#/progress">See progress</a></div>
      <div class="week clay">${week}</div>
      ${installCard()}
    </section>`;
    bindInstall();
  }

  /* ---------- HadeethEnc explanations ---------- */
  // Hadith text, explanation and benefits from HadeethEnc.com, shown unchanged and with their source.
  let EXPLAIN = null;
  function explainPanel(chapterId, itemIndex) {
    if (!EXPLAIN) return '';
    const id = EXPLAIN.matches[`${chapterId}:${itemIndex}`];
    const h = id && EXPLAIN.hadiths[id];
    if (!h) return '';
    const hints = h.hints.length ? `<h4>Benefits</h4><ul>${h.hints.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    return `<details class="explain clay-pressed">
      <summary>${ICONS.book}<span>Meaning and benefits</span></summary>
      <div class="explain-body">
        <h4>The hadith</h4>
        <p>${esc(h.hadeeth)}</p>
        <p class="explain-meta">${esc(h.attribution)} · ${esc(h.grade)}</p>
        <h4>Explanation</h4>
        <p>${esc(h.explanation)}</p>
        ${hints}
        <p class="explain-src">Source: <a href="${esc(h.url)}" target="_blank" rel="noopener">HadeethEnc.com</a>, Encyclopedia of Translated Prophetic Hadiths. Text shown unchanged.</p>
      </div>
    </details>`;
  }

  function startSession(id) {
    const r = routine(id);
    if (!r) return location.hash = '#/';
    if (!session || session.routineId !== id) {
      const items = routineItems(r);
      session = { routineId: id, items, index: 0, counts: items.map(() => 0) };
    }
    renderSession();
  }

  function renderSession() {
    const r = routine(session.routineId);
    const st = ROUTINE_STYLE[r.id];
    const { items, index, counts } = session;
    if (index >= items.length) return renderDone();
    const it = items[index];
    const pct = ((index) / items.length) * 100;
    const target = it.n;
    const c = counts[index];
    const complete = c >= target;
    const eveNote = r.id === 'evening' && it.eve
      ? `<div class="note clay-pressed"><span class="muted">In the evening, say:</span><span class="ar-note" lang="ar" dir="rtl">${esc(it.eve.replace(/^وإذا أمسى قال:\s*/, ''))}</span></div>` : '';

    view.innerHTML = `<section class="view">
      <div class="session-head">
        <a href="#/" class="icon-btn clay-sm" aria-label="Back to today">${ICONS.back}</a>
        <span class="badge" style="width:46px;height:46px;border-radius:16px;display:grid;place-items:center;color:#fff;background:${st.color}">${ICONS[st.icon].replace('<svg', '<svg width="24" height="24"')}</span>
        <div><h1>${esc(r.name)}</h1><p class="muted">${index + 1} of ${items.length}</p></div>
      </div>
      <div class="progressbar clay-pressed"><span style="width:${pct}%;background:${st.color}"></span></div>
      <article class="dhikr clay">
        ${eveNote}
        <p class="ar" lang="ar" dir="rtl" ${eveNote ? 'style="opacity:.55;font-size:calc(var(--ar-size)*.8)"' : ''}>${esc(it.ar)}</p>
        ${state.settings.showEn && it.en ? `<p class="en">${esc(it.en)}</p>` : ''}
        <p class="ref">Hisn al-Muslim · chapter ${it.chapter}, no. ${it.pos}</p>
        ${explainPanel(it.chapter, it.pos - 1)}
      </article>
      <p class="hint">${complete ? 'Done. Move on when you’re ready.' : target > 1 ? `Tap the circle after each repetition (${target}×)` : 'Tap the circle when you’ve said it'}</p>
      <div class="dock clay">
        <button class="clay-btn ghost" id="prev" ${index === 0 ? 'disabled' : ''}>Back</button>
        <button class="counter ${complete ? 'complete' : ''}" id="tap" aria-label="Count one repetition">
          <span><strong>${Math.min(c, target)}</strong><small>of ${target}</small></span>
        </button>
        <button class="clay-btn ${complete ? '' : 'ghost'}" id="next">${index === items.length - 1 ? 'Finish' : complete ? 'Next' : 'Skip'}</button>
      </div>
    </section>`;

    $('#tap').addEventListener('click', () => {
      if (counts[index] >= target) return;
      counts[index]++;
      if (counts[index] >= target) vibrate([30, 60, 30]); else vibrate(12);
      const btn = $('#tap');
      btn.querySelector('strong').textContent = counts[index];
      if (counts[index] >= target) { renderSession(); }
    });
    $('#prev').addEventListener('click', () => { session.index = Math.max(0, index - 1); renderSession(); window.scrollTo(0, 0); });
    $('#next').addEventListener('click', () => { session.index = index + 1; renderSession(); window.scrollTo(0, 0); });
  }

  function renderDone() {
    const r = routine(session.routineId);
    const key = dayKey();
    if (r.id === 'salah') {
      state.salah[key] = Math.min(5, (state.salah[key] || 0) + 1);
    } else {
      state.log[key] = Object.assign({}, state.log[key], { [r.id]: true });
    }
    save();
    session = null;
    const msg = r.id === 'salah' ? `After-salah adhkar logged (${state.salah[key]}/5 today).` : `${r.name} complete for today.`;
    view.innerHTML = `<section class="view">
      <div class="done-card clay">
        <img class="emblem" src="/icons/logo.svg" alt="">
        <h1 class="big">Barak Allahu feek</h1>
        <p class="muted">${esc(msg)}</p>
        <p class="muted" style="margin-top:8px">“The likeness of the one who remembers his Lord and the one who does not is like the living and the dead.” (Bukhari 6407)</p>
        <div style="margin-top:22px;display:grid;gap:12px">
          <a class="clay-btn" href="#/">Back to today</a>
          <a class="clay-btn ghost" href="#/progress">See this week</a>
        </div>
      </div>
    </section>`;
    vibrate([40, 80, 40]);
  }

  let libFilter = { tier: 'all', q: '' };
  function renderLibrary() {
    const chips = TIERS.map((t) => `<button class="chip clay-sm ${libFilter.tier === t.id ? 'on' : ''}" data-tier="${t.id}">${t.name}</button>`).join('');
    view.innerHTML = `<section class="view">
      <h1 style="margin-top:12px;font-size:26px">Library</h1>
      <p class="muted" style="margin-top:4px">All 132 chapters of Hisn al-Muslim, plus extra duas</p>
      <label class="search clay-pressed">${ICONS.search}<input id="q" type="search" placeholder="Search: anxiety, travel, rain…" value="${esc(libFilter.q)}" aria-label="Search chapters"></label>
      <div class="chips">${chips}</div>
      <div class="list" id="chapters" style="margin-top:12px"></div>
    </section>`;
    const draw = () => {
      const q = libFilter.q.trim().toLowerCase();
      const list = DATA.chapters.filter((c) => (libFilter.tier === 'all' || c.tier === libFilter.tier) &&
        (!q || c.en.toLowerCase().includes(q) || c.ar.includes(q) || String(c.id) === q ||
          c.items.some((i) => i.en.toLowerCase().includes(q))));
      $('#chapters').innerHTML = list.length ? list.map((c) => `
        <a class="chapter-row clay-sm tappable" href="#/chapter/${c.id}">
          <span class="num clay-pressed">${c.extra ? '+' : c.id}</span>
          <span><h3>${esc(c.en)}</h3><p class="ar-sub" lang="ar">${esc(c.ar)}</p></span>
          <span class="count">${c.items.length}</span>
        </a>`).join('') : '<p class="muted" style="text-align:center;padding:30px">No chapters match that search.</p>';
    };
    draw();
    $('#q').addEventListener('input', (e) => { libFilter.q = e.target.value; draw(); });
    view.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { libFilter.tier = b.dataset.tier; renderLibrary(); }));
  }

  function renderChapter(id) {
    const c = chapter(Number(id));
    if (!c) return (location.hash = '#/library');
    view.innerHTML = `<section class="view">
      <div class="session-head">
        <a href="#/library" class="icon-btn clay-sm" aria-label="Back to library">${ICONS.back}</a>
        <div><p class="muted">${c.extra ? 'Extra dua · not part of Hisn al-Muslim' : `Chapter ${c.id}`}</p><h1>${esc(c.en)}</h1></div>
      </div>
      <p class="ar-sub" lang="ar" dir="rtl" style="font-family:Amiri,serif;font-size:22px;margin:12px 4px 18px;color:var(--ink-soft)">${esc(c.ar)}</p>
      <div class="stack">${c.items.map((it, i) => `
        <article class="dhikr clay">
          <p class="ar" lang="ar" dir="rtl">${esc(it.ar)}</p>
          ${it.eve ? `<div class="note clay-pressed"><span class="ar-note" lang="ar" dir="rtl">${esc(it.eve)}</span></div>` : ''}
          ${it.tr ? `<p class="tr">${esc(it.tr)}</p>` : ''}
          ${state.settings.showEn && it.en ? `<p class="en">${esc(it.en)}</p>` : ''}
          <span class="item-count clay-pressed">${it.n > 1 ? `Repeat ${it.n}×` : 'Once'}</span>
          <p class="ref">${c.extra ? 'Extra dua, added to this app' : `Hisn al-Muslim · chapter ${c.id}, no. ${i + 1}`}</p>
          ${c.extra ? '' : explainPanel(c.id, i)}
        </article>`).join('')}
      </div>
    </section>`;
  }

  function streak() {
    let n = 0, d = new Date();
    const any = (k) => TRACKED.some((id) => state.log[k] && state.log[k][id]);
    if (!any(dayKey(d))) d = addDays(d, -1);
    while (any(dayKey(d))) { n++; d = addDays(d, -1); }
    return n;
  }

  function renderProgress() {
    const now = new Date();
    const days = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));
    const last30 = Array.from({ length: 30 }, (_, i) => dayKey(addDays(now, -i)));
    const total30 = last30.reduce((s, k) => s + TRACKED.filter((id) => state.log[k] && state.log[k][id]).length, 0);
    const activeDays = last30.filter((k) => TRACKED.some((id) => state.log[k] && state.log[k][id])).length;

    const rows = TRACKED.map((id) => {
      const r = routine(id);
      return `<tr><th class="rname">${esc(r.name.replace(' adhkar', ''))}</th>${days.map((d) => {
        const on = state.log[dayKey(d)] && state.log[dayKey(d)][id];
        return `<td><div class="cell ${on ? 'on' : ''}" style="${on ? `background:${ROUTINE_STYLE[id].color}` : ''}" title="${d.toDateString()}"></div></td>`;
      }).join('')}</tr>`;
    }).join('');

    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // Monday first
    const monthCells = [];
    for (let i = 0; i < lead; i++) monthCells.push('<span></span>');
    for (let d = 1; d <= daysInMonth; d++) {
      const k = dayKey(new Date(now.getFullYear(), now.getMonth(), d));
      const n = TRACKED.filter((id) => state.log[k] && state.log[k][id]).length;
      const bg = n ? `color-mix(in srgb, var(--accent) ${25 + n * 18}%, var(--surface-2))` : 'var(--surface-2)';
      monthCells.push(`<span class="m ${n ? 'clay-sm' : 'clay-pressed'}" style="background:${bg};${n >= 3 ? 'color:var(--accent-ink)' : ''}">${d}</span>`);
    }

    view.innerHTML = `<section class="view">
      <h1 style="margin-top:12px;font-size:26px">Progress</h1>
      <p class="muted" style="margin-top:4px">Consistency over perfection. Every ring counts.</p>
      <div class="stats" style="margin-top:20px">
        <div class="stat clay"><strong>${streak()}</strong><span>day run</span></div>
        <div class="stat clay"><strong>${activeDays}</strong><span>active days (30)</span></div>
        <div class="stat clay"><strong>${total30}</strong><span>routines (30)</span></div>
      </div>
      <div class="section-title"><h2>Last 7 days</h2></div>
      <div class="grid-week clay"><table>
        <thead><tr><th></th>${days.map((d) => `<th>${d.toLocaleDateString([], { weekday: 'short' })}</th>`).join('')}</tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="section-title"><h2>${now.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h2></div>
      <div class="month clay">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span class="wd">${x}</span>`).join('')}${monthCells.join('')}</div>
    </section>`;
  }

  function renderSettings() {
    const s = state.settings;
    const t = prayerTimes();
    const opts = Object.entries(METHODS).map(([k, v]) => `<option value="${k}" ${s.method === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
    view.innerHTML = `<section class="view">
      <div class="session-head">
        <a href="#/" class="icon-btn clay-sm" aria-label="Back to today">${ICONS.back}</a>
        <h1 style="font-size:24px">Settings</h1>
      </div>

      <div class="section-title"><h2>Prayer-time windows</h2></div>
      <div class="form clay">
        <div class="field">
          <span class="lbl">Location</span>
          <button class="clay-btn" id="locate">Use my location</button>
          <span class="help">${s.lat != null ? `Using ${esc(s.place || `${s.lat.toFixed(2)}, ${s.lng.toFixed(2)}`)}. ` : 'Not set yet, so the app uses typical times. '}Your location stays on this device.</span>
        </div>
        <div class="row">
          <div class="field"><label for="lat">Latitude</label><input class="input clay-pressed" id="lat" inputmode="decimal" value="${s.lat ?? ''}" placeholder="6.93"></div>
          <div class="field"><label for="lng">Longitude</label><input class="input clay-pressed" id="lng" inputmode="decimal" value="${s.lng ?? ''}" placeholder="79.85"></div>
        </div>
        <div class="field"><label for="method">Calculation method</label><select class="input clay-pressed" id="method">${opts}</select></div>
        <div class="field"><label for="madhab">Asr time</label><select class="input clay-pressed" id="madhab">
          <option value="Shafi" ${s.madhab === 'Shafi' ? 'selected' : ''}>Standard (Shafi, Maliki, Hanbali)</option>
          <option value="Hanafi" ${s.madhab === 'Hanafi' ? 'selected' : ''}>Hanafi</option></select></div>
        <div class="field"><label for="bedtime">Usual bedtime</label><input class="input clay-pressed" id="bedtime" type="time" value="${esc(s.bedtime)}"></div>
        <div class="times">
          ${[['Fajr', t.fajr], ['Sunrise', t.sunrise], ['Dhuhr', t.dhuhr], ['Asr', t.asr], ['Maghrib', t.maghrib], ['Isha', t.isha]].map(([n, v]) => `<div class="time clay-pressed">${n}<b>${fmtTime(v)}</b></div>`).join('')}
        </div>
        <p class="help">Morning adhkar open from Fajr to Dhuhr, evening adhkar from Asr to Isha, sleep adhkar from Isha or your bedtime.${t.real ? '' : ' These are placeholder times until you set a location.'}</p>
      </div>

      <div class="section-title"><h2>Reading</h2></div>
      <div class="form clay">
        <div class="switch"><span class="lbl">Show English translation</span><button class="toggle clay-pressed" role="switch" id="showEn" aria-checked="${s.showEn}"></button></div>
        <div class="field"><label for="arSize">Arabic text size</label><input type="range" id="arSize" min="22" max="44" step="2" value="${s.arSize}">
          <p lang="ar" dir="rtl" style="font-family:Amiri,serif;font-size:var(--ar-size);line-height:1.8">سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</p></div>
        <div class="field"><label for="theme">Theme</label><select class="input clay-pressed" id="theme">
          <option value="auto" ${s.theme === 'auto' ? 'selected' : ''}>Match my device</option>
          <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light</option>
          <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark</option></select></div>
      </div>

      <div class="section-title"><h2>Your data</h2></div>
      <div class="form clay">
        <p class="help">Progress is stored only in this browser. Nothing is sent to a server.</p>
        <div class="row">
          <button class="clay-btn ghost" id="export">Export</button>
          <button class="clay-btn ghost" id="reset">Reset progress</button>
        </div>
      </div>

      <div class="section-title"><h2>About</h2></div>
      <div class="about clay">
        <p><b style="color:var(--ink)">Hisn Daily</b> turns the daily adhkar of <i>Hisn al-Muslim</i> (Fortress of the Muslim) by Sa'id ibn Ali ibn Wahf al-Qahtani into calm, simple habits.</p>
        <p>Arabic text and English translation come from the open <a href="https://github.com/YousefAsalya/Islamic-Pro-azkar-API" target="_blank" rel="noopener">Islamic Pro Azkar API</a> dataset (MIT licence), compiled from hisnmuslim.com. Read the book with full hadith references on <a href="https://sunnah.com/hisn" target="_blank" rel="noopener">sunnah.com</a>.</p>
        <p>Hadith explanations and benefits come from <a href="https://hadeethenc.com" target="_blank" rel="noopener">HadeethEnc.com</a>, by the team behind <a href="https://islamhouse.com" target="_blank" rel="noopener">IslamHouse.com</a>, and are shown unchanged.</p>
        <p>Prayer times are calculated on your device with <a href="https://github.com/batoulapps/adhan-js" target="_blank" rel="noopener">adhan-js</a>. Please check wording and times with a trusted local source.</p>
      </div>
    </section>`;

    const num = (v) => (v === '' || isNaN(Number(v)) ? null : Number(v));
    const commit = () => { save(); applyTheme(); };
    $('#locate').addEventListener('click', () => {
      if (!navigator.geolocation) return toast('Location is not available in this browser');
      $('#locate').textContent = 'Locating…';
      navigator.geolocation.getCurrentPosition((pos) => {
        s.lat = +pos.coords.latitude.toFixed(4); s.lng = +pos.coords.longitude.toFixed(4); s.place = '';
        commit(); toast('Location saved'); renderSettings();
      }, () => { toast('Could not get your location'); $('#locate').textContent = 'Use my location'; }, { timeout: 10000 });
    });
    const coordChange = () => {
      const la = num($('#lat').value), lo = num($('#lng').value);
      if (la != null && lo != null && Math.abs(la) <= 90 && Math.abs(lo) <= 180) { s.lat = la; s.lng = lo; s.place = ''; commit(); renderSettings(); toast('Location saved'); }
    };
    $('#lat').addEventListener('change', coordChange);
    $('#lng').addEventListener('change', coordChange);
    $('#method').addEventListener('change', (e) => { s.method = e.target.value; commit(); renderSettings(); });
    $('#madhab').addEventListener('change', (e) => { s.madhab = e.target.value; commit(); renderSettings(); });
    $('#bedtime').addEventListener('change', (e) => { s.bedtime = e.target.value || '22:30'; commit(); });
    $('#showEn').addEventListener('click', (e) => { s.showEn = !s.showEn; e.currentTarget.setAttribute('aria-checked', s.showEn); commit(); });
    $('#arSize').addEventListener('input', (e) => { s.arSize = Number(e.target.value); commit(); });
    $('#theme').addEventListener('change', (e) => { s.theme = e.target.value; commit(); });
    $('#export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `hisn-daily-${dayKey()}.json` });
      a.click(); URL.revokeObjectURL(a.href);
    });
    $('#reset').addEventListener('click', () => {
      if (!confirm('Clear all progress on this device? Settings stay.')) return;
      state.log = {}; state.salah = {}; save(); toast('Progress cleared');
    });
  }

  /* ---------- Install prompt ---------- */
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; if (location.hash === '' || location.hash === '#/') renderToday(); });
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function installCard() {
    if (standalone()) return '';
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferredInstall) return `<div class="install clay" style="margin-top:22px"><img src="/icons/logo.svg" width="44" height="44" alt=""><p>Add Hisn Daily to your home screen for a calm, app-like experience.</p><button class="clay-btn" id="install">Install</button></div>`;
    if (ios) return `<div class="install clay" style="margin-top:22px"><img src="/icons/logo.svg" width="44" height="44" alt=""><p>To install: tap Share, then “Add to Home Screen”.</p></div>`;
    return '';
  }
  function bindInstall() {
    const b = $('#install');
    if (b) b.addEventListener('click', async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; renderToday(); });
  }

  /* ---------- Router ---------- */
  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    const tab = parts[0] || 'today';
    document.body.classList.toggle('focus', tab === 'session');
    document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === (tab === 'chapter' ? 'library' : tab)));
    switch (tab) {
      case 'session': startSession(parts[1]); break;
      case 'library': renderLibrary(); break;
      case 'chapter': renderChapter(parts[1]); break;
      case 'progress': renderProgress(); break;
      case 'settings': renderSettings(); break;
      default: renderToday();
    }
    if (tab !== 'session') window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }

  async function boot() {
    applyTheme();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    view.innerHTML = '<p class="muted" style="text-align:center;padding:60px">Loading…</p>';
    try {
      DATA = await (await fetch('/data/hisn.json')).json();
    } catch {
      view.innerHTML = '<p class="muted" style="text-align:center;padding:60px">Could not load the adhkar. Check your connection and reload.</p>';
      return;
    }
    window.addEventListener('hashchange', route);
    route();
    // Explanations are optional: load them after the first screen, then redraw so panels appear.
    fetch('/data/hadeethenc-en.json').then((r) => r.json()).then((x) => {
      EXPLAIN = x;
      const tab = (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
      if (tab === 'chapter') route();
      else if (tab === 'session' && session) renderSession();
    }).catch(() => {});
    // Refresh the Today view when a window opens or the day changes.
    setInterval(() => { if (!location.hash || location.hash === '#/') renderToday(); }, 60 * 1000);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  boot();
})();
