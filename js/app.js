// The screens, moving between them, and updates.
'use strict';
let curPath = '', shown = 20, filtersOpen = false, listTop = 0;
const D = () => Store.data;
const main = h('main', { id: 'main', tabindex: '-1' });
const NAV = [['find', 'Find', 'search'], ['saved', 'Saved', 'star'], ['sites', 'More sites', 'globe'], ['you', 'You', 'person'], ['settings', 'Settings', 'gear']];
const navEl = h('nav', { class: 'nav', 'aria-label': 'Main' }, h('div', { class: 'brand', 'aria-hidden': 'true' }, h('img', { class: 'lplate', src: 'icons/icon-192.png', alt: '' }), h('b', {}, 'Apprentice Finder')), NAV.map(([p, l, i]) => h('a', { href: '#/' + p, 'data-p': p }, icon(i), h('span', {}, l))));

function ask(title, text, yes = 'OK', no = 'Cancel') { return new Promise(ok => { const d = h('dialog', { class: 'ask' }, h('h2', {}, title), h('p', {}, text), h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => d.close() }, no), h('button', { class: 'btn primary', onclick: () => { d.ok = true; d.close(); } }, yes))); d.addEventListener('close', () => { d.remove(); ok(!!d.ok); }); document.body.append(d); d.showModal(); }); }
function toast(text) { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = h('div', { class: 'toast', role: 'status' }, text); document.body.append(t); setTimeout(() => t.remove(), 3200); }
function go(path) { const to = '#/' + path; if (location.hash === to) route(); else location.hash = to; }
function route() {
  const path = location.hash.replace(/^#\/?/, '') || 'find', [a, b] = path.split('/');
  if (curPath === 'find') listTop = scrollY; else if (curPath === 'search' && Hunt.result) Hunt.top = scrollY;
  curPath = path; Updates.show = () => {}; Pages.refreshed = null;
  let el; try { el = (Pages[a] || Pages.find)(b && decodeURIComponent(b)); } catch (e) { console.error(e); el = h('div', { class: 'empty' }, h('p', {}, 'Something went wrong on this page.'), h('button', { class: 'btn', onclick: () => go('find') }, 'Go to Find')); }
  main.replaceChildren(el); document.body.classList.toggle('inner', a === 'job');
  const tab = a === 'job' || a === 'search' ? 'find' : a; navEl.querySelectorAll('a').forEach(x => x.dataset.p === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  scrollTo(0, path === 'find' ? listTop : path === 'search' ? Hunt.top : 0); const t = $('h1', main); document.title = (t ? t.textContent + ' · ' : '') + 'Apprentice Finder';
}
window.appBack = () => { const d = $('dialog[open]'); if (d) { d.close(); return true; } if (curPath === 'find' && filtersOpen) { filtersOpen = false; route(); return true; } if (curPath === 'find') return false; if (curPath.startsWith('job/') && history.length > 1) { history.back(); return true; } go('find'); return true; };
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) window.appBack(); });

// --- shared pieces
const head = (title, sub, back) => h('header', { class: 'head' }, back ? h('button', { class: 'ic backb', 'aria-label': 'Back', onclick: () => window.appBack() }, icon('back')) : null, h('div', {}, h('h1', {}, title), sub ? h('p', { class: 'dim' }, sub) : null));
const proCon = (good, bad, cls = '') => h('ul', { class: 'pc ' + cls }, good.map(t => h('li', { class: 'g' }, icon('check'), t)), bad.map(t => h('li', { class: 'b' }, icon('x'), t)));
const LEVEL = { 2: ['Level 2', 'like GCSEs'], 3: ['Level 3', 'like A levels'], 4: ['Level 4', 'like first year of uni'], 5: ['Level 5', 'like a foundation degree'], 6: ['Level 6', 'degree'], 7: ['Level 7', 'master’s'] };
const payText = v => v.y ? (v.y[1] > v.y[0] ? `${money(v.y[0])} to ${money(v.y[1])}` : money(v.y[0])) + ' a year' : 'Pay not given';
const where = j => j.far != null ? `${j.far < 1 ? 'Under 1 mile' : (j.far < 10 ? j.far.toFixed(1) : Math.round(j.far)) + ' miles'}, ${j.d.at[2]}` : (j.v.nat ? 'Across the country' : j.v.p || 'Place not given');
const closes = j => j.shut == null ? 'No closing date' : j.shut < 0 ? 'Closed' : j.shut === 0 ? 'Closes today' : j.shut === 1 ? 'Closes tomorrow' : j.shut < 15 ? `Closes in ${j.shut} days` : `Closes ${niceDate(j.v.x)}`;
const badge = j => h('div', { class: 'chance k' + j.band }, h('b', {}, BANDS[j.band][0]), h('small', {}, j.stop ? 'see why' : oneIn(j.p).replace('about ', '')));
const STATUS = [['saved', 'Saved'], ['applied', 'Applied'], ['interview', 'Interview'], ['offer', 'Offer'], ['no', 'Not successful']];
const statusName = s => (STATUS.find(x => x[0] === s) || STATUS[0])[1];
function card(j) {
  const s = D().saved[j.v.id];
  return h('a', { class: 'job', href: '#/job/' + encodeURIComponent(j.v.id) }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('h3', {}, j.v.t), h('p', { class: 'emp' }, j.v.e)), badge(j)),
    h('div', { class: 'facts' }, h('span', {}, icon('pin'), where(j)), h('span', {}, icon('pound'), payText(j.v)), j.v.l ? h('span', {}, icon('cap'), LEVEL[j.v.l] ? LEVEL[j.v.l][0] : 'Level ' + j.v.l) : null, h('span', {}, icon('clock'), closes(j))),
    proCon(j.good.slice(0, 2), j.bad.slice(0, 2)), s ? h('p', {}, h('span', { class: 'mark on' }, statusName(s.st))) : null);
}
function ago() { const a = Adverts.age(); return a === Infinity ? 'not searched yet' : a < 1 ? 'searched within the last hour' : a < 48 ? `searched ${plural(Math.round(a), 'hour')} ago` : `searched ${plural(Math.round(a / 24), 'day')} ago`; }
async function refresh(say) {
  const had = Adverts.made, ok = await Adverts.refresh();
  if (!ok) { if (say) toast(Adverts.error); } else if (say) toast(Adverts.made === had ? 'You have the newest list.' : 'New list downloaded.');
  if (/^find|^saved/.test(curPath) || !curPath) if (!ok || Adverts.made !== had || say) route();
}
function segmented(list, get, set) { const el = h('div', { class: 'seg' }), paint = () => el.replaceChildren(...list.map(([v, l]) => h('button', { 'aria-pressed': String(get() === v), onclick: () => { set(v); Store.save(); paint(); } }, l))); paint(); return el; }
function toggles(list, arr, after) { return h('div', { class: 'chips' }, list.map(([v, l]) => h('button', { class: 'chip', 'aria-pressed': String(arr.includes(v)), onclick: e => { const i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); Store.save(); if (after) after(); } }, l))); }
const tick = (label, get, set, after) => h('label', { class: 'checkrow' }, h('input', { type: 'checkbox', checked: get(), onchange: e => { set(e.target.checked); Store.save(); if (after) after(); } }), label);
const ROUTE_NAMES = ['Agriculture, environmental and animal care', 'Business and administration', 'Care services', 'Catering and hospitality', 'Construction and building', 'Creative and design', 'Digital', 'Education and early years', 'Engineering and manufacturing', 'Hair and beauty', 'Health and science', 'Legal, finance and accounting', 'Protective services', 'Sales and marketing', 'Transport and logistics'];
const routeList = () => ROUTE_NAMES.map((n, i) => [i + 1, n]);

// Turns a postcode into a place, using postcodes.io (free, open government data). Only the postcode is sent.
async function lookUp(text) {
  const pc = text.toUpperCase().replace(/[^A-Z0-9]/g, ''), full = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(pc), part = /^[A-Z]{1,2}\d[A-Z\d]?$/.test(pc);
  if (!full && !part) throw new Error('That doesn’t look like a postcode. Try one like LE1 5WW, or just the first half.');
  let r; try { r = await fetch(`https://api.postcodes.io/${full ? 'postcodes' : 'outcodes'}/${pc}`); } catch (e) { throw new Error('Could not look up the postcode. Check your internet connection.'); }
  if (r.status === 404) throw new Error('That postcode was not found.'); if (!r.ok) throw new Error('The postcode service is not answering. Try again later.');
  const x = (await r.json()).result; if (x.latitude == null) throw new Error('That postcode was not found.');
  const area = Array.isArray(x.admin_district) ? x.admin_district[0] : x.admin_district; return { pc: full ? x.postcode : x.outcode, out: x.outcode, lat: x.latitude, lon: x.longitude, area: area || '' };
}
function placeField(after) {
  const inp = h('input', { type: 'text', autocomplete: 'postal-code', placeholder: 'For example LE1 5WW', value: D().me.place ? D().me.place.pc : '', 'aria-label': 'Your postcode' }), msg = h('p', { class: 'dim small', 'aria-live': 'polite' }, D().me.place ? `Measuring from ${D().me.place.pc}${D().me.place.area ? ', ' + D().me.place.area : ''}` : 'Used to work out how far away each job is.');
  const find = async () => { if (!inp.value.trim()) { D().me.place = null; Store.save(); msg.textContent = 'No postcode set, so distance is ignored.'; if (after) after(); return; } msg.textContent = 'Looking…'; msg.className = 'dim small'; try { D().me.place = await lookUp(inp.value); Store.save(); msg.textContent = `Measuring from ${D().me.place.pc}${D().me.place.area ? ', ' + D().me.place.area : ''}`; inp.value = D().me.place.pc; if (after) after(); } catch (e) { msg.textContent = e.message; msg.className = 'err small'; } };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') find(); });
  return h('div', {}, h('div', { class: 'entry' }, h('div', { class: 'sub' }, inp), h('button', { class: 'btn', onclick: find }, 'Set')), msg);
}

// "Search for me": gets the newest adverts, checks every one against what was entered, and picks out the best.
const Hunt = {
  result: null, busy: false, step: '', top: 0, label: null,
  key() { return JSON.stringify([D().me, { ...D().want, sort: '' }]); },
  say(t) { this.step = t; if (this.label) this.label.textContent = t; },
  start() { this.result = null; this.top = 0; go('search'); },
  async run() {
    if (this.busy) return; this.busy = true; let r;
    try {
      this.say('Getting the newest adverts…'); if (!Adverts.list.length) await Adverts.start(); while (Adverts.busy) await new Promise(ok => setTimeout(ok, 100));
      const key = this.key(), ok = await Adverts.refresh(), error = ok ? '' : Adverts.error;
      this.say(`Checking ${plural(Adverts.list.length, 'advert')} against what you entered…`); await new Promise(ok => setTimeout(ok, 60)); // lets the words appear first
      let seen = null; try { seen = await Adverts.kv('readonly', s => s.get('seen')); } catch (e) { /* first search */ }
      const all = Match.find().sort((a, b) => b.score - a.score), old = seen && new Set(seen), used = new Set(), twin = j => j.v.t + '|' + j.v.e;
      const pick = (n, test, order) => { const out = []; const ok = all.filter(j => !j.stop && test(j)); for (const j of order ? ok.sort(order) : ok) { if (out.length === n) break; if (used.has(twin(j))) continue; used.add(twin(j)); out.push(j); } return out; };
      const groups = [['Best for you', pick(5, () => true)]];
      if (old) groups.push(['New since your last search', pick(5, j => !old.has(j.v.id))]);
      groups.push(['Best chance of an offer', pick(3, () => true, (a, b) => b.p - a.p)], ['Best paid', pick(3, j => j.v.y && j.band >= 2, (a, b) => b.v.y[0] - a.v.y[0])]);
      if (D().me.place) groups.push(['Closest to you', pick(3, j => j.far != null && j.band >= 2, (a, b) => a.far - b.far)]);
      r = { key, error, checked: Adverts.list.length, fit: all.length, groups: groups.map(([t, l]) => [t, l.map(j => j.v.id)]) };
      if (Adverts.list.length) try { await Adverts.kv('readwrite', s => s.put(Adverts.list.map(v => v.id), 'seen')); } catch (e) { /* only means nothing is marked as new next time */ }
    } catch (e) { console.error(e); r = { key: this.key(), error: 'The search went wrong. Try again.', checked: 0, fit: 0, groups: [] }; }
    this.result = r; this.busy = false; if (curPath === 'search') route();
  }
};

const Pages = {
  search() {
    const r = Hunt.result, me = D().me, w = D().want;
    if (!r || Hunt.busy || r.key !== Hunt.key()) { Hunt.label = h('span', { role: 'status' }, Hunt.step || 'Starting…'); Hunt.run(); return h('div', {}, head('Searching for you'), h('div', { class: 'card hunt' }, h('span', { class: 'spin' }, icon('refresh')), Hunt.label)); }
    const asked = [w.dist && me.place ? `within ${w.dist} miles` : '', w.levels.length ? 'level ' + [...w.levels].sort().join(', ') : '', w.pay ? `${money(w.pay)} or more` : '', w.routes.length ? plural(w.routes.length, 'kind') + ' of work' : '', w.words.trim() ? `mentioning “${w.words.trim()}”` : '', w.start ? `starting from ${niceDate(w.start)}` : ''].filter(Boolean).join(', ');
    const missing = [!me.place ? 'postcode' : '', !me.g.length ? 'grades' : '', !me.x.length ? 'experience' : ''].filter(Boolean), change = () => { filtersOpen = true; listTop = 0; go('find'); };
    return h('div', {}, head('Found for you', `Checked ${plural(r.checked, 'advert')}. ${r.fit.toLocaleString('en-GB')} fit what you asked for${asked ? ': ' + asked : ''}.`),
      r.error ? h('p', { class: 'tip' }, r.error + (r.checked ? ` These results use the list ${ago()}.` : '')) : null,
      missing.length ? h('p', { class: 'tip' }, h('a', { href: '#/you' }, 'Add your ' + missing.join(missing.length > 2 ? ', ' : ' and ')), ' for better picks.') : null,
      h('div', { class: 'btnrow' }, h('button', { class: 'btn yellow', onclick: () => { Hunt.start(); } }, icon('search'), 'Search again'), h('button', { class: 'btn', onclick: change }, icon('tune'), 'Change filters')),
      r.checked && !r.fit ? h('p', {}, 'Nothing fits all of your filters. Try a longer distance, lower pay or more levels.') : null,
      r.groups.map(([t, ids]) => { const l = ids.map(id => Adverts.byId.get(id)).filter(v => v && !D().hidden[v.id]); return l.length ? [h('h2', {}, t), h('div', { class: 'jobs' }, l.map(v => card(Match.judge(v, me, w))))] : null; }),
      h('div', { class: 'btnrow', style: 'margin-top:22px' }, r.fit ? h('a', { class: 'btn', href: '#/find' }, `See all ${r.fit.toLocaleString('en-GB')}`) : null, h('a', { class: 'btn', href: '#/sites' }, icon('globe'), 'Search other sites too')));
  },

  find() {
    const me = D().me, want = D().want;
    if (!me.setup) return h('div', {}, h('div', { class: 'welcome' }, h('h1', {}, 'Find an apprenticeship that suits you'), h('p', {}, Adverts.list.length ? `${Adverts.list.length.toLocaleString('en-GB')} live adverts are ready to search. Tell the app your postcode, grades and experience, and it shows what is good and bad about each one, and your chance of getting it.` : 'Tell the app your postcode, grades and experience. It shows what is good and bad about each apprenticeship, and your chance of getting it.'), h('div', { class: 'btnrow' }, h('button', { class: 'btn yellow', onclick: () => go('you') }, 'Set up'), h('button', { class: 'btn', onclick: () => { me.setup = 1; Store.save(); route(); } }, 'Just look around'))), h('p', { class: 'dim small' }, 'What you enter stays on this device.'));
    const results = h('div', {}), count = h('p', { class: 'dim', 'aria-live': 'polite', style: 'margin:0' }), w = D().want;
    let timer; const later = () => { clearTimeout(timer); timer = setTimeout(() => { shown = 20; paint(); }, 150); };
    const paint = () => {
      const list = Match.find();
      count.textContent = `${plural(list.length, 'match').replace('matchs', 'matches')} from ${plural(Adverts.list.length, 'advert')}, ${ago()}`;
      paintChips();
      if (!Adverts.list.length) { fill(results, h('div', { class: 'empty' }, h('p', {}, Adverts.error || 'Getting the list of apprenticeships…'), Adverts.error ? h('button', { class: 'btn primary', onclick: () => refresh(true) }, 'Try again') : null)); return; }
      if (!list.length) { fill(results, h('div', { class: 'card' }, h('h2', {}, 'Nothing fits all of that'), h('p', {}, loosen()), h('div', { class: 'btnrow' }, want.dist ? h('button', { class: 'btn primary', onclick: () => { want.dist = want.dist >= 60 ? 0 : Math.min(100, want.dist * 2); Store.save(); route(); } }, want.dist >= 60 ? 'Look anywhere' : `Look up to ${Math.min(100, want.dist * 2)} miles away`) : null, h('button', { class: 'btn', onclick: () => clearAll() }, 'Clear all filters')))); return; }
      fill(results, h('div', { class: 'jobs' }, list.slice(0, shown).map(card)), list.length > shown ? h('div', { class: 'btnrow' }, h('button', { class: 'btn wide', onclick: () => { shown += 20; paint(); } }, `Show more (${list.length - shown} left)`)) : null);
    };
    const loosen = () => { const t = []; if (want.dist && me.place) t.push(`within ${want.dist} miles`); if (want.levels.length) t.push('at the levels you chose'); if (want.pay) t.push(`paying ${money(want.pay)} or more`); if (want.routes.length) t.push('in the kinds of work you chose'); if (want.words.trim()) t.push(`mentioning “${want.words.trim()}”`); return 'There are no live adverts ' + (t.join(', ') || 'like that') + '. Try changing one of these.'; };
    const clearAll = () => { D().want = Object.assign(D().want, { dist: 0, levels: [], pay: 0, routes: [], words: '', avoid: '', start: '', long: 0, nopay: true, short: false, dc: false }); D().hidden = {}; Store.save(); route(); };
    const chips = h('div', { class: 'quick' });
    const open = k => { filtersOpen = !(filtersOpen && !k); paintPanel(); if (k) { const x = $('#f-' + k, panel); if (x) x.scrollIntoView({ block: 'center' }); } };
    const paintChips = () => { const w = D().want, c = (k, on, t, ic) => h('button', { class: 'chip', 'aria-pressed': String(!!on), onclick: () => open(k) }, icon(ic), t); fill(chips, h('button', { class: 'chip', 'aria-expanded': String(filtersOpen), onclick: () => open() }, icon('tune'), filtersOpen ? 'Hide filters' : 'Filters'), c('dist', me.place && w.dist, me.place ? (w.dist ? `${w.dist} miles` : 'Any distance') : 'Set postcode', 'pin'), c('level', w.levels.length, w.levels.length ? 'Level ' + [...w.levels].sort().join(', ') : 'Any level', 'cap'), c('pay', w.pay, w.pay ? money(w.pay) + '+' : 'Any pay', 'pound'), c('work', w.routes.length, w.routes.length ? (w.routes.length === 1 ? ROUTE_NAMES[w.routes[0] - 1] : w.routes.length + ' kinds of work') : 'Any work', 'search')); };
    const panel = h('div', {}), paintPanel = () => {
      paintChips(); if (!filtersOpen) { fill(panel); return; }
      const DIST = [2, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 0], PAY = [0, 14000, 16000, 18000, 20000, 22000, 24000, 26000, 28000, 30000, 35000];
      const dl = h('span', {}), dr = h('input', { type: 'range', min: 0, max: DIST.length - 1, step: 1, 'aria-label': 'Distance', value: Math.max(0, DIST.indexOf(w.dist)) }), dsay = () => dl.textContent = w.dist ? `Up to ${w.dist} miles` : 'Any distance'; dr.addEventListener('input', () => { w.dist = DIST[+dr.value]; dsay(); Store.save(); later(); }); dsay();
      const pl = h('span', {}), pr = h('input', { type: 'range', min: 0, max: PAY.length - 1, step: 1, 'aria-label': 'Lowest pay', value: Math.max(0, PAY.indexOf(w.pay)) }), psay = () => pl.textContent = w.pay ? `${money(w.pay)} a year or more` : 'Any pay'; pr.addEventListener('input', () => { w.pay = PAY[+pr.value]; psay(); Store.save(); later(); }); psay();
      const txt = (k, ph) => h('input', { type: 'text', value: w[k], placeholder: ph, 'aria-label': ph, oninput: e => { w[k] = e.target.value; Store.save(); later(); } });
      fill(panel, h('section', { class: 'card panel' },
        h('div', { id: 'f-dist', class: 'grp' }, 'Distance: ', dl, me.place ? dr : placeField(() => route())),
        h('div', { id: 'f-level', class: 'grp' }, 'Level'), toggles([2, 3, 4, 5, 6, 7].map(l => [l, `${l}, ${LEVEL[l][1]}`]), w.levels, later),
        h('div', { id: 'f-pay', class: 'grp' }, 'Pay: ', pl, pr), tick('Include adverts that don’t say the pay', () => w.nopay, x => w.nopay = x, later),
        h('div', { id: 'f-work', class: 'grp' }, 'Kind of work'), toggles(routeList(), w.routes, later),
        h('div', { class: 'grp' }, 'Must mention one of these'), txt('words', 'For example: software, cyber, design'),
        h('div', { class: 'grp' }, 'Leave out anything mentioning'), txt('avoid', 'For example: nursery, sales'),
        h('div', { class: 'fields', style: 'margin-top:14px' }, h('label', { class: 'field' }, 'Starts on or after', h('input', { type: 'date', value: w.start, onchange: e => { w.start = e.target.value; Store.save(); later(); } })), h('label', { class: 'field' }, 'Longest it can take', h('select', { onchange: e => { w.long = +e.target.value; Store.save(); later(); } }, [[0, 'Any length'], [18, '18 months'], [24, '2 years'], [36, '3 years'], [48, '4 years']].map(([v, l]) => h('option', { value: v, selected: w.long === v }, l))))),
        tick('Hide ones I don’t meet the grades for', () => w.short, x => w.short = x, later), tick('Only Disability Confident employers', () => w.dc, x => w.dc = x, later),
        h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', onclick: () => { filtersOpen = false; paintPanel(); scrollTo(0, 0); } }, 'Show results'), h('button', { class: 'btn', onclick: clearAll }, 'Clear all'))));
    };
    const sort = h('select', { 'aria-label': 'Sort by', onchange: e => { w.sort = e.target.value; Store.save(); shown = 20; paint(); } }, [['best', 'Best for me'], ['chance', 'Best chance'], ['near', 'Nearest'], ['pay', 'Highest pay'], ['closing', 'Closing soonest'], ['fresh', 'Newest']].map(([v, l]) => h('option', { value: v, selected: w.sort === v }, l)));
    const rb = h('button', { class: 'ic', 'aria-label': 'Search again for new adverts', title: 'Search again', onclick: async () => { rb.firstChild.classList.add('spin'); await refresh(true); } }, icon('refresh'));
    paintPanel(); paint();
    const nudge = !me.place ? ['Add your postcode', 'to see how far away each one is.'] : !me.g.length ? ['Add your grades', 'for a chance that fits you.'] : !me.x.length ? ['Add your experience', 'for a better estimate of your chance.'] : null;
    const fin = inStudy(me), later2 = !nudge && fin && !want.start ? h('p', { class: 'tip' }, 'Most jobs here start soon. ', h('button', { class: 'linkb', onclick: () => { want.start = fin; Store.save(); route(); } }, `Only show ones that start after ${niceDate(fin)}`), ', when your course is over.') : null;
    return h('div', {}, h('div', { class: 'topline' }, h('h1', {}, 'Apprenticeships'), rb), count, h('button', { class: 'btn yellow wide hunter', onclick: () => Hunt.start() }, icon('search'), 'Search for me'), chips, panel, nudge ? h('p', { class: 'tip' }, h('a', { href: '#/you' }, nudge[0]), ' ' + nudge[1]) : null, later2, h('div', { class: 'sortrow' }, h('label', {}, h('span', { class: 'dim' }, 'Sort by '), sort)), results);
  },

  job(id) {
    const me = D().me, saved = D().saved[id], v = Adverts.byId.get(id) || (saved && saved.v); if (!v) return h('div', {}, head('Not here any more', '', true), h('p', {}, 'This advert has closed or been taken down.'));
    const j = Match.judge(v, me, D().want), gone = !Adverts.byId.has(id), out = /^https:\/\/(www\.civilservicejobs\.service\.gov\.uk|(www|beta)\.jobs\.nhs\.uk)\//.test(v.lk || '') ? v.lk : '', url = out || 'https://www.findapprenticeship.service.gov.uk/apprenticeship/' + encodeURIComponent(v.id);
    const acts = h('div', {}), paintActs = () => {
      const s = D().saved[id]; fill(acts, h('div', { class: 'btnrow' }, gone ? null : h('a', { class: 'btn yellow', href: url, target: '_blank', rel: 'noopener' }, out ? (/nhs/.test(out) ? 'Apply on NHS Jobs' : 'Apply on Civil Service Jobs') : 'Apply on GOV.UK', icon('out')), h('button', { class: 'btn', onclick: () => { if (s) delete D().saved[id]; else { const { text, done, ...keep } = v; D().saved[id] = { st: 'saved', at: Date.now(), v: keep }; } Store.save(); paintActs(); } }, icon('star'), s ? 'Remove from saved' : 'Save'), s || gone ? null : h('button', { class: 'btn', onclick: () => { D().hidden[id] = 1; Store.save(); toast('Hidden. You won’t see this one again.'); window.appBack(); } }, icon('hide'), 'Hide')),
        s ? h('label', {}, h('span', { class: 'dim' }, 'How is it going? '), h('select', { onchange: e => { s.st = e.target.value; Store.save(); } }, STATUS.map(([k, l]) => h('option', { value: k, selected: s.st === k }, l)))) : null);
    }; paintActs();
    const at = p => clamp(Math.sqrt(p / .7)) * 100, up = j.p / j.p0, cmp = up > 1.15 ? `${up >= 1.95 ? up.toFixed(up >= 3 ? 0 : 1).replace('.0', '') + ' times' : Math.round((up - 1) * 100) + '% better than'} the average applicant’s chance` : up < .87 ? 'lower than the average applicant’s chance' : 'much the same as the average applicant’s chance';
    const size = x => Math.abs(x) >= .9 ? 'a lot' : Math.abs(x) >= .35 ? 'some' : 'a little';
    const need = [...j.rq.map(x => [x, 'Essential']), ...j.dq.map(x => [x, 'Would like'])], mark = { ok: ['check', 'You have'], low: ['x', 'You have'], no: ['x', 'Not in your list'], ask: ['alert', 'Check'] };
    const row = (k, t) => t ? [h('dt', {}, k), h('dd', {}, t)] : null, hr = Match.hourly(v);
    const todo = []; if (!me.g.length) todo.push('Add your grades under You, so they can be checked against this advert.'); for (const x of j.rq.filter(x => x.state === 'low' || x.state === 'no').slice(0, 2)) todo.push(`Ask the employer whether they would take ${x.subj} ${x.have ? 'at your grade' : 'without it'}, before spending time on an application. Some will.`);
    if (!me.x.some(x => (x.r || []).includes(v.ct))) todo.push(`Get something to show in ${ROUTE_NAMES[v.ct - 1].toLowerCase()}: a day’s work experience, a project of your own or a short free course all count.`); if (v.k && v.k.length) todo.push(`Have a real example ready for each of these: ${v.k.slice(0, 4).join(', ').toLowerCase()}.`); if (j.shut != null && j.shut > 3) todo.push('Apply early. Employers can close an advert as soon as they have enough people.');
    return h('div', {}, head(v.t, v.e, true), gone ? h('p', { class: 'tip' }, 'This advert is no longer listed, so it has probably closed. This is your saved copy.') : null,
      h('div', { class: 'facts' }, h('span', {}, icon('pin'), where(j)), h('span', {}, icon('pound'), payText(v)), v.l ? h('span', {}, icon('cap'), `${LEVEL[v.l] ? LEVEL[v.l][0] + ', ' + LEVEL[v.l][1] : 'Level ' + v.l}`) : null, h('span', {}, icon('clock'), closes(j))), acts,
      h('div', { class: 'two gb' }, h('section', { class: 'card good' }, h('h2', {}, 'Good things'), j.good.length ? proCon(j.good, [], 'big') : h('p', { class: 'dim' }, 'Nothing stands out.')), h('section', { class: 'card poor' }, h('h2', {}, 'Bad things'), j.bad.length ? proCon([], j.bad, 'big') : h('p', { class: 'dim' }, 'None found in the advert.'))),
      h('section', { class: 'card' }, h('h2', {}, 'Your chance of an offer'), h('p', { class: 'bigband k' + j.band }, BANDS[j.band][0]), j.stop ? h('p', {}, h('b', {}, j.stop + '.'), ' You would probably not get through unless the employer makes an exception.') : h('p', {}, `${oneIn(j.p)[0].toUpperCase() + oneIn(j.p).slice(1)}. That is ${cmp}. The real figure is probably somewhere from ${pct(j.lo)} to ${pct(j.hi)}.`),
        j.stop ? null : h('div', { class: 'scale k' + j.band, role: 'img', 'aria-label': `Estimated chance ${pct(j.p)}, average applicant ${pct(j.p0)}` }, h('i', { style: `left:${at(j.lo)}%;width:${at(j.hi) - at(j.lo)}%` }), h('u', { style: `left:${at(j.p0)}%` }), h('b', { style: `left:${at(j.p)}%` }), h('small', { style: `left:${clamp(at(j.p0), 14, 80)}%` }, 'average applicant')),
        h('details', {}, h('summary', {}, 'How this was worked out'), h('p', {}, j.rivals.why + ` That makes the average applicant’s chance ${oneIn(j.p0)}.`), j.steps.length ? h('ul', { class: 'steps' }, j.steps.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).map(([x, t]) => h('li', {}, h('span', { class: x > 0 ? 'up' : 'dn' }, `${x > 0 ? 'Up' : 'Down'} ${size(x)}`), h('span', {}, t)))) : null, h('p', { class: 'dim small' }, 'This is an estimate, not a prediction. ' + (j.rivals.sure > 1 ? 'The number of applicants comes from published figures. ' : '') + 'How far your grades and experience move it is this app’s own judgement, because employers don’t publish that. Nobody outside the employer can know how strong your application or interview will be.'), j.known < 2 ? h('p', {}, h('a', { href: '#/you' }, 'Add more about you'), ' to make it more accurate.') : null)),
      need.length ? h('section', { class: 'card' }, h('h2', {}, 'Grades'), h('table', { class: 'qtab' }, h('thead', {}, h('tr', {}, h('th', {}, 'They ask for'), h('th', {}, 'You'))), h('tbody', {}, need.map(([x, t]) => h('tr', {}, h('td', {}, h('b', {}, `${x.kind} ${x.subj}`), x.grade ? (/\d|\b[A-E]\b|A\*/.test(x.grade) ? ' grade ' : ', ') + x.grade : '', h('br'), h('small', { class: 'dim' }, t)), h('td', { class: 'st-' + x.state }, icon(mark[x.state][0]), ' ', x.have && x.state !== 'ask' ? `${mark[x.state][1]} ${x.have}` : x.have ? x.have : mark[x.state][1])))))) : null,
      todo.length ? h('section', { class: 'card' }, h('h2', {}, 'To raise your chance'), h('ul', { class: 'list' }, todo.map(t => h('li', {}, t)))) : null,
      h('section', { class: 'card' }, h('h2', {}, 'About the job'), v.i ? h('p', {}, v.i) : null, v.wk ? h('ul', { class: 'list' }, v.wk.map(t => h('li', {}, t))) : null, h('dl', { class: 'kv' }, row('Pay', [v.w || payText(v), hr ? ` (about £${hr.toFixed(2)} an hour)` : '']), row('Hours', v.hn), row('Starts', v.s && niceDate(v.s)), row('Takes', v.m && months(v.m)), row('Places', v.n && String(v.n)), row('Course', v.c && `${v.c}${v.l ? ', level ' + v.l : ''}`), row('Trained by', v.u && calm(v.u)), row('Where', v.g && v.g.length > 1 ? v.g.map(x => x[2]).slice(0, 8).join(' · ') + (v.g.length > 8 ? ` and ${v.g.length - 8} more` : '') : v.p), row('Also needs', v.r), row('Skills', v.k && v.k.join(', ')), row('Extras', v.b), row('Afterwards', v.a), row('Posted', v.o && niceDate(v.o)), row('Closes', v.x && niceDate(v.x)), row('Reference', v.id)), out ? h('p', { class: 'dim' }, 'The full advert, with any grades they ask for, is on the other site.') : null,
        v.xs ? h('p', { class: 'dim small' }, 'GOV.UK will send you on to the employer’s own website to apply.') : null),
      h('p', { class: 'dim small' }, 'Distances are in a straight line. Read the full advert before you apply, because this is a summary.'));
  },

  saved() {
    const list = Object.entries(D().saved).map(([id, s]) => ({ s, live: Adverts.byId.has(id), j: Match.judge(Adverts.byId.get(id) || s.v, D().me, D().want) }));
    if (!list.length) return h('div', {}, head('Saved'), h('div', { class: 'empty' }, h('p', {}, 'Nothing saved yet. Open an advert and choose Save, and you can keep track of your applications here.'), h('a', { class: 'btn primary', href: '#/find' }, 'Find apprenticeships')));
    return h('div', {}, head('Saved', plural(list.length, 'apprenticeship')), STATUS.map(([k, name]) => { const l = list.filter(x => x.s.st === k).sort((a, b) => (a.j.shut ?? 999) - (b.j.shut ?? 999)); return l.length ? [h('h2', {}, `${name} (${l.length})`), h('div', { class: 'jobs' }, l.map(x => { const c = card(x.j); if (!x.live) c.append(h('p', {}, h('span', { class: 'mark' }, 'No longer listed'))); return c; }))] : null; }),
      Object.keys(D().hidden).length ? h('p', {}, h('button', { class: 'btn small', onclick: () => { D().hidden = {}; Store.save(); toast('Hidden adverts are back'); route(); } }, `Bring back ${plural(Object.keys(D().hidden).length, 'hidden advert')}`)) : null);
  },

  sites() {
    const me = D().me, w = D().want, out = me.place ? me.place.out : '', dist = w.dist || 30, first = w.words ? wordsOf(w.words)[0] || '' : w.routes.length === 1 ? ROUTE_NAMES[w.routes[0] - 1].split(/,| and /)[0].toLowerCase() : '', q = ('apprentice ' + first).trim(), e = encodeURIComponent, lv = w.levels.length === 1 ? w.levels[0] : 0;
    const site = (url, name, about) => h('a', { class: 'tile', href: url, target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'tileic' }, icon('globe')), h('span', { class: 'grow' }, h('b', {}, name), h('small', {}, about)), icon('out'));
    const places = out ? `near ${out}` : 'anywhere';
    return h('div', {}, head('More sites', `Opens a search for “${q}” ${places} in your browser`), h('p', {}, 'The Find page covers every advert on the government’s own site for England. These sites have extra ones, but most don’t allow their adverts to be copied into an app, so this opens them for you with your choices filled in where it can.'),
      h('h2', {}, 'Whole internet'), h('div', { class: 'sites' }, site(`https://www.google.com/search?q=${e(`${first ? first + ' ' : ''}apprenticeship ${lv ? 'level ' + lv + ' ' : ''}${out ? 'near ' + out : ''}`.trim())}`, 'Google', 'Everything, including employers’ own careers pages'), site(`https://uk.indeed.com/jobs?q=${e(q)}${out ? `&l=${e(out)}&radius=${[5, 10, 15, 25, 35, 50, 100].find(x => x >= dist) || 100}` : ''}`, 'Indeed', 'The biggest job site'), site(`https://www.adzuna.co.uk/search?q=${e(q)}${out ? `&w=${e(out)}&distance=${dist}` : ''}`, 'Adzuna', 'Gathers adverts from thousands of sites'), site(`https://www.linkedin.com/jobs/search/?keywords=${e(q)}${out ? `&location=${e(me.place.area || out)}` : ''}`, 'LinkedIn', 'Larger companies and offices')),
      h('h2', {}, 'Apprenticeships only'), h('div', { class: 'sites' }, site('https://www.ucas.com/apprenticeships', 'UCAS', 'Degree and higher apprenticeships'), site(lv >= 6 ? 'https://higherin.com/search-jobs/degree-apprenticeship' : lv === 3 ? 'https://higherin.com/search-jobs/level-3-apprenticeship' : 'https://higherin.com/search-jobs/apprenticeships', 'Higherin', 'Was RateMyApprenticeships: adverts and reviews from apprentices'), site('https://www.getmyfirstjob.co.uk/search', 'GetMyFirstJob', 'Apprenticeships and first jobs'), site('https://notgoingtouni.co.uk/opportunities', 'NotGoingToUni', 'School leaver programmes')),
      h('h2', {}, 'Public jobs, Scotland and Wales'), h('div', { class: 'sites' }, site(`https://www.jobs.nhs.uk/candidate/search/results?keyword=${e(q)}${out ? `&location=${e(out)}&distance=${[5, 10, 15, 20, 30, 50, 100].find(x => x >= dist) || 100}` : ''}`, 'NHS Jobs', 'Hospitals and health services'), site('https://www.civilservicejobs.service.gov.uk/csr/index.cgi', 'Civil Service Jobs', 'Government departments'), site('https://www.apprenticeships.scot/find-a-vacancy/', 'Apprenticeships.scot', 'Scotland'), site('https://careerswales.gov.wales/apprenticeship-search', 'Careers Wales', 'Wales')),
      h('p', { class: 'dim small' }, out ? `Only the first half of your postcode (${out}) is passed to these sites, and only when you open one.` : ''));
  },

  you() {
    const me = D().me; me.setup = 1; Store.save();
    const SUBJ = ['English Language', 'English Literature', 'Maths', 'Combined Science', 'Biology', 'Chemistry', 'Physics', 'Computer Science', 'Design and Technology', 'Engineering', 'Geography', 'History', 'Business', 'Art', 'French', 'German', 'Spanish', 'Religious Studies', 'PE', 'Food Technology', 'Music', 'Drama', 'Media Studies', 'Further Maths', 'Psychology', 'Sociology', 'Economics', 'Health and Social Care', 'ICT', 'Construction'];
    const dl = h('datalist', { id: 'subjects' }, SUBJ.map(s => h('option', { value: s })));
    const opt = (list, v) => list.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x]; return h('option', { value: a, selected: String(v) === String(a) }, b); });
    const del = (arr, x, paint) => h('button', { class: 'ic', 'aria-label': 'Remove', onclick: () => { arr.splice(arr.indexOf(x), 1); Store.save(); paint(); } }, icon('x'));
    const gBox = h('div', {}), paintG = () => fill(gBox, me.g.map(x => h('div', { class: 'entry' }, h('div', { class: 'sub' }, h('input', { type: 'text', list: 'subjects', value: x[0], placeholder: 'Subject', 'aria-label': 'GCSE subject', oninput: e => { x[0] = e.target.value; Store.save(); } })), h('select', { 'aria-label': 'Grade', onchange: e => { x[1] = e.target.value; Store.save(); } }, opt([['', 'Grade'], 9, 8, 7, 6, 5, 4, 3, 2, 1], x[1])), del(me.g, x, paintG))), h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => { me.g.push(['', '']); paintG(); const i = gBox.querySelectorAll('input'); i[i.length - 1].focus(); } }, icon('plus'), 'Add a GCSE'), me.g.length ? null : h('button', { class: 'btn', onclick: () => { for (const s of ['English Language', 'Maths', 'Combined Science']) me.g.push([s, '']); Store.save(); paintG(); } }, 'Start with the main three'))); paintG();
    const AT = ['A level', 'BTEC', 'T Level', 'Apprenticeship', 'Other'], AG = { 'A level': ['A*', 'A', 'B', 'C', 'D', 'E'], BTEC: ['D*D*D*', 'D*DD', 'DDD', 'DDM', 'DMM', 'MMM', 'MMP', 'MPP', 'PPP', 'Distinction*', 'Distinction', 'Merit', 'Pass'], 'T Level': ['Distinction*', 'Distinction', 'Merit', 'Pass'], Apprenticeship: ['Distinction', 'Merit', 'Pass'], Other: ['Distinction', 'Merit', 'Pass'] };
    const aBox = h('div', {}), paintA = () => fill(aBox, me.a.map(x => h('div', { class: 'entry three' }, h('select', { 'aria-label': 'Type', onchange: e => { x[0] = e.target.value; x[2] = ''; Store.save(); paintA(); } }, opt(AT, x[0])), h('div', { class: 'sub', style: 'min-width:130px' }, h('input', { type: 'text', list: 'subjects', value: x[1], placeholder: 'Subject', 'aria-label': 'Subject', oninput: e => { x[1] = e.target.value; Store.save(); } })), h('select', { 'aria-label': 'Grade', onchange: e => { x[2] = e.target.value; Store.save(); } }, opt([['', 'Grade'], ...(AG[x[0]] || AG.Other)], x[2])), del(me.a, x, paintA))), h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => { me.a.push(['A level', '', '']); Store.save(); paintA(); } }, icon('plus'), 'Add an A level, BTEC or T Level'))); paintA();
    const XT = ['Part-time job', 'Work experience', 'Project of my own', 'Volunteering', 'Club, cadets or sport', 'Duke of Edinburgh', 'Prefect or team leader', 'Short course or certificate', 'Family business or helping out', 'Something else'];
    const xBox = h('div', {}), paintX = () => fill(xBox, me.x.map(x => h('div', { class: 'xp' }, h('div', { class: 'entry' }, h('select', { class: 'sub', 'aria-label': 'Kind of experience', onchange: e => { x.k = e.target.value; Store.save(); } }, opt(XT, x.k)), del(me.x, x, paintX)), h('input', { type: 'text', maxlength: 80, value: x.t || '', placeholder: 'What you did, for example: helped in a garage', 'aria-label': 'What you did', oninput: e => { x.t = e.target.value; Store.save(); } }), h('details', { open: !(x.r || []).length }, h('summary', {}, 'Which kinds of work does it help with?'), toggles(routeList(), x.r = x.r || [])))), h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => { me.x.push({ k: XT[0], t: '', r: [] }); Store.save(); paintX(); } }, icon('plus'), 'Add experience'))); paintX();
    const SK = ['Communication skills', 'Team working', 'Organisation skills', 'Problem solving skills', 'Attention to detail', 'IT skills', 'Customer care skills', 'Number skills', 'Analytical skills', 'Logical', 'Initiative', 'Creative', 'Patience', 'Presentation skills', 'Administrative skills', 'Physical fitness', 'Non judgemental'];
    return h('div', {}, dl, head('You', 'Saved on this device only'),
      h('section', { class: 'card' }, h('h2', {}, 'Where you live'), placeField()),
      h('section', { class: 'card' }, h('h2', {}, 'Where you’re up to'), h('div', { class: 'fields' }, h('label', { class: 'field' }, 'I’m in', h('select', { onchange: e => { me.stage = e.target.value; me.stageSet = dayKey(); Store.save(); } }, opt([['', 'Choose'], ['y10', 'Year 10'], ['y11', 'Year 11'], ['y12', 'Year 12 or first year of college'], ['y13', 'Year 13 or last year of college'], ['left', 'I’ve left school']], me.stage))), h('label', { class: 'field' }, 'Age', h('input', { type: 'number', min: 14, max: 80, value: me.age, oninput: e => { me.age = e.target.value; if (!me.stageSet) me.stageSet = dayKey(); Store.save(); } }))), tick('I have a full driving licence', () => me.lic, x => me.lic = x), tick('Tell me about Disability Confident employers', () => me.dis, x => me.dis = x)),
      h('section', { class: 'card' }, h('h2', {}, 'GCSEs'), h('p', { class: 'dim' }, 'Use predicted grades if you don’t have results yet. For Combined Science, use the lower of the two.'), gBox),
      h('section', { class: 'card' }, h('h2', {}, 'A levels, BTECs and T Levels'), h('p', { class: 'dim' }, 'Skip this if you haven’t started any.'), aBox),
      h('section', { class: 'card' }, h('h2', {}, 'Experience'), h('p', { class: 'dim' }, 'Anything you could talk about in an interview. Saying which kind of work it helps with makes a big difference.'), xBox),
      h('section', { class: 'card' }, h('h2', {}, 'Skills you could prove'), h('p', { class: 'dim' }, 'These are the ones employers list most. Choose those you could give a real example of.'), toggles(SK.map(s => [s, s]), me.sk)),
      h('div', { class: 'stick' }, h('button', { class: 'btn primary', onclick: () => { me.g = me.g.filter(x => x[0].trim()); me.a = me.a.filter(x => x[1].trim()); Store.flush(); listTop = 0; go('find'); } }, 'See my matches')));
  },

  settings() {
    const text = h('p', { class: 'dim', 'aria-live': 'polite' }), upB = h('button', { class: 'btn primary', hidden: true, onclick: () => Updates.install() }, 'Update now'), chB = h('button', { class: 'btn', onclick: () => Updates.check(true) }, icon('refresh'), 'Check for updates'), rvB = h('button', { class: 'btn', hidden: true, onclick: async () => { if (await ask('Go back a version?', 'The app will restart with the version you had before. What you have entered is kept.', 'Go back')) window.AndroidApp.revert(); } }, 'Go back to the version before');
    Updates.show = () => { text.textContent = Updates.msg || 'Version ' + Updates.name; upB.hidden = !Updates.ready; upB.disabled = chB.disabled = Updates.busy; rvB.hidden = !Updates.canRevert; }; Updates.show();
    const link = (url, t) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, t);
    return h('div', {}, head('Settings'), h('section', { class: 'card' }, h('h2', {}, 'App updates'), text, h('div', { class: 'btnrow' }, upB, chB, rvB)),
      h('section', { class: 'card' }, h('h2', {}, 'List of apprenticeships'), h('p', { class: 'dim' }, Adverts.list.length ? `${plural(Adverts.list.length, 'advert')}, ${ago()}. The app looks for a newer list each time you open it.` : 'No list yet.'), h('button', { class: 'btn', onclick: async () => { await refresh(true); route(); } }, icon('refresh'), 'Get the newest list')),
      h('section', { class: 'card' }, h('h2', {}, 'Colours'), segmented([['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], () => D().theme, v => { D().theme = v; theme(); })),
      h('section', { class: 'card' }, h('h2', {}, 'Where the information comes from'), h('ul', { class: 'list' }, SOURCES.map(([url, t, s]) => h('li', {}, link(url, t), ': ' + s))), h('p', { class: 'dim small' }, 'Contains public sector information licensed under the Open Government Licence v3.0. Apprentice Finder is not connected with GOV.UK, the Department for Education or any employer. Chances are estimates made by this app.')),
      h('section', { class: 'card' }, h('h2', {}, 'Start again'), h('p', {}, 'Removes your details, filters and saved apprenticeships from this device.'), h('button', { class: 'btn danger', onclick: async () => { if (await ask('Delete everything you’ve entered?', 'This cannot be undone.', 'Delete')) { Store.reset(); theme(); toast('Deleted'); go('find'); } } }, 'Delete my details')));
  }
};
// Where each number comes from. Checked 11 December 2026.
const SOURCES = [
  ['https://www.findapprenticeship.service.gov.uk/', 'GOV.UK Find an apprenticeship', 'every advert, its pay, grades and closing date'],
  ['https://explore-education-statistics.service.gov.uk/find-statistics/apprenticeships', 'Department for Education', 'how many people finish each course, 2024/25'],
  ['https://www.bbc.co.uk/news/articles/ckg374p4e24o', 'BBC News', 'people applying for each place at levels 4 to 6, from government data'],
  ['https://www.newcivilengineer.com/latest/apprentice-demand-exceed-places-says-new-report-03-12-2026/', 'New Civil Engineer', 'people applying for each place in construction, energy and building services, and by region (metals4U, from government data)'],
  ['https://roofingtoday.co.uk/demand-for-apprenticeships-soars-as-number-of-vacancies-fall/', 'Roofing Today', 'the same data for electrical, engineering and roofing'],
  ['https://ise.org.uk/knowledge/insights/492/apprenticeships_rise_as_graduate_vacancies_drop_8/', 'Institute of Student Employers', 'applications for each school-leaver job at large employers, 2025'],
  ['https://www.thameswater.co.uk/news/2026/sep/thames-water-welcomes-new-apprentices-following-a-record-number-of-applicants', 'Thames Water', 'its own application numbers'],
  ['https://www.theconstructionindex.co.uk/news/view/construction-apprenticeships-oversubscribed-by-135-to-1', 'Construction Index', 'Seddon’s application numbers'],
  ['https://travelweekly.co.uk/news/almost-2000-applicants-so-far-this-year-for-hays-travel-apprenticeships', 'Travel Weekly', 'Hays Travel’s application numbers'],
  ['https://www.gov.uk/national-minimum-wage-rates', 'GOV.UK', 'minimum pay for apprentices'],
  ['https://postcodes.io/', 'postcodes.io', 'turns your postcode into a place on the map']
];

// --- updates. On Android the app downloads new pages itself; on Windows and the web the service worker fetches them.
const Updates = {
  name: '', msg: '', ready: false, busy: false, canRevert: false, show() {}, native: !!window.AndroidApp,
  async init() { try { const v = this.native ? JSON.parse(window.AndroidApp.info()) : await (await fetch('version.json')).json(); this.name = v.name || ''; this.build = v.build || 0; this.canRevert = !!v.canRevert; } catch (e) { /* shown without a version */ } this.show(); this.check(false); },
  set(m, o = {}) { this.msg = m; Object.assign(this, o); this.show(); },
  async check(manual) { if (this.busy) return; this.manual = manual; if (manual) this.set('Checking…', { busy: true }); if (this.native) { window.AndroidApp.check(); return; } try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; const v = await r.json(); this.got(v.build > this.build ? { state: 'newer', name: v.name, notes: v.notes } : { state: 'current' }); } catch (e) { this.got({ state: 'error', message: 'Could not check. Are you online?' }); } },
  got(r) { if (r.state === 'newer') { this.set(`Version ${r.name} is ready. ${r.notes || ''}`, { ready: true, busy: false }); this.offer(r.name); } else if (r.state === 'current') this.set(this.manual ? `Version ${this.name}. You have the newest version.` : '', { busy: false, ready: false }); else this.set(this.manual || this.installing ? r.message : '', { busy: false }); this.installing = false; },
  offer(n) { if ($('.upbar')) return; const b = h('div', { class: 'upbar', role: 'status' }, h('span', { class: 'grow' }, `Version ${n} is ready`), h('button', { class: 'btn small', onclick: () => b.remove() }, 'Later'), h('button', { class: 'btn small yellow', onclick: () => { b.remove(); this.install(); go('settings'); } }, 'Update now')); document.body.append(b); },
  async install() { if (this.busy) return; Store.flush(); this.installing = true; this.set('Starting the download…', { busy: true }); if (this.native) { window.AndroidApp.install(); return; } const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (c) c.postMessage('update'); else location.replace(location.pathname + '?v=' + Date.now() + location.hash); }
};
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { const m = e.data || {}; if (m.ready) location.reload(); else if (m.error) Updates.got({ state: 'error', message: m.error }); else if (m.of) Updates.set(`Downloading ${m.done} of ${m.of}…`); });
window.updateResult = r => Updates.got(r); window.updateProgress = (a, b) => Updates.set(`Downloading ${a} of ${b}…`);

function theme() { const t = D().theme, dark = t === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : t === 'dark'; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#10161f' : '#17324f'; if (window.AndroidApp && window.AndroidApp.bars) window.AndroidApp.bars(dark); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
theme(); document.body.append(navEl, main); route(); Updates.init(); if (window.AndroidApp) window.AndroidApp.started();
Adverts.start().then(() => { route(); if (Adverts.age() > 1) refresh(false); });
// looks again when the app is reopened after a while
document.addEventListener('visibilitychange', () => { if (!document.hidden && Adverts.list.length && Adverts.age() > 4) refresh(false); });
if (!window.AndroidApp && 'serviceWorker' in navigator && location.protocol !== 'file:' && !/[?&]nosw/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => {});
