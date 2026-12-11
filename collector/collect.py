"""Collects every live apprenticeship advert from GOV.UK Find an apprenticeship (Crown copyright, Open Government Licence) into one
small file that the app downloads. Standard library only. Adverts already collected are reused, so a normal run only opens new ones.

    py -I collector/collect.py data/vacancies.json [--limit N]

Nothing about the user is ever sent: it asks for every advert in England and the matching is done inside the app.
"""
import concurrent.futures as cf, datetime as dt, html, json, os, re, sys, threading, time, urllib.error, urllib.request, zlib

SITE = 'https://www.findapprenticeship.service.gov.uk'
ROUTES = ['Agriculture, environmental and animal care', 'Business and administration', 'Care services', 'Catering and hospitality',
          'Construction and building', 'Creative and design', 'Digital', 'Education and early years', 'Engineering and manufacturing',
          'Hair and beauty', 'Health and science', 'Legal, finance and accounting', 'Protective services', 'Sales and marketing',
          'Transport and logistics']            # in the order the site numbers them, 1 to 15; checked against the page on every run
SORTS = ['AgeAsc', 'ClosingAsc', 'SalaryDesc', 'ExpectedStartDateAsc']
GAP = 0.4                                        # seconds between requests, all threads together
FORMAT = 1
lock, last = threading.Lock(), [0.0]


def get(path):
    for attempt in range(4):
        with lock:
            wait = last[0] + GAP - time.time()
            if wait > 0: time.sleep(wait)
            last[0] = time.time()
        try:
            req = urllib.request.Request(SITE + path, headers={'User-Agent': 'Mozilla/5.0 (compatible; vacancy-list-reader/1.0)'})
            with urllib.request.urlopen(req, timeout=40) as r: return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return None
            if attempt == 3: raise
            time.sleep(30 if e.code in (403, 429, 503) else 5)
        except Exception:
            if attempt == 3: raise
            time.sleep(5 * (attempt + 1))


def text(s): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()
def cut(s, n): return s if len(s) <= n else s[:n].rsplit(' ', 1)[0].rstrip(' ,;.') + '…'
MONTHS = {m: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}


def date(s):
    m = re.search(r'(\d{1,2}) ([A-Z][a-z]+) (\d{4})', s or '')
    return '%04d-%02d-%02d' % (int(m[3]), MONTHS[m[2]], int(m[1])) if m and m[2] in MONTHS else None


def closing(s):
    for word, days in (('today', 0), ('tomorrow', 1)):
        if word in s and not date(s): return (dt.date.today() + dt.timedelta(days)).isoformat()
    return date(s)


def pay(s, hours):
    """Yearly pay as [low, high], or None when the advert only says something like 'Competitive'. Only the amount at the start counts: later ones are usually bonuses or hourly rates."""
    m = re.match(r'[^£]{0,12}£\s?([\d,]+(?:\.\d+)?)(?:\s*(?:to|-|–)\s*£\s?([\d,]+(?:\.\d+)?))?(.{0,24})', s or '')
    if not m: return None
    n = [float(x.replace(',', '')) for x in m.groups()[:2] if x and x.strip(',')]
    if not n: return None
    if max(n) < 60: n = [x * (hours or 37) * 52 for x in n]
    elif max(n) < 1500 and 'week' in m[3]: n = [x * 52 for x in n]
    elif max(n) < 5000 and 'month' in m[3]: n = [x * 12 for x in n]
    if min(n) < 4000 or max(n) > 90000: return None
    return [round(min(n)), round(max(n))]


def outcode(v): m = re.search(r'\(([A-Z]{1,2}\d[A-Z\d]?) ?\d[A-Z]{2}\)', v.get('p', '')); return m[1] if m else None


def tidy(found):
    """Puts right what can be worked out from the rest of the list: pay, and a rough place for adverts whose map is missing."""
    spots = {}
    for v in found:
        y = pay(v.get('w'), v.get('h')); v.pop('y', None)
        if y: v['y'] = y
        if v.get('g') and len(v['g']) == 1 and not v.get('rough') and outcode(v): spots.setdefault(outcode(v), []).append(v['g'][0])
    for v in found:
        for k in ('r', 'i', 'a', 'b', 'w', 'hn'):   # people's email addresses and phone numbers are left out of the list
            if k in v: v[k] = re.sub(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b0\d{3,4} ?\d{3} ?\d{3,4}\b', '[see advert]', v[k])
        if 'wk' in v: v['wk'] = [re.sub(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+', '[see advert]', x) for x in v['wk']]
        near = spots.get(outcode(v)) if not v.get('g') and not v.get('nat') else None
        if near: v['g'] = [[round(sum(x[0] for x in near) / len(near), 3), round(sum(x[1] for x in near) / len(near), 3), v['p']]]; v['rough'] = 1
    return found


def section(page, name):
    m = re.search(r'<section[^>]*id="%s"[^>]*>(.*?)</section>' % name, page, re.S)
    return m[1] if m else ''


def under(sec, heading):
    m = re.search(r'<h3[^>]*>\s*%s\s*</h3>(.*?)(?=<h3|$)' % heading, sec, re.S)
    return m[1] if m else ''


def quals(block):
    out, kind = [], ''
    for m in re.finditer(r'<p[^>]*>(.*?)</p>|<li[^>]*>(.*?)</li>', block, re.S):
        if m[1] is not None:
            t = text(m[1])
            if t.lower().endswith(' in:'): kind = t[:-4]
            continue
        t = text(m[2]); g = re.search(r'\(grade ([^()]*(?:\([^()]*\))?[^()]*)\)\s*$', t)
        out.append([kind, t[:g.start()].strip() if g else t, g[1].strip() if g else ''])
    return out[:14]


def detail(vid):
    p = get('/apprenticeship/' + vid)
    if not p or 'id="vacancy-title"' not in p: return None
    s = section(p, 'summary')
    rows = {text(k): v for k, v in re.findall(r'<dt[^>]*>(.*?)</dt>\s*<dd[^>]*>(.*?)</dd>', s, re.S)}
    row = lambda k: text(rows.get(k, ''))
    intro = re.sub(r'<dl.*', '', re.sub(r'<h2.*?</h2>', '', s, flags=re.S), flags=re.S)
    wage = re.sub(r'\s*Minimum wage rates \(opens in new tab\)\s*', ' ', row('Wage')).strip()
    hrs = re.search(r'(\d+) hours?(?: (\d+) minutes?)? a week', row('Hours'))
    hours = round(int(hrs[1]) + int(hrs[2] or 0) / 60, 1) if hrs else None
    course = row('Training course'); lv = re.search(r'\(level (\d)\)', course)
    d = re.search(r'(?:(\d+) years?)?\s*(?:(\d+) months?)?', row('Duration'))
    months = (int(d[1] or 0) * 12 + int(d[2] or 0)) if d else 0
    req, work, train, after, comp = section(p, 'requirements'), section(p, 'work'), section(p, 'training'), section(p, 'after'), section(p, 'company')
    lat = re.search(r'mapLocations\s*=\s*(\[.*?\])\s*\?\?', p, re.S); locs = []
    if lat:
        try:
            for a in json.loads(lat[1]):
                if a.get('lat') is None or a.get('lon') is None: continue
                bits = [b.strip() for b in a.get('address', '').split(',') if b.strip()]
                locs.append([round(a['lat'], 4), round(a['lon'], 4), ', '.join(bits[-2:])])
        except ValueError: pass
    h = re.search(r'itemprop="title"[^>]*>(.*?)</span>', p, re.S); e = re.search(r'itemprop="hiringOrganization"[^>]*>(.*?)</span>', p, re.S)
    jl = re.search(r'itemprop="jobLocation"[^>]*>(.*?)</span>', p, re.S); cl = re.search(r'faa-vacancy__closing-date[^>]*>(.*?)</p>', p, re.S)
    po = re.search(r'Posted on ([^<]*)', p); prov = re.search(r'Training provider\s*</h3>\s*<p[^>]*>(.*?)</p>', train, re.S)
    v = {'id': vid, 't': text(h[1]), 'e': text(e[1]) if e else '', 'p': text(jl[1]) if jl else '', 'l': int(lv[1]) if lv else None,
         'c': re.sub(r'\s*\(level \d\)\s*$', '', course), 'w': cut(wage, 110), 'y': pay(wage, hours), 'h': hours, 'hn': cut(row('Hours'), 160), 'm': months or None,
         'n': int(re.sub(r'\D', '', row('Positions available')) or 1), 's': date(row('Start date')), 'x': closing(text(cl[1]) if cl else ''), 'o': date(po[1] if po else ''),
         'i': cut(text(intro), 330), 'wk': [cut(text(x), 130) for x in re.findall(r'<li[^>]*>(.*?)</li>', under(work, "What you(?:'|&#x27;|&rsquo;|&#39;|’)ll do at work"), re.S)[:4]],
         'q': quals(under(req, 'Essential qualifications')), 'd': quals(under(req, 'Desirable qualifications')),
         'k': [text(x) for x in re.findall(r'<li[^>]*>(.*?)</li>', under(req, 'Skills'), re.S)][:14], 'r': cut(text(under(req, 'Other requirements')), 260),
         'g': locs, 'a': cut(text(re.sub(r'<h2.*?</p>', '', after, count=1, flags=re.S)), 220), 'b': cut(text(under(comp, 'Company benefits')), 260), 'u': text(prov[1]) if prov else ''}
    if 'Disability Confident</h3>' in re.sub(r'\s+<', '<', p): v['dc'] = 1
    if 'on the company' in text(section(p, 'apply')): v['xs'] = 1
    if re.search(r'foundation apprenticeship', course + ' ' + text(intro), re.I): v['fd'] = 1
    if not locs and (re.search(r'nationa', v['p'], re.I) or not v['p']): v['nat'] = 1
    return {k: x for k, x in v.items() if x not in (None, '', [])}


def cards(page):
    for m in re.finditer(r'<li class="das-search-results__list-item.*?(?=<li class="das-search-results__list-item|</ol>)', page, re.S):
        c = m[0]; vid = re.search(r'id="((?:VAC|\w)[\w-]*)-vacancy-title">(.*?)</span>', c, re.S)
        if not vid: continue
        wage = re.search(r'<b>Wage</b>(.*?)</p>', c, re.S)
        yield vid[1], text(vid[2]) + '|' + (text(wage[1]) if wage else '') + '|' + (date(text(re.search(r'(Closes.*?)</p>', c, re.S)[1])) or '' if 'Closes' in c else '')


def elsewhere(page):
    """Adverts GOV.UK lists for NHS Jobs and Civil Service Jobs. Their own pages are not opened, so only what is on the list is known."""
    for m in re.finditer(r'<li class="das-search-results__list-item.*?(?=<li class="das-search-results__list-item|</ol>)', page, re.S):
        c = m[0]; link = re.search(r'href="(https://(?:www\.civilservicejobs\.service\.gov\.uk|(?:www|beta)\.jobs\.nhs\.uk)/[^"]+)"', c); vid = re.search(r'id="([\w-]+)-vacancy-title">(.*?)</span>', c, re.S)
        if not link or not vid: continue
        ps = [text(x) for x in re.findall(r'<p[^>]*>(.*?)</p>', c, re.S)]; after = ps[:2] + ['', '']
        wage = next((x[4:].strip() for x in ps if x.startswith('Wage')), ''); wage = re.sub(r'(£[\d,.]+) to \1(?=\D|$)', r'\1', wage); shut = next((x for x in ps if x.startswith('Closes')), ''); up = next((x for x in ps if x.startswith('Posted')), '')
        title = re.sub(r'\s*\(opens in new tab\)\s*$', '', text(vid[2])); lv = re.search(r'\blevel (\d)\b', title, re.I)
        v = {'id': vid[1], 't': title, 'e': after[0], 'p': after[1], 'w': cut(wage, 110), 'l': int(lv[1]) if lv else None, 'x': closing(shut), 'o': date(up), 'lk': html.unescape(link[1])}
        yield vid[1], {k: x for k, x in v.items() if x not in (None, '')}


def mark(sig): return '%08x' % zlib.crc32(sig.encode())   # changes when the title, wage or closing date on the list changes


def main():
    out = sys.argv[1]; limit = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else 0
    old = {}
    if os.path.exists(out):
        prev = json.load(open(out, encoding='utf-8'))
        if prev.get('format') == FORMAT: old = {v['id']: v for v in prev['list']}
    first = get('/apprenticeships?sort=AgeAsc')
    total = int(re.search(r'([\d,]+)\s+results? found', text(first))[1].replace(',', ''))
    labels = [text(x) for x in re.findall(r'for="routeIds-\d+"[^>]*>(.*?)</label>', first, re.S)]
    labels = [x.split('  ')[0] for x in labels]
    if labels and [x[:12] for x in labels] != [x[:12] for x in ROUTES]: raise SystemExit('The job categories on the site have changed: %s' % labels)
    seen, other = {}, {}
    for r in range(1, 16):
        mine, count = set(), None
        # The site lists an advert once for every place it covers, so its count is of listings, not adverts. If listings are missing, the category is read again in another order.
        for order in SORTS:
            page, listed = 1, 0
            while True:
                p = get('/apprenticeships?sort=%s&routeIds=%d&pageNumber=%d' % (order, r, page)) or ''
                if count is None:
                    c = re.search(r'([\d,]+)\s+results? found', text(p)); count = int(c[1].replace(',', '')) if c else 0
                for vid, v in elsewhere(p): other[vid] = v
                found = list(cards(p)); listed += len(found)
                for vid, sig in found: mine.add(vid); seen.setdefault(vid, (r, sig))
                if not found or 'pageNumber=%d"' % (page + 1) not in p.replace('&amp;', '&') or page > 400: break
                page += 1
                if limit and len(seen) >= limit: break
            if listed >= count * 0.98 or limit: break
        print('category', r, 'listings', listed, 'of', count, '| adverts', len(mine), '| so far', len(seen), flush=True)
        if limit and len(seen) >= limit: break
    if not limit and (len(seen) < total * 0.7 or (old and len(seen) < len(old) * 0.4)): raise SystemExit('Only %d of %d adverts could be read; keeping the last good file.' % (len(seen), total))
    todo = [v for v, (r, sig) in seen.items() if v not in other and (v not in old or old[v].get('sg') != mark(sig) and sig.split('|')[2])]
    print('site says', total, '| found', len(seen), '| to open', len(todo), flush=True)
    done, lost = 0, 0
    with cf.ThreadPoolExecutor(4) as ex:
        jobs = {ex.submit(detail, v): v for v in todo}
        for f in cf.as_completed(jobs):
            v = jobs[f]; done += 1
            try: d = f.result()
            except Exception as e: d = None; print('could not read', v, type(e).__name__, flush=True)
            if d: old[v] = d; d['sg'] = mark(seen[v][1])
            else: lost += 1; print('not there', v, flush=True)
            if done % 200 == 0: print('opened', done, 'of', len(todo), flush=True)
    if todo and lost > max(20, len(todo) * 0.3): raise SystemExit('Too many adverts could not be read (%d).' % lost)
    keep = []
    for v, (r, sig) in seen.items():
        if v in other: keep.append({**other[v], 'ct': r, 'sg': mark(sig)})
        elif v in old: keep.append({**old[v], 'ct': r})
    tidy(keep)
    keep.sort(key=lambda v: (v.get('o', ''), v['id']), reverse=True)
    data = {'format': FORMAT, 'made': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'source': 'GOV.UK Find an apprenticeship', 'total': total, 'routes': ROUTES, 'list': keep}
    tmp = out + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f: json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, out); print('saved', len(keep), 'adverts,', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__': main()
