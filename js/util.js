// Small helpers, icons and what is saved on this device.
'use strict';
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else if (v === true) el.setAttribute(k, ''); else el.setAttribute(k, v);
  }
  el.append(...kids.flat(9).filter(k => k != null && k !== false)); return el;
}
function svgEl(s) { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; }
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false));
const $ = (s, r = document) => r.querySelector(s);
const ICONS = {
  search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>', star: '<path d="m12 3.500 2.600 5.600 6 .7-4.500 4.100 1.200 6L12 17l-5.300 2.900 1.200-6L3.400 9.800l6-.7z"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4.500 3.800-6.500 7.500-6.500s6.700 2 7.500 6.500"/>',
  gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M5.600 18.400l2.200-2.200M16.200 7.800l2.200-2.200"/>', pin: '<path d="M12 21.500s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9.500" r="2.500"/>', pound: '<path d="M17 7.500A4 4 0 0 0 9.500 9v7.500c0 1.500-1 3-2.500 3.500h11M6.500 13H14"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', cap: '<path d="M2.500 9 12 5l9.500 4L12 13zM6.500 11v5c3 2.500 8 2.500 11 0v-5M21.500 9v6"/>', check: '<path d="m4.500 12.500 5 5L19.500 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M14.500 5 7.500 12l7 7"/>', fwd: '<path d="m9.500 5 7 7-7 7"/>', down: '<path d="m5 9.500 7 7 7-7"/>',
  refresh: '<path d="M19.500 8A8.300 8.300 0 1 0 20.500 13M20 3.500V8h-4.500"/>', plus: '<path d="M12 5v14M5 12h14"/>', out: '<path d="M13.500 4.500h6v6M19.500 4.500 11 13M9 5H5v14h14v-4"/>', tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 2.500 3 14.500 0 17M12 3.500c-3 2.500-3 14.500 0 17"/>', minus: '<path d="M5 12h14"/>', alert: '<path d="M12 4 21.500 20h-19zM12 10v4.500M12 17v.5"/>', hide: '<path d="M3 3l18 18M10 5.800A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a15 15 0 0 1-3 3.700M6.500 7.500A15 15 0 0 0 2.500 12S6 18.500 12 18.500c1.500 0 2.800-.4 4-1"/>'
};
const icon = n => svgEl(`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.alert}</svg>`);
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const niceDates = new Map(), niceDate = k => { let t = niceDates.get(k); if (!t) niceDates.set(k, t = new Date(k + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })); return t; };
const daysTo = k => Math.round((new Date(k + 'T12:00') - new Date(dayKey() + 'T12:00')) / 864e5);
const plural = (n, w) => `${n.toLocaleString('en-GB')} ${w}${n === 1 ? '' : 's'}`;
const money = n => '£' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const months = m => { const y = Math.floor(m / 12), r = m % 12; return [y ? plural(y, 'year') : '', r ? plural(r, 'month') : ''].filter(Boolean).join(' ') || 'Not stated'; };

// Everything about the person stays here, on their own device.
const Store = {
  KEY: 'apprenticefinder', data: null,
  read(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } },
  load() {
    const d = this.read(this.KEY) || {};
    this.data = {
      me: Object.assign({ setup: 0, place: null, stage: '', stageSet: '', age: '', g: [], a: [], x: [], sk: [], lic: false, dis: false }, d.me),
      want: Object.assign({ dist: 20, levels: [], pay: 0, routes: [], words: '', avoid: '', start: '', long: 0, nopay: true, short: false, sort: 'best', dc: false }, d.want),
      saved: d.saved || {}, hidden: d.hidden || {}, theme: d.theme || 'auto'
    };
  },
  save() { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 200); },
  flush() { clearTimeout(this.timer); try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* storage is full or turned off */ } },
  reset() { this.data = null; localStorage.removeItem(this.KEY); this.load(); }
};
Store.load();
addEventListener('pagehide', () => Store.flush()); document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flush(); });

// The list of adverts: the newest copy is kept on the device, so the app opens without the internet.
const Adverts = {
  URL: /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '../data/vacancies.json' : 'https://raw.githubusercontent.com/jacwhylj004-sketch/apprentice-finder/data/vacancies.json',
  list: [], made: '', byId: new Map(), error: '', busy: false,
  db() { return new Promise((ok, no) => { const r = indexedDB.open('apprenticefinder', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async kv(mode, f) { const d = await this.db(); try { return await new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } },
  use(d) {
    if (!d || d.format !== 1 || !Array.isArray(d.list)) return false;
    this.made = d.made; this.routes = d.routes; this.list = d.list; this.byId = new Map(d.list.map(v => [v.id, v])); Match.prepare(d.list); return true;
  },
  async start() {
    try { this.use(await this.kv('readonly', s => s.get('list'))); } catch (e) { /* no copy yet */ }
    if (!this.list.length && window.AndroidApp) try { const r = await fetch('data/first.json'); if (r.ok) { const d = await r.json(); if (this.use(d)) await this.kv('readwrite', k => k.put(d, 'list')); } } catch (e) { /* not in this edition */ }
  },
  age() { return this.made ? (Date.now() - new Date(this.made)) / 36e5 : Infinity; },
  async refresh() {
    if (this.busy) return false; this.busy = true; this.error = '';
    try {
      let r; try { r = await fetch(this.URL + '?t=' + Math.floor(Date.now() / 6e4), { cache: 'no-store' }); } catch (e) { throw new Error('Could not get the newest list. Check your internet connection.'); }
      if (!r.ok) throw new Error(r.status === 404 ? 'The list of apprenticeships has not been published yet.' : `The list could not be downloaded (error ${r.status}). Try again later.`);
      const d = await r.json(); if (this.made && d.made < this.made) return true; if (!this.use(d)) throw new Error('This list needs a newer version of the app. Look in Settings for an update.');
      try { await this.kv('readwrite', s => s.put(d, 'list')); } catch (e) { /* it still works until the app is closed */ }
      return true;
    } catch (e) { this.error = e instanceof SyntaxError ? 'The list arrived damaged. Try again.' : e.message; return false; } finally { this.busy = false; }
  }
};
