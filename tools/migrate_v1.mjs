#!/usr/bin/env node
// One-off: build the fleet log from the v1 snapshot files in git history.
//
//   node tools/migrate_v1.mjs
//
// Batch a = initial import (def19af), batch b = the 11 Nov fact-check (d7a755d). Both describe 6 Nov 2026.
// Events from a are written first; b adds only what changed: a correction that `replaces` an a-event, a new
// event, or a `retract`. That keeps what we believed before the fact-check, so it can be scored.
//
// Writes data/log/events.jsonl, groups.json and sources.json (overwriting them). Needs data/log/ships.json
// (tools/nvr_roster.py) and data/log/places.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG = path.join(ROOT, 'data', 'log');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
const readJSON = f => JSON.parse(fs.readFileSync(path.join(LOG, f), 'utf8'));

const BATCHES = [
  { letter: 'a', rev: 'def19af', file: 'data.js', label: 'initial import' },
  { letter: 'b', rev: 'd7a755d', file: 'data.js', label: 'fact-check' },
];

function loadV1(code) {
  return vm.runInNewContext(code + '\n;({ SNAPSHOT, SRC, SHIPS, GROUPS })', {});
}

const ROSTER = readJSON('ships.json').ships;
const PLACES = readJSON('places.json').places;
const NVR_PLACE = {};
const NAME_PLACE = {};
for (const [id, p] of Object.entries(PLACES)) {
  for (const n of p.nvr || []) NVR_PLACE[n] = id;
  NAME_PLACE[p.name.split(',')[0].toLowerCase()] = id;
}

// v1 place labels → place id, plus the part of the label that the place id loses.
const PLACE_OF = {
  'Changi Naval Base, Singapore': ['singapore', 'Changi Naval Base'], 'Singapore': ['singapore'],
  'Arabian Sea (approx.)': ['arabian-sea'], 'Arabian Sea (last reported)': ['arabian-sea', 'last reported'],
  'Arabian Sea': ['arabian-sea'], 'Indian Ocean (last reported)': ['indian-ocean', 'last reported'],
  'Indian Ocean': ['indian-ocean'], 'Yokosuka, Japan': ['yokosuka'], 'Yokosuka': ['yokosuka'],
  'Yokosuka, Japan (elements)': ['yokosuka', 'elements of the group'],
  'Western Atlantic (undisclosed)': ['western-atlantic', 'exact area not disclosed'],
  'NAS North Island, San Diego': ['san-diego', 'NAS North Island'], 'San Diego': ['san-diego'],
  'Bremerton, Wash.': ['bremerton'], 'Naval Station Norfolk': ['norfolk'], 'Norfolk': ['norfolk'],
  'Newport News, Va.': ['newport-news'], 'Keen Sword 27': ['japan-pacific', 'Exercise Keen Sword 27'],
  'South China Sea': ['south-china-sea'], 'Guam': ['guam'], 'Da Nang': ['da-nang'], 'Strait of Malacca': ['malacca'],
  'Off southern Africa': ['off-southern-africa'], 'Phuket': ['phuket'], 'Pearl Harbor': ['pearl-harbor'],
  'Iwo Jima': ['iwo-jima'],
};
function placeOf(label) {
  const p = PLACE_OF[label];
  if (!p) throw new Error(`No place id for v1 label "${label}"; add it to PLACE_OF`);
  return { place: p[0], ...(p[1] ? { detail: p[1] } : {}) };
}

const STATUS_DETAIL = { ford: 'post-deployment maintenance', truman: 'refueling and complex overhaul (RCOH)',
  stennis: 'refueling and complex overhaul (RCOH)', nimitz: 'training carrier: carrier qualifications' };

// ---- dates in v1 track labels ("27 Sep", "16–19 Oct", "early Nov", "Apr–Sep", "19 Aug →", "~8–12 Oct") ----
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function monthWin(y, m, part) {
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const [a, b] = { early: [1, 10], mid: [11, 20], late: [21, last] }[part] || [1, last];
  return [ymd(y, m, a), ymd(y, m, b)];
}
function parseTrackDate(s, y = 2026) {
  if (!s) return null;
  let t = s.trim(), approx = false;
  if (t.startsWith('~')) { approx = true; t = t.slice(1); }
  t = t.replace(/\s*→$/, '');
  let m;
  if ((m = t.match(/^(\d+)–(\d+) (\w{3})$/))) return { at: ymd(y, MON[m[3]], +m[1]), until: ymd(y, MON[m[3]], +m[2]), approx };
  if ((m = t.match(/^(\d+) (\w{3})–(\d+) (\w{3})$/))) return { at: ymd(y, MON[m[2]], +m[1]), until: ymd(y, MON[m[4]], +m[3]), approx };
  if ((m = t.match(/^(\d+) (\w{3})$/))) return { at: ymd(y, MON[m[2]], +m[1]), approx };
  if ((m = t.match(/^(early|mid|late)[- ](\w{3})$/))) return { at: monthWin(y, MON[m[2]], m[1]), approx };
  if ((m = t.match(/^(?:(early|mid|late) )?(\w{3})–(\w{3})$/))) return { at: monthWin(y, MON[m[2]], m[1]), until: monthWin(y, MON[m[3]]), approx };
  throw new Error(`Unparsed track date "${s}"`);
}
const first = at => (Array.isArray(at) ? at[0] : at);
const last = at => (Array.isArray(at) ? at[1] : at);

// ---- claims: everything a v1 version asserts, keyed so two versions can be compared ----
function claims(V, letter) {
  const urlKey = new Map(Object.entries(V.SRC).map(([k, v]) => [v.u, k]));
  const keys = list => list.map(s => urlKey.get(s.u) || (() => { throw new Error(`unknown source ${s.u}`); })());
  const S = (...ks) => ks.filter(k => V.SRC[k]);
  const out = new Map();
  const put = (k, ev) => out.set(k, ev);

  for (const g of V.GROUPS) {
    const src = keys(g.sources);
    const isGroup = g.kind === 'CSG' || g.kind === 'ARG';
    const subj = isGroup ? { group: g.id } : { ship: g.flag };
    const sid = isGroup ? g.id : g.flag;
    const t0 = g.track.length ? parseTrackDate(g.track[0][3]) : null;
    const start = t0 ? t0.at : g.asOf;
    const here = placeOf(g.place);
    const port = PLACES[here.place].kind === 'port';

    put(`status|${sid}`, { type: 'status', ...subj, at: isGroup ? start : g.asOf, status: g.status,
      ...(STATUS_DETAIL[g.id] ? { detail: STATUS_DETAIL[g.id] } : {}), basis: 'reported', conf: 'confirmed', src });
    put(`now|${sid}`, { type: 'fix', ...subj, at: g.asOf, ...here, fleet: g.fleet, basis: 'reported',
      conf: port ? 'confirmed' : 'reported', note: g.note, src });

    const pts = g.track.map(p => ({ p, d: parseTrackDate(p[3]) }));
    pts.forEach(({ p: [lon, lat, label], d }, i) => {
      if (!d) {
        const prev = pts.slice(0, i).reverse().find(x => x.d), next = pts.slice(i + 1).find(x => x.d);
        put(`track|${sid}|${i}`, { type: 'via', ...subj, at: [last(prev.d.until || prev.d.at), first(next.d.at)],
          label, ll: [lon, lat], basis: 'inferred' });
        return;
      }
      const pl = placeOf(label);
      put(`track|${sid}|${i}`, { type: 'fix', ...subj, at: d.at, ...(d.until ? { until: d.until } : {}), ...pl,
        basis: 'reported', conf: PLACES[pl.place].kind === 'port' ? 'confirmed' : 'reported',
        ...(d.approx ? { note: 'Dates approximate.' } : {}), src });
    });

    if (isGroup) for (const [hull, conf] of g.ships)
      put(`member|${hull}|${g.id}`, { type: 'member', ship: hull, in: g.id, at: start, basis: 'reported', conf, src,
        ...(t0 ? {} : { note: 'Start date unknown; first reported with the group on this date.' }) });
  }

  // Home ports that disagree with the NVR, or that say when they changed.
  for (const [hull, s] of Object.entries(V.SHIPS)) {
    if (!s.home) continue;
    // "San Diego → Bremerton (by end 2026)": the move is a forecast, added by hand below
    const home = s.home.split(' → ')[0];
    const m = home.match(/^([^(]+?)\s*(?:\((?:from ([^,]+), (\w{3}) (\d{4})|[^)]*)\))?$/);
    const port = NAME_PLACE[m[1].split(',')[0].trim().toLowerCase()];
    if (!port) throw new Error(`No place for home "${s.home}"`);
    if (home !== s.home) continue;
    const nvr = NVR_PLACE[ROSTER[hull]?.homeport];
    if (!m[2] && port === nvr) continue;
    put(`home|${hull}`, { type: 'home', ship: hull, port, at: m[2] ? monthWin(+m[4], MON[m[3]]) : V.SNAPSHOT.date,
      basis: 'reported', conf: 'reported', ...(m[2] ? { note: `From ${m[2]}.` } : {}), src: [] });
  }

  // ---- read from the notes by hand: forecasts and transitions the v1 fields could not hold ----
  const lincolnBack = letter === 'a' ? '2026-10-10' : '2026-10-08';
  put('status|CVN-72', { type: 'status', ship: 'CVN-72', at: lincolnBack, status: 'inport', basis: 'reported',
    conf: 'confirmed', note: 'Returned to San Diego after a 300+ day deployment.', src: S('twzSG', 'kpbsLincoln', 'usniOct13') });
  put('return|CVN-72', { type: 'fix', ship: 'CVN-72', at: lincolnBack, place: 'san-diego', activity: 'arrived',
    basis: 'reported', conf: 'confirmed', src: S('twzSG', 'kpbsLincoln') });
  put('fc|lincoln-home', { type: 'home', ship: 'CVN-72', port: 'bremerton', at: ['2026-11-06', '2026-12-31'],
    basis: 'forecast', conf: 'reported', note: 'Shifting home port to Bremerton by year’s end, ahead of drydocking.', src: S('twzSG') });
  put('fc|ford-maint', { type: 'status', ship: 'CVN-78', at: ['2026-11-06', '2027-03-31'], status: 'inport',
    detail: 'post-deployment maintenance finished', basis: 'forecast', conf: 'reported',
    note: 'Maintenance expected to finish by March 2027.', src: S('twzSG') });
  put('fc|tr-centcom', { type: 'fix', group: 'tr', place: 'arabian-sea', detail: 'Middle East (CENTCOM)',
    at: letter === 'a' ? ['2026-11-15', '2026-11-30'] : ['2026-11-15', '2026-12-31'], basis: 'forecast', conf: 'reported',
    note: letter === 'a' ? 'Arrival in CENTCOM expected mid-to-late November.'
      : 'Arrival in CENTCOM expected no earlier than mid-November; expected to relieve the George Washington CSG.',
    src: S('usniTRsg', 'twzSG') });
  put('fc|makin-centcom', { type: 'fix', group: 'makin', place: 'arabian-sea', detail: 'Middle East, to relieve the Boxer ARG',
    at: ['2026-11-06', '2026-12-31'], basis: 'forecast', conf: letter === 'a' ? 'reported' : 'unconfirmed',
    note: letter === 'a' ? 'Reportedly bound for the Middle East.' : 'Reportedly bound for the Middle East; destination not officially confirmed.',
    src: S('stripesMI') });

  if (letter === 'b') {
    const gwSrc = keys(V.GROUPS.find(g => g.id === 'gw').sources);
    // Ross and Mason sailed with Bush from Norfolk (unchanged from a); Ross later moved to GW, Mason went independent.
    put('member|DDG-71|ghwb', { type: 'member', ship: 'DDG-71', in: 'ghwb', at: '2026-03-31', basis: 'reported', conf: 'confirmed', src: [] });
    put('member|DDG-71|gw', { type: 'member', ship: 'DDG-71', in: 'gw', from: 'ghwb', at: ['2026-08-19', '2026-11-02'],
      basis: 'reported', conf: 'confirmed',
      note: 'With the George Washington group by the 2 Nov tracker; the earliest it could have joined is GW’s arrival in the Arabian Sea on 19 Aug.',
      src: S('usniNov2') });
    put('member|DDG-87|ghwb', { type: 'member', ship: 'DDG-87', in: 'ghwb', at: '2026-03-31', basis: 'reported', conf: 'reported', src: [] });
    put('member|DDG-87|none', { type: 'member', ship: 'DDG-87', in: null, from: 'ghwb', at: ['2026-03-31', '2026-11-02'],
      basis: 'reported', conf: 'reported', note: 'Operating independently in the region by 2 Nov; when it left the Bush group is not known.',
      src: S('usniNov2') });
    put('status|DDG-87', { type: 'status', ship: 'DDG-87', at: '2026-03-31', status: 'deployed', basis: 'reported', conf: 'reported',
      note: 'Deployed with the Bush group; still deployed, operating on its own, by 2 Nov.', src: S('usniNov2') });
    // Robert Smalls left GW in late August, then left Japan for San Diego.
    put('member|CG-62|gw', { type: 'member', ship: 'CG-62', in: 'gw', at: '2026-05-23', basis: 'reported', conf: 'confirmed', src: [] });
    put('member|CG-62|none', { type: 'member', ship: 'CG-62', in: null, from: 'gw', at: ['2026-08-21', '2026-08-31'],
      basis: 'reported', conf: 'reported', note: 'Detached from the George Washington group in late August.', src: gwSrc });
    put('fix|CG-62|yokosuka', { type: 'fix', ship: 'CG-62', at: '2026-10-05', place: 'yokosuka', activity: 'departed',
      basis: 'reported', conf: 'confirmed', note: 'Left Yokosuka for San Diego as Japan’s last forward-deployed cruiser.', src: S('stripesSmalls') });
    put('home|CG-62', { type: 'home', ship: 'CG-62', port: 'san-diego', at: ['2026-10-05', '2026-10-31'], basis: 'reported',
      conf: 'confirmed', note: 'From Yokosuka.', src: S('stripesSmalls') });
    // Benfold had moved to Everett in Nov 2025 and never sailed with GW in 2026.
    put('home|DDG-65', { type: 'home', ship: 'DDG-65', port: 'everett', at: '2025-11-25', basis: 'reported', conf: 'confirmed',
      note: 'From Yokosuka.', src: S('dvidsBenfoldHome') });
    put('fix|DDG-65|everett', { type: 'fix', ship: 'DDG-65', at: '2026-10-17', place: 'everett', activity: 'arrived',
      basis: 'reported', conf: 'confirmed', note: 'Returned home after a Pacific deployment.', src: S('stripesBenfold') });
    put('status|DDG-65', { type: 'status', ship: 'DDG-65', at: '2026-10-17', status: 'inport', basis: 'reported', conf: 'confirmed', src: S('stripesBenfold') });
    put('home|CVN-68', { type: 'home', ship: 'CVN-68', port: 'norfolk', at: '2026-07-09', basis: 'reported', conf: 'confirmed',
      note: 'From Bremerton.', src: S('usniNimitzNor') });
    put('fc|nimitz-inactive', { type: 'status', ship: 'CVN-68', at: ['2027-03-01', '2027-03-31'], status: 'inactive',
      basis: 'forecast', conf: 'reported', note: 'Deactivation planned for March 2027.', src: S('twzSG', 'usniNimitzNor') });
  }
  return out;
}

// Two claims are the same if they differ only in wording or citations.
const substance = e => JSON.stringify(e, (k, v) => (['src', 'note', 'detail', 'fleet'].includes(k) ? undefined : v));

// ---- build ----
const versions = BATCHES.map(b => ({
  ...b,
  V: loadV1(git('show', `${b.rev}:${b.file}`)),
  rec: git('log', '-1', '--date=format:%Y-%m-%dT%H:%M', '--format=%cd', b.rev).trim(),
}));
const head = loadV1(fs.readFileSync(path.join(ROOT, 'data', 'fleet.js'), 'utf8'));
const lastV = versions.at(-1).V;
for (const k of ['GROUPS', 'SNAPSHOT'])
  if (JSON.stringify(head[k]) !== JSON.stringify(lastV[k])) console.warn(`warning: data/fleet.js ${k} differs from ${versions.at(-1).rev}; add a batch`);

const events = [];
const counters = {};
function emit(ev, b) {
  const tag = b.rec.slice(0, 10).replaceAll('-', '') + b.letter;
  counters[tag] = (counters[tag] || 0) + 1;
  const e = { id: `${tag}-${String(counters[tag]).padStart(3, '0')}`, rec: b.rec, ...ev };
  if (e.src && !e.src.length) delete e.src;
  events.push(e);
  return e.id;
}

const [A, B] = versions;
const ca = claims(A.V, 'a'), cb = claims(B.V, 'b');
const idA = {};
for (const [k, e] of ca) idA[k] = emit(e, A);
for (const [k, e] of cb) {
  const old = ca.get(k);
  if (!old) { emit(e, B); continue; }
  if (k.startsWith('now|') && JSON.stringify(old.at) !== JSON.stringify(e.at)) { emit(e, B); continue; } // a newer sighting, not a correction
  // The group note lives on its latest fix, so a rewritten note is worth a new version of that fix.
  if (substance(old) === substance(e) && !(k.startsWith('now|') && old.note !== e.note)) continue;
  // Same status seen on another date is not news. Lincoln's is the exception: its date is when it changed.
  if (k.startsWith('status|') && old.status === e.status && k !== 'status|CVN-72') continue;
  // Same membership first seen on a later date (groups with no route): the earlier sighting stands.
  if (k.startsWith('member|') && old.in === e.in && old.conf === e.conf && e.note?.startsWith('Start date unknown')) continue;
  emit({ ...e, replaces: [idA[k]] }, B);
}
for (const [k] of ca)
  if (!cb.has(k)) emit({ type: 'retract', replaces: [idA[k]], basis: 'reported', note: 'Dropped in the 11 Nov fact-check.' }, B);

// ---- groups.json, sources.json ----
const groups = Object.fromEntries(head.GROUPS.filter(g => g.kind === 'CSG' || g.kind === 'ARG').map(g =>
  [g.id, { name: g.name, short: g.short, kind: g.kind, desig: g.desig, flag: g.flag, embarked: g.embarked, personnel: g.personnel }]));

const PUBLISHERS = {
  navy: { name: 'U.S. Navy and DoD (Navy.mil, DVIDS, fleet and type-command sites, NVR)', grade: 'A',
    domains: ['navy.mil', 'dvidshub.net', 'marines.mil', 'defense.gov'] },
  usni: { name: 'USNI News', grade: 'B', domains: ['news.usni.org'] },
  twz: { name: 'The War Zone', grade: 'B', domains: ['twz.com'] },
  stripes: { name: 'Stars and Stripes', grade: 'B', domains: ['stripes.com'] },
  mt: { name: 'Military Times / Navy Times', grade: 'B', domains: ['militarytimes.com', 'navytimes.com'] },
  local: { name: 'Local news (KPBS, WHRO)', grade: 'B', domains: ['kpbs.org', 'whro.org'] },
  wiki: { name: 'Wikipedia', grade: 'C', domains: ['wikipedia.org'] },
  navsource: { name: 'NavSource', grade: 'C', domains: ['navsource.net'] },
  armyrec: { name: 'Army Recognition', grade: 'F', domains: ['armyrecognition.com'] },
};
const pubOf = u => {
  const host = new URL(u).hostname;
  return Object.keys(PUBLISHERS).find(p => PUBLISHERS[p].domains.some(d => host === d || host.endsWith('.' + d))) || null;
};
const allSrc = Object.assign({}, ...versions.map(v => v.V.SRC), head.SRC);
const sources = Object.fromEntries(Object.entries(allSrc).map(([k, s]) => [k, { t: s.t, u: s.u, pub: pubOf(s.u) }]));
const unknownPub = Object.entries(sources).filter(([, s]) => !s.pub).map(([k]) => k);
if (unknownPub.length) console.warn('sources with no publisher:', unknownPub.join(', '));
const cited = new Set(events.flatMap(e => e.src || []));
const missing = [...cited].filter(k => !sources[k]);
if (missing.length) throw new Error(`events cite unknown sources: ${missing}`);

fs.writeFileSync(path.join(LOG, 'groups.json'), JSON.stringify({
  _about: 'Named formations. Which ships sail with a group, and when, is in events.jsonl (type "member").', groups }, null, 1) + '\n');
fs.writeFileSync(path.join(LOG, 'sources.json'), JSON.stringify({
  _about: 'Publishers carry a reliability grade on the NATO Admiralty scale: A completely reliable, B usually reliable, C fairly reliable, D not usually reliable, E unreliable, F cannot be judged yet. These are starting grades, to be checked against how often each publisher’s claims survive later reports. Sources are cited by key from events.jsonl and data/fleet.js.',
  publishers: Object.fromEntries(Object.entries(PUBLISHERS).map(([k, p]) => [k, { name: p.name, grade: p.grade, domains: p.domains }])),
  sources }, null, 1) + '\n');
fs.writeFileSync(path.join(LOG, 'events.jsonl'), events.map(e => JSON.stringify(e)).join('\n') + '\n');

const by = t => events.filter(e => e.id.includes(t)).length;
console.log(`events: ${events.length} (a: ${by('a-')}, b: ${by('b-')}); groups: ${Object.keys(groups).length}; sources: ${Object.keys(sources).length}`);
console.log('b corrections:', events.filter(e => e.replaces && e.type !== 'retract').length, ' retractions:', events.filter(e => e.type === 'retract').length);
