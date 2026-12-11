// How each advert is judged: does it fit what you asked for, do your grades meet it, and how likely is an offer.
// The starting point for the chance is published figures for how many people apply for each place (see SOURCES in app.js and the build
// document). How much your own grades and experience move it is this app's judgement: nobody publishes that.
'use strict';

// --- how many people apply for each place
const RIVALS = {
  // [test on the course name, applicants per place, how it is described, how sure: 3 the employer's own figure, 2 published for this kind of job, 1 a general estimate]
  trades: [
    [/electrotechnical|electrician|installation.{0,12}electric|electrical (fitter|install)|domestic electric/i, 63.4, 'electrical trades', 2],
    [/plumb|heating|gas engineer|refrigeration|air.?condition|ventilation|building services|ductwork/i, 21.3, 'plumbing, heating and building services', 2],
    [/\bpower\b|energy|utilit|gas network|water (process|treatment)|wind turbine|smart home|nuclear|dual fuel|overhead lines|substation/i, 31.9, 'energy and utilities', 2],
    [/roof/i, 1874 / 157, 'roofing', 2]
  ],
  routes: { 5: [16.9, 'construction', 2], 9: [13.8, 'engineering and manufacturing', 2] },
  levels: { 4: [10.6, 'level 4 to 6 apprenticeships', 2], 5: [10.6, 'level 4 to 6 apprenticeships', 2], 6: [11.3, 'degree-level apprenticeships', 2], 7: [11.3, 'degree-level apprenticeships', 2] },
  other: [10, 'apprenticeships like this', 1],
  // employers that have said how many people applied for how many places
  named: [[/thames water/i, 9908 / 145, 'Thames Water'], [/\bseddon\b/i, 2694 / 20, 'Seddon'], [/hays travel/i, 6000 / 268, 'Hays Travel']],
  // large, well-known employers get far more applications: 89 for each school-leaver job on average (ISE, 2025)
  bigRate: 89,
  big: /\b(rolls.?royce|bae systems|airbus|jaguar land rover|jlr|bmw|bentley|mclaren|aston martin|siemens|gsk|glaxosmithkline|astra ?zeneca|pfizer|unilever|nestl|coca.?cola|diageo|mondelez|mars\b|p&g|procter|dyson|jcb|caterpillar|gkn|leonardo|mbda|thales|babcock|qinetiq|raytheon|lockheed|boeing|british airways|easyjet|jet2|heathrow|network rail|transport for london|tfl\b|hs2|national grid|national highways|edf\b|e\.?on\b|sse\b|centrica|british gas|scottish ?power|united utilities|severn trent|anglian water|yorkshire water|cadent|shell\b|bp\b|ibm\b|microsoft|google|amazon|cisco|capgemini|accenture|cgi\b|fujitsu|bt group|bt plc|vodafone|^sky( uk| plc| limited| ltd|$)|virgin media|bbc\b|itv\b|channel 4|pwc\b|pricewaterhouse|deloitte|kpmg|ernst|grant thornton|bdo\b|mazars|forvis|rsm\b|hsbc|barclays|lloyds|natwest|nationwide building|santander|jp ?morgan|goldman|morgan stanley|bank of england|aviva|legal (&|and) general|axa\b|allianz|zurich|admiral|arup\b|ove arup|mott macdonald|wsp\b|arcadis|atkins|jacobs\b|aecom|balfour beatty|kier\b|laing o|skanska|morgan sindall|willmott|bam\b|costain|galliford|taylor wimpey|barratt|persimmon|berkeley|lendlease|tesco|sainsbury|morrison super|aldi\b|lidl\b|marks (&|and) spencer|john lewis|ikea|l.?or[eé]al|civil service|hm revenue|hmrc|cabinet office|ministry of|home office|gchq|mi5|security service|ofcom|national audit office|royal (navy|air force)|british army|raf\b|^metropolitan police( service)?$|premier league|^(the )?football association|clifford chance|linklaters|allen (&|and) overy|freshfields|eversheds|dentons|mercedes|toyota|nissan|red bull|williams (racing|f1|grand)|channel tunnel|eurotunnel|ordnance survey|ofgem)/i,
  // competition for trade apprenticeships by region in 2025/26, against 17.6 overall. Two reports of the same figures disagree, so it only counts partly.
  regions: { London: 37, 'Yorkshire and the Humber': 24.5, 'South West': 8.1 }, regionAll: 17.6
};
// a few towns in each region, to tell which region a place is in
const REGION = [['London', [51.51, -.12], [51.46, -.3], [51.56, .07], [51.38, -.1], [51.59, -.2]], ['Yorkshire and the Humber', [53.8, -1.55], [53.38, -1.47], [53.74, -.34], [53.96, -1.08], [54.28, -.4], [53.52, -1.13], [53.65, -1.78], [53.57, -.08]],
  ['South West', [51.45, -2.59], [50.72, -3.53], [50.37, -4.14], [51.9, -2.08], [50.72, -1.88], [50.26, -5.05], [51.56, -1.78], [51.02, -3.1], [51.07, -1.8]],
  ['other', [53.48, -2.24], [53.41, -2.98], [54.97, -1.61], [54.57, -1.23], [52.48, -1.9], [52.95, -1.15], [52.63, -1.13], [52.2, .12], [52.63, 1.3], [51.75, -1.26], [50.82, -.14], [50.91, -1.4], [51.28, 1.08], [51.45, -.97], [51.75, -.34], [51.74, .47], [51.28, .52], [51.24, -.57], [52.04, -.76], [52.06, 1.16], [52.71, -2.75], [52.19, -2.22], [54.89, -2.93], [53.23, -.54], [52.57, -.24], [52.24, -.9], [53.76, -2.7], [53.19, -2.89], [51.88, -.42], [51.48, -3.18], [53.02, -2.18], [53.13, -1.2], [51.07, -1.31]]];

const miles = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 7917.5 * Math.asin(Math.sqrt(x)); };
const regionOf = (lat, lon) => { let best = 1e9, name = ''; for (const [n, ...ps] of REGION) for (const [a, b] of ps) { const m = miles(lat, lon, a, b); if (m < best) { best = m; name = n; } } return name; };
const logit = p => Math.log(p / (1 - p)), unlogit = x => 1 / (1 + Math.exp(-x));
const plain = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

// --- grades
const LETTER = { 'A*': 8, A: 7, B: 6, C: 4, D: 3, E: 2, F: 1, G: 1 }, ALEVEL = { 'A*': 6, A: 5, B: 4, C: 3, D: 2, E: 1 };
// The lowest grade the advert would accept, as a number, or null if it doesn't say.
function gcseNeed(g) {
  const s = g.toUpperCase().replace(/FUNCTIONAL SKILLS?( LEVEL)?( \d)?|LEVEL \d(?! ?[-–] ?\d)|\d+ ?X /g, ' '), n = (s.match(/(?<![\d:])[1-9](?![\d:])/g) || []).map(Number); if (n.length) return Math.min(...n);
  const l = s.match(/A\*|\b[A-G]\b/g); return l ? Math.min(...l.map(x => LETTER[x])) : /PASS/.test(s) ? 4 : null;
}
function aNeed(g) { const s = g.toUpperCase().replace(/A.?LEVELS?/g, ' '), l = s.match(/A\*|\b[A-E]\b/g); return l && l.length < 5 ? Math.min(...l.map(x => ALEVEL[x])) : /PASS/.test(s) ? 1 : null; }
const aName = n => Object.keys(ALEVEL).find(k => ALEVEL[k] === n) || '';
const SCI = /biology|chemistry|physics|science/i, NOTSCI = /computer|social|sport|food|political/i;
const isSci = s => SCI.test(s) && !NOTSCI.test(s);
// Does the subject I have count towards the one they ask for?
function subjectFits(need, have) {
  const a = need.toLowerCase(), b = have.toLowerCase();
  if (!a || /^any\b(?! (other )?(physical|sci|stem|tech|eng))|subjects$|^equivalent\b/.test(a)) return true;
  for (const p of a.split(/\s*(?:,|\/| or | and\/or )\s*/)) {
    if (/math/.test(p)) { if (/math/.test(b)) return true; continue; }
    if (/engl?i/.test(p)) { if (/english/.test(b)) return true; continue; }
    if (/stem\b/.test(a)) { if (/math|comput|engineer|design|techn|electron/.test(b) || isSci(b)) return true; continue; }
    if (/physical science/.test(p)) { if (/physics|chemistry|combined|double/.test(b)) return true; continue; }
    if (/science/.test(p) && !NOTSCI.test(p)) { if (isSci(b)) return true; continue; }
    if (/^it\b|ict|comput/.test(p)) { if (/^it\b|ict|comput|digital/.test(b)) return true; continue; }
    if (/design|technology|engineering/.test(p)) { if (/design|techn|engineer|product|resist/.test(b)) return true; continue; }
    const w = p.replace(/[^a-z ]/g, '').trim(); if (w.length > 2 && (b.includes(w) || w.includes(b))) return true;
  }
  return false;
}
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
// Turns the many ways employers write a qualification into one or more plain ones: [kind, subject, grade, how many]
function tidyQual([kind, subj, grade]) {
  let s = subj.trim(), g = (grade || '').trim();
  const m = s.match(/\(?\bgrades? ([^)]*\)?[^)]*)\)?$/i); if (m && !/[1-9A-C]/.test(g)) { g = m[1]; } if (m) s = s.slice(0, m.index).trim();
  g = g.replace(/^\s*(minimum\s*)?(gcse\s*)?grades?\s*:?\s*/i, '').replace(/\s*\(?or equivalent\)?\.?$/i, '').trim();
  s = s.replace(/\b(gcse|a.?level)['’]?s?\b/gi, ' ').replace(/\(?\bor equivalents?\b\)?/gi, ' ').replace(/^[\s,:-]+|[\s,:-]+$/g, '').replace(/\s+/g, ' ');
  if (/math/i.test(s) && /english/i.test(s) && !/\bor\b|\//i.test(s)) return [[kind, 'English', g, 1], [kind, 'Maths', g, 1]];
  const n = s.match(/\b(\d|one|two|three|four|five|six)\b/i), num = n ? +n[1] || COUNT[n[1].toLowerCase()] : 1;
  if (!s || n && /^(minimum of |at least )?(\d|one|two|three|four|five|six)( x)?( or more)?( of)?( any)?( other| additional)?( subjects?)?( or more)?$/i.test(s) || /^(any|all|another|no specific|one|various)( other| others)?( subjects?)?$|^(relevant|related|appropriate)\b/i.test(s)) return [[kind, num > 1 ? `${num} subjects` : 'any subject', g, num]];
  return [[kind, s, g, 1]];
}
const KNOWN = /math|engl|scien|stem|physics|chem|biol|\bit\b|ict|comput|engineer|design|techn|histor|geograph|business|\bart|music|french|german|spanish|language|food|media|econom|psycholog|sociolog|\bpe\b|religio/i;
// Compares a list of wanted qualifications with mine. state: ok, low (have it, grade too low), no (don't have it), ask (can't tell).
function checkQuals(wanted, me) {
  const list = wanted.flatMap(tidyQual);
  const gcse = me.g.filter(x => x[0] && x[1]).map(x => ({ s: x[0], n: +x[1], used: false })), alev = me.a.filter(x => x[0] === 'A level' && x[2]).map(x => ({ s: x[1], n: ALEVEL[x[2]] || 0, g: x[2], used: false })), other = me.a.filter(x => x[0] !== 'A level');
  const named = x => !subjectFits(x[1], '@@'); // subjects that are named get first pick, "any subject" takes what is left
  const order = list.map((x, i) => [x, i]).sort((p, q) => named(q[0]) - named(p[0])), out = [];
  for (const [[kind, subj, grade, many], i] of order) {
    const r = { kind, subj, grade, many, state: 'ask', gap: 0, have: '' }, isG = /gcse/i.test(kind), isA = /^a.?s?.?.?level/i.test(kind); out[i] = r;
    if (/functional|level [12]\b/i.test(kind + subj) && gcse.length) { const f = gcse.filter(x => /math|english/i.test(x.s) && subjectFits(subj, x.s)), b = f.sort((x, y) => y.n - x.n)[0]; if (b && b.n >= 4) { r.state = 'ok'; r.have = `GCSE ${b.s} ${b.n}`; } continue; }
    if (!isG && !isA) { const m = other.find(x => x[0].toLowerCase().slice(0, 4) === kind.toLowerCase().slice(0, 4) && subjectFits(subj, x[1])); if (m) { r.have = `${m[0]} ${m[1]} ${m[2]}`; r.state = /distinction|merit|pass|[a-e]\b/i.test(grade) ? 'ask' : 'ok'; } continue; }
    const need = isG ? gcseNeed(grade) : aNeed(grade), pool = isG ? gcse : alev;
    if (!pool.length) { if (isA && other.length) r.have = 'your ' + other[0][0] + ' may count'; continue; }
    if (many > 1) { const l = pool.filter(x => need == null || x.n >= need).length; if (l >= many) { r.state = 'ok'; r.have = `${l} of them`; } continue; }
    const all = pool.filter(x => subjectFits(subj, x.s)), fresh = all.filter(x => !x.used), fits = (fresh.length || !named([kind, subj]) ? fresh : all).sort((x, y) => x.n - y.n), pick = fits.find(x => need == null || x.n >= need);
    if (pick) { pick.used = true; r.state = 'ok'; r.gap = need == null ? 0 : pick.n - need; r.have = `${pick.s} ${isG ? pick.n : pick.g}`; }
    else if (fits.length) { const b = fits[fits.length - 1]; b.used = true; r.state = 'low'; r.gap = b.n - need; r.have = `${b.s} ${isG ? b.n : b.g}`; }
    else if (isA && other.length) r.have = 'your ' + other[0][0] + ' may count';
    else if (!KNOWN.test(subj) || isG && !/math|english/i.test(subj) && gcse.length < 5) r.state = 'ask'; // they may not have typed them all in
    else r.state = 'no';
  }
  return out;
}

// --- the day I finish school or college, if I'm still there
function finishDay(me) {
  const yearsLeft = { y10: 1, y11: 0, y12: 1, y13: 0 }[me.stage]; if (yearsLeft == null || !me.stageSet) return '';
  const d = new Date(me.stageSet + 'T12:00'), end = d.getFullYear() + (d.getMonth() >= 8 ? 1 : 0) + yearsLeft; return `${end}-06-27`;
}
const inStudy = me => { const f = finishDay(me); return f && f > dayKey() ? f : ''; };
// a year on, someone who said "Year 11" isn't any more
const ageNow = me => +me.age ? +me.age + (me.stageSet ? Math.floor((Date.now() - new Date(me.stageSet)) / 31557600000) : 0) : 0;

const wordsOf = s => s.toLowerCase().split(/[,;\n]+/).map(x => x.trim()).filter(x => x.length > 1);
const hasWord = (t, w) => new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(t);

// Some adverts are typed in capitals. Well-known initials stay as they are, and so do short words unless the whole name is in capitals.
const INITIALS = /^(NHS|BBC|UK|IBM|BMW|JCB|GSK|PWC|KPMG|BAE|JLR|HMRC|GCHQ|RAF|HSBC|CGI|BDO|RSM|WSP|MBDA|GKN|EDF|SSE|ITV|CIC|LLP|PLC|AECOM|YMCA|NSPCC|RSPCA|RNLI|MOT|IT|HGV|DHL|BUPA|UCL|LSE|USA|TUI|AWE|BT|CNC|DFS|SIG|BAM|EE|QA)$/;
const calm = s => { const shout = !/[a-z]{2}/.test(s.replace(/\b(Ltd|Limited|Plc|and|of|the)\b/g, '')); return s.replace(/\b[A-Z][A-Z'’]+\b/g, w => INITIALS.test(w) || !/[AEIOUY]/.test(w) && w !== 'LTD' || (shout ? w.length < 3 && !/^(OF|IN|AT|ON|TO|BY)$/.test(w) : w.length < 5 && w !== 'LTD') ? w : /^(OF|IN|AT|ON|TO|BY|AND|THE|FOR)$/.test(w) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()); };

const Match = {
  payByLevel: {},
  // Work done once for each new list: how pay compares, and the text that word searches look in.
  prepare(list) {
    this.payByLevel = {}; this.seen = new Map();
    for (const v of list) {
      if (v.y && v.l) (this.payByLevel[v.l] = this.payByLevel[v.l] || []).push(v.y[0]);
      v.e = calm(v.e || ''); if (v.g) for (const g of v.g) g[2] = calm(g[2]); if (v.p) v.p = calm(v.p);
      v.text = [v.t, v.e, v.c, v.i].join(' ');
      const c = STANDARDS[plain((v.c || '').replace(/\s*\((integrated|degree|integrated degree)\)/gi, ''))]; v.done = c || null;
    }
    for (const k in this.payByLevel) this.payByLevel[k].sort((a, b) => a - b);
  },
  payRank(v) { const l = this.payByLevel[v.l]; if (!v.y || !l || l.length < 20) return null; let n = 0; while (n < l.length && l[n] < v.y[0]) n++; return n / l.length; },
  distance(v, me) { if (!me.place) return null; if (!v.g) return null; let best = Infinity, at = null; for (const p of v.g) { const m = miles(me.place.lat, me.place.lon, p[0], p[1]); if (m < best) { best = m; at = p; } } return at ? { miles: best, at } : null; },
  hourly(v) { return v.y && v.h ? v.y[0] / 52 / v.h : null; },
  minWage(v) { return v.s && v.s >= '2027-04-01' ? 8.31 : 8; }, // the legal minimum for apprentices: GOV.UK, checked 11 December 2026

  rivals(v, at) {
    for (const [re, n, name] of RIVALS.named) if (re.test(v.e)) return { n, sure: 3, why: `${name} has said about ${Math.round(n)} people applied for each place` };
    let b = null; if (!/\(level|management|manager|surveyor|architect/i.test(v.c || '') && v.l <= 4) for (const [re, n, name, sure] of RIVALS.trades) if (re.test((v.c || '') + ' ' + v.t)) { b = [n, name, sure]; break; }
    const r = RIVALS.routes[v.ct], l = RIVALS.levels[v.l];
    if (!b) b = r && l ? [Math.sqrt(r[0] * l[0]), `${r[1]} at this level`, 2] : r || l || RIVALS.other;
    let [n, name, sure] = b, why = sure > 1 ? `Last year about ${Math.round(n)} people applied for each place in ${name}` : `About ${n} people apply for each place, as a general estimate: no figure is published for this kind of job`;
    if (RIVALS.big.test(v.e)) { n = Math.sqrt(n * RIVALS.bigRate); why += `, and well-known employers like this get more (about ${Math.round(n)} assumed)`; }
    if (at) { const g = RIVALS.regions[regionOf(at[0], at[1])]; if (g) { const k = Math.pow(g / RIVALS.regionAll, .4); n *= k; why += k > 1 ? `. Competition is higher than average in this part of England` : `. Competition is lower than average in this part of England`; } }
    return { n, sure, why: why + '.', name };
  },

  // What the wording of an advert says, worked out once for each advert.
  read(v) {
    let f = this.seen.get(v); if (f) return f;
    const all = [v.hn, v.r, v.i, v.wk && v.wk.join(' ')].join(' '), m18 = all.match(/(?:must be|aged|over|at least)\s*(?:the age of )?(18|21)\b|\b(18|21)\s*(?:\+|years? (?:old )?(?:or|and) (?:over|above)|or over|and over)/i);
    f = { age: m18 ? +(m18[1] || m18[2]) : 0, drive: /driv(ing|er.?s?) licen[cs]e|full.{0,12}licen[cs]e|ability to drive|own (car|transport|vehicle)/i.test(all), dbs: /\bdbs\b|disclosure and barring/i.test(all),
      late: /\b(weekends?|saturdays?|sundays?|nights?|evenings?|bank holidays?|rota|shift pattern|shift work)\b/i.test(v.hn || '') && !/no (weekend|evening)|monday (to|-) friday,? (no|\d)/i.test(v.hn), stay: /permanent|full.?time (role|position|job|contract)|secure a (role|position|job)/i.test(v.a || '') && !/may not|no guarantee/i.test(v.a),
      extras: [[/pension/i, 'pension'], [/\b(2[5-9]|3\d) days/i, 'extra holiday'], [/laptop|equipment provided|tools provided/i, 'equipment'], [/bonus/i, 'bonus'], [/health ?care|medical|dental/i, 'health cover'], [/travel|rail|bus pass|relocation/i, 'travel help'], [/gym/i, 'gym']].filter(([re]) => re.test(v.b || '')).map(x => x[1]), rivals: new Map() };
    this.seen.set(v, f); return f;
  },

  // Everything the app has to say about one advert, for one person.
  judge(v, me, want) {
    const good = [], bad = [], G = (w, t) => good.push([w, t]), B = (w, t) => bad.push([w, t]), steps = [], S = (x, t) => { if (Math.abs(x) >= .04) steps.push([x, t]); sum += x; };
    let sum = 0, stop = '', fit = 0, fitMax = 0; const F = (w, x) => { fitMax += w; fit += w * clamp(x); };
    const d = this.distance(v, me), far = v.nat ? null : d && d.miles, rq = checkQuals(v.q || [], me), dq = checkQuals(v.d || [], me), shut = v.x ? daysTo(v.x) : null, words = this.read(v), key = d ? d.at : 0;
    let R = words.rivals.get(key); if (!R) words.rivals.set(key, R = this.rivals(v, d && d.at));

    // distance
    if (far != null) {
      F(30, want.dist ? 1.15 - .6 * far / want.dist : 1.1 - far / 60);
      const t = far < 1 ? 'less than a mile' : `${far < 10 ? far.toFixed(1) : Math.round(far)} miles`;
      if (far <= 3 || want.dist && far <= want.dist * .35) G(8, `Close to you: ${t} away`); else if (want.dist && far > want.dist * .8) B(6, `${far > want.dist ? 'Further than you wanted' : 'Near the edge of your distance'}: ${t} away`); else if (far > 25) B(6, `A long way: ${t} each way`);
      if (far > 50) S(-.5, 'It is a long way from you'); else if (far > 25) S(-.2, 'It is a fair way from you'); else if (far <= 5) S(.1, 'You live nearby');
    } else if (v.nat) { F(30, .6); B(3, 'Recruits across the country: check where you would work'); }

    // pay
    const hr = this.hourly(v), min = this.minWage(v), rank = this.payRank(v);
    if (v.y) {
      F(20, want.pay ? .55 + (v.y[0] - want.pay) / want.pay : rank == null ? .5 : rank);
      if (hr && hr < min * 1.06) B(7, v.y[1] > v.y[0] * 1.15 ? `Pay starts at about £${hr.toFixed(2)} an hour, close to the legal minimum for apprentices, and goes up with age` : `Low pay: about £${hr.toFixed(2)} an hour, when the legal minimum for apprentices is £${min.toFixed(2)}`);
      else if (rank != null && rank >= .75) G(8, `Well paid: ${money(v.y[0])} a year, more than ${Math.floor(rank * 100)}% of level ${v.l} adverts`);
      else if (want.pay && v.y[0] >= want.pay * 1.1) G(6, `${money(v.y[0] - want.pay)} a year more than you asked for`);
      else if (rank != null && rank < .25) B(5, `${money(v.y[0])} a year is in the lowest quarter for level ${v.l}`);
    } else { F(20, .35); B(3, 'The advert does not give the pay in figures'); }

    // level and training
    F(15, !want.levels.length || want.levels.includes(v.l) ? 1 : 0);
    const deg = /degree/i.test(v.c + ' ' + v.t) && v.l >= 6; if (deg) G(9, 'You get a degree with no tuition fees'); else if (v.l >= 6) G(4, 'Degree-level training with no tuition fees'); if (v.fd) G(3, 'A foundation apprenticeship, made for people starting out');
    if (v.m >= 48) B(4, `A long commitment: ${months(v.m)}`); if (want.long && v.m > want.long) B(5, `Longer than you wanted: ${months(v.m)}`);
    if (v.done) { F(8, v.done[0] / 85); if (v.done[0] >= 72) G(5, `${Math.round(v.done[0])}% of people finish this course (the average is 65%)`); else if (v.done[0] < 52) B(5, `Only ${Math.round(v.done[0])}% of people finish this course (the average is 65%)`); }

    // kind of work
    F(17, !want.routes.length ? .6 : want.routes.includes(v.ct) ? 1 : 0);
    const liked = wordsOf(want.words).filter(w => hasWord(v.text, w)); if (liked.length) { G(5, 'Mentions what you are looking for: ' + liked.slice(0, 3).join(', ')); F(8, 1); } else if (want.words.trim()) F(8, 0);

    // grades
    const q = { ok: rq.filter(x => x.state === 'ok'), low: rq.filter(x => x.state === 'low'), no: rq.filter(x => x.state === 'no'), ask: rq.filter(x => x.state === 'ask') };
    const say = x => /^(any|\d) subjects?$/.test(x.subj) ? `${x.many > 1 ? x.many + ' ' : ''}${x.kind.replace(/ or equivalent/i, '')}${x.many > 1 ? 's' : ''}${x.grade ? ' at ' + x.grade : ''}` : `${x.subj}${x.grade ? ' ' + x.grade : ''}${/gcse/i.test(x.kind) ? '' : ' ' + x.kind}`.trim();
    if (rq.length && !q.low.length && !q.no.length) {
      if (!q.ask.length) { const over = q.ok.reduce((a, x) => a + Math.min(3, x.gap), 0) / q.ok.length; S(.35 + Math.min(.45, over * .16), over >= 1 ? 'Your grades are above what they ask for' : 'You meet every grade they ask for'); G(over >= 1 ? 8 : 7, over >= 1 ? 'Your grades are above what they ask for' : 'You have all the grades they ask for'); }
      else if (q.ok.length) S(.1, 'You meet the grades that could be checked');
    }
    for (const x of q.low) { S(x.gap === -1 ? -1.5 : -2.5, `${say(x)} needed, you have ${x.have}`); B(10, `Needs ${say(x)}: you have ${x.have}`); }
    for (const x of q.no) { S(-2.5, `${say(x)} needed`); B(10, `Needs ${say(x)}, which is not in your list`); }
    if (q.low.length + q.no.length) stop = 'You don’t meet a grade they say is essential';
    if (q.ask.length) B(me.g.length ? 4 : 2, me.g.length ? `Check you have: ${[...new Set(q.ask.map(say))].slice(0, 3).join(', ')}` : 'Add your grades under You, to check them against this advert');
    const dOk = dq.filter(x => x.state === 'ok').length; if (dq.length && me.g.length) { if (dOk === dq.length) { S(.3, 'You also have the grades they would like'); G(4, 'You also have the grades they would like'); } else if (dq.some(x => x.state === 'low' || x.state === 'no')) { S(-.25, 'Others may have grades they would like and you don’t'); B(3, `They would like ${say(dq.find(x => x.state === 'low' || x.state === 'no'))}`); } }
    if (v.lk) B(3, 'Check the full advert for the grades they ask for'); else if (!rq.length && !dq.length) G(3, 'No grades are asked for');
    const l3 = me.a.length > 0; if (!rq.length && v.l >= 6 && !l3 && (me.g.length || me.stage)) { S(-1.6, 'Most people on degree-level apprenticeships have A levels or similar'); B(6, 'Degree level: most people have A levels or similar'); } else if (!rq.length && v.l >= 4 && v.l < 6 && !l3 && (me.g.length || me.stage)) S(-.8, 'Most people at this level have A levels or similar');

    // experience and skills
    const rel = me.x.filter(x => (x.r || []).includes(v.ct)), gen = me.x.filter(x => !rel.includes(x));
    if (rel.length) { S(Math.min(.9, .5 + .2 * (rel.length - 1)), 'You have experience in this kind of work'); G(7, `Your experience fits: ${rel[0].t || rel[0].k.toLowerCase()}`); }
    if (gen.length) S(Math.min(.3, .15 * gen.length), 'You have other experience to talk about'); if (!me.x.length && (me.g.length || me.stage)) S(-.2, 'You have not listed any experience');
    if (v.k && v.k.length && me.sk.length) { const n = v.k.filter(k => me.sk.includes(k)).length, f = n / v.k.length; S(f * .4 - .1, f > .5 ? 'You have most of the skills they list' : 'You have some of the skills they list'); if (f >= .6) G(4, `You have ${n} of the ${v.k.length} skills they list`); }

    // things that could rule you out
    const age = ageNow(me), needAge = words.age;
    if (needAge && age && age < needAge) { const turns = v.s ? age + Math.max(0, (new Date(v.s) - Date.now()) / 31557600000) : age; if (turns < needAge - 1) stop = stop || `You need to be ${needAge}`; S(-1.2, `It mentions being ${needAge}`); B(9, `It mentions being ${needAge} or over: check before you apply`); }
    if (words.drive) { if (me.lic) { S(.15, 'You have a driving licence, which it mentions'); G(4, 'It mentions driving, and you have a licence'); } else { S(-.5, 'It mentions driving or your own transport'); B(7, 'It mentions driving or having your own transport'); } }
    const fin = inStudy(me); if (fin) F(16, v.s && v.s < fin ? 0 : 1); if (fin && v.s && v.s < fin) { if (me.stage === 'y10' || me.stage === 'y11') { stop = stop || 'It starts before you can leave school'; S(-3, 'It starts before you can leave school'); B(10, `Starts ${niceDate(v.s)}, before you can leave school`); } else B(8, `Starts ${niceDate(v.s)}, before your course ends`); }
    else if (v.s && want.start && v.s < want.start) B(5, `Starts ${niceDate(v.s)}, earlier than you wanted`);

    // the rest
    if (shut != null) { if (shut <= 1) B(6, shut <= 0 ? 'Closes today' : 'Closes tomorrow'); else if (shut <= 5) B(4, `Closes in ${shut} days`); else if (shut >= 21) G(1, `${Math.floor(shut / 7)} weeks left to apply`); }
    if (v.o) { const up = -daysTo(v.o); if (up <= 3) { S(.1, 'It is newly posted: early applications do better'); G(2, 'Only just posted, so you can be early'); } else if (up > 35 && !(shut > 21)) { S(-.1, 'It has been up for a while'); B(2, `Posted ${up} days ago: they may already be interviewing`); } }
    if (v.n >= 5) G(5, `${v.n} places, so more than one person gets in`); else if (v.n > 1) G(2, `${v.n} places`);
    if (v.h > 40) B(4, `Long hours: ${v.h} a week`); else if (v.h && v.h < 30) B(2, `Part-time: ${v.h} hours a week`);
    if (words.late) B(3, 'May include evenings, nights or weekends');
    if (words.stay) G(4, 'Talks about a permanent job afterwards');
    const ben = words.extras; if (ben.length) G(2 + ben.length * .5, 'Extras: ' + ben.join(', '));
    if (v.dc && me.dis) { S(.35, 'Disability Confident: meeting the essentials can get you an interview'); G(6, 'Disability Confident: you can ask to be considered for an interview if you meet the essentials'); }
    if (R.n >= 25) B(5, `Very competitive: about ${Math.round(R.n)} people for each place`); else if (R.sure > 1 && R.n <= 11) G(2, 'Less competitive than most');
    if (words.dbs) B(.5, 'You will need a background (DBS) check');

    // the chance
    const p0 = 1 / Math.max(1.5, R.n); let p = unlogit(logit(p0) + sum); p = clamp(p, .003, .7); if (stop) p = Math.min(p, .03);
    const known = (me.g.length ? 1 : 0) + (me.x.length || me.sk.length ? 1 : 0), spread = [.95, .75, .6, .5][R.sure] + (2 - known) * .15, lo = unlogit(logit(p) - spread), hi = Math.min(.8, unlogit(logit(p) + spread));
    const band = stop ? 0 : p >= .25 ? 5 : p >= .14 ? 4 : p >= .075 ? 3 : p >= .035 ? 2 : 1;
    good.sort((a, b) => b[0] - a[0]); bad.sort((a, b) => b[0] - a[0]); fit = fitMax ? fit / fitMax : .5; if (stop) fit *= .8;
    return { v, d, far, good: good.map(x => x[1]), bad: bad.map(x => x[1]), rq, dq, rivals: R, p0, p, lo, hi, band, stop, steps, known, shut, fit, score: .62 * fit + .38 * clamp(.5 + .28 * Math.log(p / .09) / Math.log(2)) };
  },

  // Is it something the person wants to see at all?
  wanted(v, d, want) {
    if (v.x && v.x < dayKey()) return false; if (Store.data.hidden[v.id]) return false;
    if (want.levels.length && !want.levels.includes(v.l)) return false;
    if (want.routes.length && !want.routes.includes(v.ct)) return false;
    if (want.pay) { if (!v.y) { if (!want.nopay) return false; } else if (v.y[0] < want.pay) return false; }
    if (want.dist && Store.data.me.place && !v.nat && (!d || d.miles > want.dist)) return false;
    if (want.start && v.s && v.s < want.start) return false; if (want.long && v.m > want.long) return false; if (want.dc && !v.dc) return false;
    const no = wordsOf(want.avoid); if (no.some(w => hasWord(v.text, w))) return false;
    const yes = wordsOf(want.words); if (yes.length && !yes.some(w => hasWord(v.text, w))) return false;
    return true;
  },
  find() {
    const { me, want } = Store.data, out = [];
    for (const v of Adverts.list) if (this.wanted(v, this.distance(v, me), want)) { const j = this.judge(v, me, want); if (!(want.short && j.stop)) out.push(j); }
    const by = { best: (a, b) => b.score - a.score, chance: (a, b) => b.p - a.p, near: (a, b) => (a.far ?? 1e4) - (b.far ?? 1e4), pay: (a, b) => (b.v.y ? b.v.y[0] : 0) - (a.v.y ? a.v.y[0] : 0), closing: (a, b) => (a.shut ?? 999) - (b.shut ?? 999), fresh: (a, b) => (b.v.o || '').localeCompare(a.v.o || '') };
    return out.sort(by[want.sort] || by.best);
  }
};
const BANDS = [['Not yet', 'You don’t meet something essential'], ['Very low', ''], ['Low', ''], ['Fair', ''], ['Good', ''], ['Strong', '']];
const oneIn = p => p >= .45 ? 'about 1 in 2' : p >= .3 ? 'about 1 in 3' : `about 1 in ${p > .07 ? Math.round(1 / p) : p > .02 ? Math.round(1 / p / 5) * 5 : Math.round(1 / p / 50) * 50 || 50}`;
const pct = p => p < .01 ? 'under 1%' : Math.round(p * 100) + '%';
