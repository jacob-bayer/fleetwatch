/* Fleetwatch app: map, timeline, clustering, inspector, ribbons, popovers and hash routing.
   Where ships are comes from the fleet log in data/log/, resolved for the map's date by js/fleetlog.js (rules in
   docs/data-model.md). Ship profiles, honors and air wings come from the globals in data/*.js (see README). */
(function(){
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Marker colors: strike groups, amphibious groups and carriers as before; SHIP for any other ship on its own.
const KHEX = { CSG: '#4cc9f0', ARG: '#f7b267', CVN: '#9fb0c3', SHIP: '#8193a7' };
const STATUS_LBL = { deployed: 'Deployed', underway: 'Underway', inport: 'In port', maint: 'Maintenance', inactive: 'Inactive' };
const SVGNS = 'http://www.w3.org/2000/svg';
const PHONE = matchMedia('(max-width:820px)');

// sel: what the inspector is about: 'g:<group id>', 'p:<port id>', 's:<hull>' (a ship on its own), 'u' (ships with no
// known position). ship: the hull open in the inspector, inside sel. portSet: ports that shared the clicked marker.
const state = { center: 150, layers: { tracks: true, fleets: true, home: true }, filter: 'all', q: '', sel: null, ship: null, person: null, portSet: null, k: 1, date: null, asOf: null };
try { const s = JSON.parse(localStorage.getItem('fw-prefs') || '{}'); if (s.center) state.center = s.center; if (s.layers) Object.assign(state.layers, s.layers); } catch (e) {}
const savePrefs = () => { try { localStorage.setItem('fw-prefs', JSON.stringify({ center: state.center, layers: state.layers })); } catch (e) {} };
// Set an attribute only when it changes, for code that runs on every frame of a gesture or a slider drag.
const setA = (el, n, v) => { if (el.getAttribute(n) !== v) el.setAttribute(n, v); };

/* ---------------- the fleet log ---------------- */
let LOG = null, PLACES = {}, ROSTER = {}, LGROUPS = {}, TYPE_NAMES = {}, SOURCES = {}, RECS = [], DMIN = '', DMAX = '', DDEF = '';
let V = null; // the fleet on state.date as believed on state.asOf (buildView)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dm = s => `${+s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]}`;
const dmy = s => `${dm(s)} ${s.slice(0, 4)}`;
const recLabel = r => (r.length > 10 ? `${dmy(r.slice(0, 10))}, ${r.slice(11, 16)}` : dmy(r));
const pad2 = n => String(n).padStart(2, '0');
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const clampDate = d => (d < DMIN ? DMIN : d > DMAX ? DMAX : d);
const ago = n => (n <= 0 ? 'the same day' : n === 1 ? '1 day ago' : `${n} days ago`);
const spanLabel = (a, b) => (!b || a === b ? dm(a) : a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8, 10)}–${dm(b)}` : `${dm(a)} – ${dm(b)}`);
const first = at => (Array.isArray(at) ? at[0] : at), last = at => (Array.isArray(at) ? at[1] : at);
// When an event was true: a day, a window, or a stay until `until`.
const whenLabel = e => spanLabel(first(e.at), e.until ? last(e.until) : Array.isArray(e.at) ? e.at[1] : null);
const tEnd = e => LOG.mid(e.until || e.at);

async function loadLog() {
  const get = f => fetch('data/log/' + f).then(r => {
    if (!r.ok) throw new Error(`data/log/${f}: HTTP ${r.status}`);
    return f.endsWith('.jsonl') ? r.text() : r.json();
  });
  const [ships, places, groups, sources, lines] = await Promise.all(['ships.json', 'places.json', 'groups.json', 'sources.json', 'events.jsonl'].map(get));
  const events = lines.split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
  LOG = FleetLog.create({ ships, places, groups, events });
  PLACES = LOG.places; ROSTER = LOG.ships; LGROUPS = LOG.groups; TYPE_NAMES = ships.types || {}; SOURCES = sources.sources || {};
  // The roster carries a few names with HTML entities from the NVR ('USS O&apos;kane'): decode them for display.
  const unent = s => (s && s.includes('&') ? s.replace(/&apos;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\b([OD])'([a-z])/g, (m, a, b) => `${a}'${b.toUpperCase()}`) : s);
  for (const r of Object.values(ROSTER)) { r.name = unent(r.name); r.nvrName = unent(r.nvrName); }
  RECS = LOG.recordings();
  // The timeline runs from the earliest fix to today; it opens on the day of the latest recording.
  const fixDays = events.filter(e => e.type === 'fix' && e.basis !== 'forecast').map(e => LOG.lo(e.at));
  DMAX = todayISO();
  DMIN = fixDays.length ? LOG.isoOf(Math.min(...fixDays)) : DMAX;
  if (DMIN > DMAX) DMAX = DMIN;
  DDEF = clampDate(RECS.length ? RECS[RECS.length - 1].slice(0, 10) : DMAX);
}

// Our own index of the events believed as of state.asOf, for tracks, notes and sources. Positions come from stateAt.
const belCache = new Map();
function believed() {
  const key = state.asOf || '';
  if (!belCache.has(key)) {
    const b = { group: {}, ship: {}, forecasts: [] };
    for (const e of LOG.beliefs(state.asOf || undefined)) {
      if (e.basis === 'forecast') { b.forecasts.push(e); continue; }
      const m = e.ship ? b.ship : e.group ? b.group : null, s = e.ship || e.group;
      if (m) (m[s] = m[s] || []).push(e);
    }
    for (const m of [b.group, b.ship]) for (const l of Object.values(m)) l.sort((x, y) => LOG.mid(x.at) - LOG.mid(y.at));
    belCache.set(key, b);
  }
  return belCache.get(key);
}

/* ---------------- names ---------------- */
const TYPE_ORDER = ['CVN', 'LHA', 'LHD', 'LPD', 'LSD', 'LCC', 'CG', 'DDG', 'LCS', 'SSBN', 'SSGN', 'SSN', 'MCM', 'ESB', 'ESD', 'EPF', 'AOE', 'AO', 'AKE', 'AS', 'ARS', 'ATF', 'AGOS', 'HST'];
const typeRank = t => { const i = TYPE_ORDER.indexOf(t); return i < 0 ? 99 : i; };
const hullNum = h => +(h.match(/(\d+)$/) || [0, 0])[1];
const RANK = {}; // type, then hull number; computed once per hull, since lists are sorted on every slider step
const byType = (a, b) => (RANK[a] ??= typeRank(shipType(a)) * 1e5 + hullNum(a)) - (RANK[b] ??= typeRank(shipType(b)) * 1e5 + hullNum(b));
const shipName = h => ROSTER[h]?.name || SHIPS[h]?.name || h;
const shortName = h => shipName(h).replace(/^(USS|USNS) /, '');
const shipType = h => ROSTER[h]?.type || SHIPS[h]?.type || '';
const typeLabel = t => TYPES[t]?.label || TYPE_NAMES[t] || t;
const famOf = t => (t === 'CVN' ? 'CVN' : /^(LHA|LHD|LPD|LSD)$/.test(t) ? 'ARG' : 'SHIP');
const pname = id => (id && PLACES[id] ? PLACES[id].name : id || '—');
// 'NORFOLK, VA' -> 'Norfolk, VA', 'U.S. PACIFIC FLEET' -> 'U.S. Pacific Fleet'
const titleCase = s => (s ? s.toLowerCase().replace(/(^|[\s(.,/-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/, ([A-Z][a-z])\b/g, (m, x) => ', ' + x.toUpperCase()) : '');

/* ---------------- positions ---------------- */
// The event behind a position: the latest one at its place.
const posEv = pos => { const l = pos.ev || []; for (let i = l.length - 1; i >= 0; i--) if (l[i].place === pos.place) return l[i]; return l[l.length - 1] || null; };
function whereOf(pos, detail) {
  if (pos.kind === 'transit') return `${pname(pos.from)} → ${pname(pos.to)}`;
  if (!pos.place) return 'No known position';
  const e = detail && pos.kind !== 'assumed' ? posEv(pos) : null;
  return pname(pos.place) + (e && e.detail ? ` · ${e.detail}` : '');
}
// How sure the position is, for tooltips and the inspector (ages count back from the map's date).
function howOf(pos) {
  switch (pos.kind) {
    case 'at': return pos.inferred ? 'between two sightings there' : 'reported';
    case 'transit': return 'in transit between sightings';
    case 'stale': return `${pos.departed ? 'left' : 'last seen'} ${ago(pos.age)}`;
    case 'assumed': return 'assumed: home port, no reports';
    default: return 'no home port in the NVR and no reports';
  }
}
const ageShort = pos => (pos.kind === 'stale' ? `${pos.age}d old` : pos.kind === 'transit' ? 'in transit' : pos.kind === 'assumed' ? 'assumed' : 'current');
// Ships not seen for a while fade: full strength for 3 days, down to 0.4 after about ten weeks.
const fadeOf = pos => (pos.kind === 'stale' ? Math.max(0.4, Math.min(1, 1 - (pos.age - 3) / 70)) : 1);
const atSeaPlace = pos => pos.kind === 'transit' || pos.departed || (!!pos.place && PLACES[pos.place]?.kind !== 'port');
// deployed / underway / in port, for the list sections, the stats and the fleet-area bars
function phaseOf(status, pos) {
  if (status === 'deployed') return 'dep';
  if (status === 'underway') return 'uw';
  if (status === 'inport' || status === 'maint' || status === 'inactive') return 'port';
  return atSeaPlace(pos) ? 'uw' : 'port';
}
// Rough numbered-fleet areas, used when the event itself doesn't name the fleet.
function fleetArea([x, y]) {
  if (x >= 68) return '7th Fleet';
  if (x >= 32 && y < 30.5) return '5th Fleet';
  if (x >= -30) return '6th Fleet';
  if (x >= -100) return y < 20 ? '4th Fleet' : '2nd Fleet';
  return '3rd Fleet';
}
function fleetOf(pos) {
  if (!pos || !pos.ll) return null;
  for (let i = (pos.ev || []).length - 1; i >= 0; i--) if (pos.ev[i].fleet && pos.ev[i].place === pos.place) return pos.ev[i].fleet;
  return fleetArea(pos.ll);
}

/* ---------------- routes ---------------- */
// Ships in transit come with their leg by sea (pos.route) and how far along it they are (pos.progress: the share of
// the leg's great-circle length behind them), from js/fleetlog.js. A group's earlier legs are routed the same way:
// log.routeBetween between two places, and for a leg through via points, the route the resolver gave that leg while
// the group was on it, so a leg looks the same before and after the group finishes it. d3 draws great-circle arcs
// between the points, the curves the resolver moves ships along. Route arrays are shared and frozen: they are never
// changed here, and the same array means the same line, so a track that didn't change isn't re-projected.
const routeCache = new Map();
function routeOf(a, b, type) {
  const k = a + '>' + b + '>' + (type || '');
  if (!routeCache.has(k)) {
    let r = null;
    if (typeof LOG.routeBetween === 'function') { try { r = LOG.routeBetween(a, b, type ? { type } : undefined); } catch (e) { r = null; } }
    routeCache.set(k, r && r.length > 1 ? r : [PLACES[a].ll, PLACES[b].ll]);
  }
  return routeCache.get(k);
}
// The whole leg a ship in transit is on: pos.route, or (from an older resolver) through the log's via points.
function legOf(pos) {
  if (pos.route && pos.route.length > 1) return pos.route;
  const [a, b] = pos.ev, t1 = tEnd(a), t0 = LOG.mid(b.at);
  const evs = (a.group ? believed().group[a.group] : believed().ship[a.ship]) || [];
  const vias = evs.filter(e => e.type === 'via' && LOG.mid(e.at) > t1 && LOG.mid(e.at) < t0).map(e => e.ll);
  return vias.length ? [PLACES[a.place].ll, ...vias, PLACES[b.place].ll] : routeOf(a.place, b.place);
}
// A finished leg from fix a to fix b through via points: the route the resolver gives the ship on a day between them.
const viaLegCache = new Map();
function viaLeg(hull, a, b, vias) {
  const k = (state.asOf || '') + '|' + hull + '|' + a.id + '|' + b.id;
  if (!viaLegCache.has(k)) {
    const t1 = tEnd(a), t0 = LOG.mid(b.at), d = Math.floor((t1 + t0) / 2);
    let r = null;
    if (d > t1 && d < t0) {
      const p = LOG.stateAt(LOG.isoOf(d), state.asOf ? { asOf: state.asOf } : {}).ships[hull]?.pos;
      if (p && p.kind === 'transit' && p.route && p.from === a.place && p.to === b.place) r = p.route;
    }
    viaLegCache.set(k, r || [PLACES[a.place].ll, ...vias, PLACES[b.place].ll]);
  }
  return viaLegCache.get(k);
}
const unwrap = (x, ref) => (x - ref > 180 ? x - 360 : ref - x > 180 ? x + 360 : x);
// Split a leg where the ship is: [behind, ahead]. With pos.progress, exactly, by great-circle length; otherwise at
// the segment nearest the point.
const cumCache = new WeakMap();
function splitLeg(pos) {
  const line = legOf(pos), ll = pos.ll;
  let best = 0;
  if (pos.route && typeof pos.progress === 'number') {
    let cum = cumCache.get(line);
    if (!cum) { cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + d3.geoDistance(line[i - 1], line[i])); cumCache.set(line, cum); }
    const s = pos.progress * cum[cum.length - 1];
    while (best < cum.length - 2 && cum[best + 1] < s) best++;
  } else {
    let bd = Infinity;
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, y0] = line[i], x1 = unwrap(line[i + 1][0], x0), y1 = line[i + 1][1], px = unwrap(ll[0], x0), py = ll[1];
      const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L)) : 0;
      const d = (x0 + t * dx - px) ** 2 + (y0 + t * dy - py) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  return [line.slice(0, best + 1).concat([ll]), [ll].concat(line.slice(best + 1))];
}
// The line through a group's track points, kept per sequence of points so it stays the same array from day to day.
const lineCache = new Map();
function lineThrough(pts, hull) {
  const key = (state.asOf || '') + '|' + hull + '|' + pts.map(p => (p.via ? '@' + p.evs[0].id : p.evs[0].id + ':' + p.evs[p.evs.length - 1].id)).join('>');
  if (lineCache.has(key)) return lineCache.get(key);
  const out = [], type = shipType(hull);
  let lastFix = -1;
  pts.forEach((p, i) => {
    if (p.via) return;
    if (lastFix < 0) { for (const v of pts.slice(0, i)) out.push(v.ll); out.push(p.ll); }
    else {
      const A = pts[lastFix], vias = pts.slice(lastFix + 1, i).map(v => v.ll);
      out.push(...(vias.length ? viaLeg(hull, A.evs[A.evs.length - 1], p.evs[0], vias) : routeOf(A.place, p.place, type)).slice(1));
    }
    lastFix = i;
  });
  for (const v of pts.slice(lastFix + 1)) out.push(v.ll);
  lineCache.set(key, out);
  return out;
}
// A group's fixes and via points since its current deployment began, up to day D, oldest first. Repeated sightings
// at one place merge into one point. `past` is the line drawn up to the group; `ahead` the rest of a leg in progress.
function groupTrack(g, D) {
  const evs = believed().group[g.id] || [], pos = g.pos;
  const dep = evs.filter(e => e.type === 'status' && e.status === 'deployed' && LOG.mid(e.at) <= D).pop();
  const from = dep ? LOG.lo(dep.at) : -Infinity;
  const cut = pos.kind === 'transit' ? tEnd(pos.ev[0]) : Infinity; // via points after the last fix belong to the current leg
  const pts = [];
  for (const e of evs) {
    if (e.type !== 'fix' && e.type !== 'via') continue;
    const t = LOG.mid(e.at);
    if (t > D || t < from || (e.type === 'via' && t > cut)) continue;
    const prev = pts[pts.length - 1];
    if (e.type === 'fix' && prev && prev.place === e.place) { prev.evs.push(e); continue; }
    pts.push(e.type === 'via' ? { via: true, ll: e.ll, evs: [e] } : { place: e.place, ll: PLACES[e.place].ll, evs: [e] });
  }
  let past = lineThrough(pts, g.flag), ahead = null;
  if (pos.kind === 'transit') { const [a, b] = splitLeg(pos); past = past.length ? past.concat(a.slice(1)) : a; ahead = b; }
  return { key: g.key, kind: g.kind, pts, past, ahead };
}
// The days a merged track point covers, e.g. '16–19 Oct'
const ptWhen = p => { const a = p.evs[0], b = p.evs[p.evs.length - 1]; return spanLabel(first(a.at), b.until ? last(b.until) : last(b.at)); };

/* ---------------- the view for a date ---------------- */
// Groups get one marker each. A ship outside any group goes into its port's count when it sits at a port, gets a
// small marker of its own at sea or in transit, and is only counted when it has no known position.
function buildView() {
  const D = LOG.dayOf(state.date);
  const st = LOG.stateAt(state.date, state.asOf ? { asOf: state.asOf } : {});
  const v = { D, st, groups: {}, singles: [], ports: {}, unknown: [], where: {}, units: {}, tracks: {} };
  for (const [gid, g] of Object.entries(st.groups)) {
    const meta = LGROUPS[gid] || {}, fs = st.ships[g.flag];
    const u = v.groups[gid] = { key: 'g:' + gid, t: 'group', id: gid, meta, name: meta.name || gid, short: meta.short || meta.name || gid,
      kind: meta.kind || 'CSG', members: g.members.slice().sort((a, b) => (b === g.flag) - (a === g.flag) || byType(a, b)), flag: g.flag,
      pos: g.pos, ll: g.pos.ll || null, status: fs.status, statusDetail: fs.statusDetail, fleet: fleetOf(g.pos) };
    v.units[u.key] = u;
    for (const h of g.members) v.where[h] = u.key;
  }
  for (const [h, s] of Object.entries(st.ships)) {
    if (v.where[h]) continue;
    const pos = s.pos, pl = pos.place && PLACES[pos.place];
    if (!pos.ll) { v.unknown.push(h); v.where[h] = 'u'; continue; }
    if (pl && pl.kind === 'port' && pos.kind !== 'transit' && !pos.departed) {
      const p = v.ports[pos.place] || (v.units['p:' + pos.place] = v.ports[pos.place] = { key: 'p:' + pos.place, t: 'port', id: pos.place, name: pl.name, ll: pl.ll, ships: [], assumed: 0, cvn: 0 });
      p.ships.push(h);
      if (pos.kind === 'assumed') p.assumed++;
      if (shipType(h) === 'CVN') p.cvn++;
      v.where[h] = p.key;
    } else {
      const t = shipType(h), u = { key: 's:' + h, t: 'ship', id: h, type: t, kind: famOf(t), pos, ll: pos.ll, status: s.status, statusDetail: s.statusDetail, fleet: fleetOf(pos) };
      v.singles.push(u); v.units[u.key] = u; v.where[h] = u.key;
    }
  }
  for (const p of Object.values(v.ports)) p.ships.sort(byType);
  v.unknown.sort(byType);
  for (const g of Object.values(v.groups)) if (g.ll) v.tracks[g.key] = groupTrack(g, D);
  for (const u of v.singles) if (u.pos.kind === 'transit') { const [past, ahead] = splitLeg(u.pos); v.tracks[u.key] = { key: u.key, kind: u.kind, pts: [], past, ahead }; }
  return v;
}
const unitOf = key => (key && V ? V.units[key] || null : null);
// Notes and sources for a group (its own events and its members' membership events) or a ship, up to day D.
function eventsFor(subject, D) {
  const b = believed();
  const evs = subject.t === 'group' ? (b.group[subject.id] || []).concat(...subject.members.map(h => (b.ship[h] || []).filter(e => e.type === 'member' && e.in === subject.id)))
    : b.ship[subject.id] || [];
  return evs.filter(e => LOG.mid(e.at) <= D).sort((x, y) => LOG.mid(x.at) - LOG.mid(y.at));
}
const noteOf = (evs, pos) => { const e = pos && posEv(pos); if (e && e.note) return e.note; for (let i = evs.length - 1; i >= 0; i--) if (evs[i].note && evs[i].type !== 'member') return evs[i].note; return null; };
function sourcesOf(evs) {
  const seen = new Set(), out = [];
  for (let i = evs.length - 1; i >= 0; i--) for (const id of evs[i].src || []) if (!seen.has(id) && SOURCES[id]) { seen.add(id); out.push(SOURCES[id]); }
  return out;
}
/* ---------------- ship silhouettes ---------------- */
function silhouette(type, hull, opts = {}) {
  const num = (hull.split('-')[1] || '');
  const id = 'g' + Math.random().toString(36).slice(2, 8);
  const sky = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a3c"/><stop offset=".62" stop-color="#2b3f55"/><stop offset=".62" stop-color="#0f1e2c"/><stop offset="1" stop-color="#08121b"/></linearGradient>
  <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6b7a"/><stop offset="1" stop-color="#3a4552"/></linearGradient></defs>
  <rect width="400" height="200" fill="url(#${id}s)"/>
  <g opacity=".25" stroke="#4b6680" stroke-width="1">${[132,142,154,168,184].map((y,i)=>`<path d="M0 ${y} Q100 ${y-2} 200 ${y} T400 ${y}" fill="none" stroke-dasharray="${8+i*4} ${10+i*6}"/>`).join('')}</g>`;
  const H = `fill="url(#${id}h)"`, S = 'fill="#4a5664"', D = 'fill="#2c3540"', M = 'stroke="#6b7a8a" stroke-width="2" fill="none"';
  let ship = '', bowX = 340, wl = 124, nY = 116;
  switch (type) {
    case 'CVN':
      ship = `<path d="M18 98 L372 98 L388 92 L366 122 L40 124 L26 112 Z" ${H}/>
      <path d="M10 92 L390 92 L390 99 L10 99 Z" ${D}/>
      <rect x="236" y="58" width="34" height="34" ${S}/><rect x="244" y="44" width="18" height="15" ${S}/>
      <path d="M253 44 V24 M246 30 H260 M248 36 H258" ${M}/>
      ${[40,80,120,170,300,340].map(x=>`<path d="M${x} 90 l10 -4 l12 0 l-4 4 z" fill="#3c4855"/>`).join('')}`;
      bowX = 350; nY = 114; break;
    case 'LHD':
      ship = `<path d="M30 96 L358 96 L380 90 L356 124 L46 124 L34 112 Z" ${H}/>
      <path d="M22 90 L382 90 L382 97 L22 97 Z" ${D}/>
      <rect x="190" y="48" width="58" height="42" ${S}/><rect x="204" y="34" width="30" height="15" ${S}/>
      <path d="M219 34 V16 M211 22 H227" ${M}/><rect x="252" y="64" width="16" height="26" ${S}/>
      <path d="M70 88 l14 -5 l14 0 l-5 5z M120 88 l14 -5 l14 0 l-5 5z" fill="#3c4855"/>`;
      bowX = 336; nY = 112; break;
    case 'LPD':
      ship = `<path d="M24 104 L352 104 L384 92 L360 126 L40 126 L28 116 Z" ${H}/>
      <rect x="24" y="98" width="110" height="7" ${D}/>
      <path d="M134 104 L134 70 L300 70 L320 104 Z" ${S}/>
      <path d="M150 70 L162 22 L176 22 L184 70 Z" fill="#56636f"/><path d="M262 70 L272 30 L284 30 L292 70 Z" fill="#56636f"/>
      <rect x="196" y="56" width="40" height="14" ${S}/>`;
      bowX = 330; nY = 118; break;
    case 'LSD':
      ship = `<path d="M22 104 L350 104 L382 92 L358 126 L38 126 L26 116 Z" ${H}/>
      <rect x="22" y="96" width="170" height="8" ${D}/>
      <path d="M190 104 L190 66 L300 66 L318 104 Z" ${S}/><rect x="214" y="50" width="54" height="16" ${S}/>
      <path d="M240 50 V22 M230 30 H250" ${M}/><path d="M90 96 L120 54 M120 54 L126 60" stroke="#6b7a8a" stroke-width="3" fill="none"/>`;
      bowX = 330; nY = 118; break;
    case 'CG':
      ship = `<path d="M30 106 L346 106 L382 94 L356 126 L46 126 L34 116 Z" ${H}/>
      <path d="M150 106 L150 72 L210 72 L216 106 Z" ${S}/><path d="M232 106 L232 66 L296 66 L304 106 Z" ${S}/>
      <rect x="240" y="52" width="34" height="14" ${S}/><path d="M256 52 V20 M246 28 H266 M249 36 H263" ${M}/>
      <path d="M176 72 V44 M168 50 H184" ${M}/><rect x="190" y="60" width="12" height="12" fill="#3c4855"/>
      <rect x="318" y="98" width="16" height="8" fill="#56636f"/><rect x="66" y="98" width="16" height="8" fill="#56636f"/>`;
      bowX = 330; nY = 118; break;
    default: // DDG
      ship = `<path d="M34 106 L346 106 L384 94 L358 126 L50 126 L38 116 Z" ${H}/>
      <path d="M196 106 L196 68 L286 68 L298 106 Z" ${S}/><rect x="226" y="52" width="40" height="16" ${S}/>
      <path d="M246 52 L242 20 M236 28 H256 M238 36 H254" ${M}/><rect x="170" y="78" width="18" height="28" fill="#3c4855"/>
      <rect x="318" y="98" width="16" height="8" fill="#56636f"/><path d="M100 104 h40 v-6 h-40z" fill="#3c4855"/>`;
      bowX = 330; nY = 118;
  }
  const label = opts.label === false ? '' : `<text x="${bowX}" y="${nY}" font-family="IBM Plex Mono,monospace" font-weight="600" font-size="15" fill="#dfe7ef" text-anchor="middle">${num}</text>`;
  return `<svg viewBox="${opts.thumb ? '30 40 340 150' : '0 0 400 200'}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${sky}<g transform="translate(0,22)">${ship}${label}<path d="M0 126 H400" stroke="#26394d" stroke-width="1"/></g></svg>`;
}
const userPhoto = hull => { try { return localStorage.getItem('fw-photo-' + hull); } catch (e) { return null; } };
const shipPhoto = h => { const p = SHIP_PHOTOS[h]; return p && PHOTO_SRC['ships/' + p.file] ? p : null; };
const photoHTML = (h, opts) => {
  const u = userPhoto(h); if (u) return `<img src="${u}" alt="">`;
  const p = shipPhoto(h); if (p) return `<img src="${PHOTO_SRC['ships/' + p.file]}" alt="${esc(SHIPS[h].name)}">`;
  return silhouette(SHIPS[h].type, h, opts);
};

/* ---------------- people & air wings ---------------- */
// Leadership is hidden for now (see CLAUDE.md): index.html doesn't load data/leaders_*.js, so these are empty and
// the leadership sections, commanding officers, person pages and people search don't appear.
const FLAG_PEOPLE = typeof LEADERS_FLAG === 'undefined' ? {} : LEADERS_FLAG;
const CO_PEOPLE = typeof LEADERS_CO === 'undefined' ? {} : LEADERS_CO;
const PEOPLE = Object.assign({}, FLAG_PEOPLE, CO_PEOPLE);
const ROLE_ORDER = { csg: 0, esg: 1, desron: 2, cvw: 3, phibron: 4, meu: 5, co: 6 };
const byRole = (a, b) => (ROLE_ORDER[a[1].role] ?? 9) - (ROLE_ORDER[b[1].role] ?? 9);
const initials = n => { const w = n.split(/\s+/).filter(x => /^[A-Z]/.test(x)); return (w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : ''); };
const avatar = p => { const src = p.photo && PHOTO_SRC[p.photo]; return `<span class="av">${src ? `<img src="${src}" alt="">` : esc(initials(p.name))}</span>`; };
const personCard = (id, p) => `<button class="pcard" data-p="${id}">${avatar(p)}<span style="min-width:0"><span class="pn">${esc(p.rank)} ${esc(p.name)}</span><span class="pb">${esc(p.billet)}</span></span><span class="conf ${esc(p.conf)}">${esc(p.conf)}</span></button>`;
const srcLinks = list => (list || []).map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)} ↗</a>`).join('');
const wingsFor = (key, val) => Object.entries(AIR_WINGS).filter(([, w]) => w[key] === val);
function wingHTML(wid, w) {
  const cag = Object.entries(FLAG_PEOPLE).find(([, p]) => p.wing === wid);
  return `<div class="wing">
    <div class="wt"><span class="wn">${esc(w.name)}</span><span class="wm">${w.tail ? esc(w.tail) + ' · ' : ''}${w.status === 'embarked' ? 'embarked' : 'ashore'}</span></div>
    ${w.home ? `<div class="ws">${esc(w.home)}</div>` : ''}
    ${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}
    <div class="sqs">${(w.squadrons || []).map(s => `<div class="sq"><span class="id">${esc(s.id)}</span><span><span class="ac">${esc(s.aircraft)}</span>${s.nick ? ` <span class="nk">· ${esc(s.nick)}</span>` : ''}${s.conf === 'reported' ? ' <span class="conf reported">reported</span>' : ''}</span>${s.role ? `<span class="rl">${esc(s.role)}</span>` : ''}</div>`).join('')}</div>
    ${cag ? `<div style="margin-top:8px">${personCard(cag[0], cag[1])}</div>` : ''}
    ${w.src && w.src.length ? `<div class="srcs">${srcLinks(w.src)}</div>` : ''}
  </div>`;
}

/* ---------------- ribbons ---------------- */
function ribbonBg(code) {
  const a = AWARD_TYPES[code]; if (!a || a.trophy) return '';
  const n = a.stripes.length, step = 100 / n;
  return 'linear-gradient(' + (a.horizontal ? '180deg' : '90deg') + ',' + a.stripes.map((c, i) => `${c} ${(i * step).toFixed(2)}% ${((i + 1) * step).toFixed(2)}%`).join(',') + ')';
}
const CUP_SVG = `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2h8v3a4 4 0 0 1-8 0zM4 3H2v1.5a2.5 2.5 0 0 0 2.3 2.5M12 3h2v1.5A2.5 2.5 0 0 1 11.7 7M8 9v3M5 14h6" stroke="#3b2a05" stroke-width="1.4" fill="none"/></svg>`;
function ribbonEl(h, i, aw) {
  const a = AWARD_TYPES[aw.code];
  if (a.trophy) return `<button class="rib cup" data-h="${h}" data-i="${i}" aria-label="${esc(aw.title)}">${CUP_SVG}${aw.conf === 'reported' ? '<span class="rp"></span>' : ''}</button>`;
  return `<button class="rib" style="background:${ribbonBg(aw.code)}" data-h="${h}" data-i="${i}" aria-label="${esc(aw.title)}">${a.mark ? `<span class="mk2">${a.mark}</span>` : ''}${aw.conf === 'reported' ? '<span class="rp"></span>' : ''}</button>`;
}
function miniRack(h) {
  const aw = SHIPS[h].honors.filter(x => x.kind === 'award');
  return aw.slice(0, 5).map(x => AWARD_TYPES[x.code].trophy ? `<i style="background:linear-gradient(90deg,#b88a2b,#f1d27a)"></i>` : `<i style="background:${ribbonBg(x.code)}"></i>`).join('');
}

/* ---------------- header stats ---------------- */
function renderStats() {
  const gs = Object.values(V.groups), dep = gs.filter(g => g.status === 'deployed');
  const csg = dep.filter(g => g.kind === 'CSG').length, arg = dep.filter(g => g.kind === 'ARG').length;
  const ships = dep.reduce((s, g) => s + g.members.length, 0);
  const cvn = Object.keys(ROSTER).filter(h => shipType(h) === 'CVN');
  const cvAtSea = cvn.filter(h => { const s = V.st.ships[h]; return phaseOf(s.status, s.pos) !== 'port'; }).length;
  const html = `
    <div class="stat csg"><div class="v">${csg}</div><div class="k">CSGs deployed</div></div>
    <div class="stat arg"><div class="v">${arg}</div><div class="k">ARGs deployed</div></div>
    <div class="stat"><div class="v">${ships}</div><div class="k">Ships in groups</div></div>
    <div class="stat"><div class="v">${cvAtSea}<span style="color:var(--dim);font-size:13px">/${cvn.length}</span></div><div class="k">Carriers at sea</div></div>`;
  const el = $('#stats'); if (el.__html !== html) { el.__html = html; el.innerHTML = html; }
  const r = state.asOf, d = dmy(state.date), n = V.unknown.length;
  const as = r ? ` · as believed ${dm(r.slice(0, 10))}${r.length > 10 ? ' ' + r.slice(11, 16) : ''}` : '';
  const sd = $('#snapdate'), sh = esc(d) + (as ? `<span class="lng">${esc(as)}</span>` : ''); // the header hides the as-of part when narrow
  if (sd.__html !== sh) { sd.__html = sh; sd.innerHTML = sh; }
  setText($('#mapasof'), `Map date ${d}${as} · `);
  setText($('#unk'), `${n} ship${n === 1 ? '' : 's'} without a known position`);
  if ($('#unk').hidden !== !n) $('#unk').hidden = !n;
}
const setText = (el, s) => { if (el.textContent !== s) el.textContent = s; };

/* ---------------- rail ---------------- */
// The chip filter, for a map unit (group, ship on its own, port) or a hull.
function matches(u) {
  const f = state.filter;
  if (f === 'all') return true;
  if (u.t === 'group') return f === 'CVN' ? u.members.some(h => shipType(h) === 'CVN') : u.kind === f;
  if (u.t === 'ship') return f === 'CVN' && u.type === 'CVN';
  if (u.t === 'port') return f === 'CVN' && u.cvn > 0;
  return false;
}
function shipOK(h) {
  const f = state.filter, w = V.where[h] || '';
  if (f === 'all') return true;
  if (f === 'CVN') return shipType(h) === 'CVN';
  return w.startsWith('g:') && V.groups[w.slice(2)].kind === f;
}
const FILTER_LBL = { CSG: 'Strike groups', ARG: 'Amphibious', CVN: 'Carriers' };
// Match words in order, ignoring punctuation and spacing ("ddg 120", "ddg-120", "ddg120", "h.w. bush" all hit).
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const SHIP_HITS_MAX = 40;
function search() {
  const nq = norm(state.q.trim()); if (!nq) return null;
  const hit = s => norm(s).includes(nq);
  const all = {
    gs: Object.values(V.groups).filter(g => hit([g.name, g.short, g.meta.desig || '', whereOf(g.pos, true), g.meta.embarked || ''].join(' '))),
    ss: Object.keys(ROSTER).filter(h => [h, shipName(h), ROSTER[h].cls || '', SHIPS[h]?.nick || ''].some(hit)).sort(byType),
    pts: Object.values(V.ports).filter(p => hit(p.name)),
    ps: Object.entries(PEOPLE).filter(([, p]) => hit(p.name + ' ' + p.billet)),
  };
  const r = { gs: all.gs.filter(matches), ss: all.ss.filter(shipOK), pts: all.pts.filter(matches), ps: state.filter === 'all' ? all.ps : [] };
  r.hidden = all.gs.length + all.ss.length + all.pts.length + all.ps.length - (r.gs.length + r.ss.length + r.pts.length + r.ps.length);
  // what the map keeps lit: matched groups and ports, and wherever the matched ships are
  r.units = new Set([...r.gs.map(g => g.key), ...r.pts.map(p => p.key), ...r.ss.map(h => V.where[h])]);
  return r;
}
// What the map shows at full strength: units passing the chip filter and, while searching, the search.
let searchHits = null;
function visibleOnMap(d) { // d: a marker (cluster, port marker, or one unit) or a unit
  if (d.t === 'cluster') return d.members.some(visibleOnMap);
  if (d.ports) return d.ports.some(visibleOnMap);
  if (d.u) return visibleOnMap(d.u);
  return matches(d) && (!searchHits || searchHits.units.has(d.key));
}
const badgeFor = h => { const t = shipType(h), f = famOf(t); return `<span class="badge b-${f === 'SHIP' ? 'SHIP' : f}">${esc(t)}</span>`; };
function groupItem(g) {
  return `<div class="item ${state.sel === g.key ? 'sel' : ''} ${phaseOf(g.status, g.pos) === 'port' ? 'dim' : ''}" data-g="${g.id}">
    <span class="badge b-${g.kind}">${esc(g.kind)}</span>
    <div style="min-width:0"><div class="nm">${esc(g.name)}</div><div class="sub">${esc(whereOf(g.pos, true))}</div></div>
    <div class="meta">${g.members.length} ship${g.members.length > 1 ? 's' : ''}<br>${ageShort(g.pos)}</div></div>`;
}
function shipItem(h) {
  const s = V.st.ships[h];
  return `<div class="item ${state.ship === h ? 'sel' : ''} ${phaseOf(s.status, s.pos) === 'port' ? 'dim' : ''}" data-s="${h}">
    ${badgeFor(h)}
    <div style="min-width:0"><div class="nm">${esc(shortName(h))}</div><div class="sub">${esc(whereOf(s.pos, true))}</div></div>
    <div class="meta">${h}<br>${ageShort(s.pos)}</div></div>`;
}
function portItem(p) {
  const n = p.ships.length, rep = n - p.assumed;
  return `<div class="item dim ${state.sel === p.key ? 'sel' : ''}" data-port="${p.id}">
    <span class="badge b-PORT">${n}</span>
    <div style="min-width:0"><div class="nm">${esc(p.name)}</div><div class="sub">${p.cvn ? `${p.cvn} carrier${p.cvn > 1 ? 's' : ''} · ` : ''}${rep ? `${rep} reported, ${p.assumed} assumed` : 'all assumed at home port'}</div></div>
    <div class="meta">port</div></div>`;
}
function renderList() {
  searchHits = search();
  const r = searchHits, fl = FILTER_LBL[state.filter];
  let html = '';
  if (r) {
    const { gs, ss, pts, ps } = r;
    if (gs.length) html += `<div class="sec"><span>Groups</span><span>${gs.length}</span></div>` + gs.map(groupItem).join('');
    if (ss.length) html += `<div class="sec"><span>Ships</span><span>${ss.length}</span></div>` + ss.slice(0, SHIP_HITS_MAX).map(h => {
      const w = V.where[h] || 'u', g = w.startsWith('g:') && V.groups[w.slice(2)];
      return `<div class="ship-hit" data-s="${h}"><span class="badge b-${g ? g.kind : famOf(shipType(h))}" style="min-width:40px;text-align:center">${esc(shipType(h))}</span><div style="min-width:0"><div style="font-weight:600;font-size:13px">${esc(shipName(h))}</div><div class="h" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h} · ${esc(g ? g.short : whereOf(V.st.ships[h].pos))}</div></div></div>`; }).join('')
      + (ss.length > SHIP_HITS_MAX ? `<div class="fnote">${ss.length - SHIP_HITS_MAX} more: type more of the name or hull.</div>` : '');
    if (pts.length) html += `<div class="sec"><span>Ports</span><span>${pts.length}</span></div>` + pts.map(portItem).join('');
    if (ps.length) html += `<div class="sec"><span>People</span><span>${ps.length}</span></div>` + ps.sort(byRole).map(([id, p]) =>
      `<div class="ship-hit" data-p="${id}">${avatar(p)}<div style="min-width:0"><div style="font-weight:600;font-size:13px">${esc(p.rank)} ${esc(p.name)}</div><div class="h" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.billet)}</div></div></div>`).join('');
    const more = r.hidden ? `<button class="linkbtn" data-act="allf">Show ${r.hidden} more in All</button>` : '';
    if (!html) html = `<div class="empty" style="margin:12px 6px">No ${fl ? esc(fl.toLowerCase()) + ' match' : 'group, ship or port matches'} “${esc(state.q)}”.${more ? '<br>' + more : ''}</div>`;
    else if (more) html += `<div class="fnote">${r.hidden} match${r.hidden > 1 ? 'es' : ''} hidden by the ${esc(fl)} filter · ${more}</div>`;
  } else {
    // Groups, then ships the log has reports on, by phase; then ports with the ships assumed at home.
    const gs = Object.values(V.groups).filter(matches);
    const tracked = V.singles.map(u => u.id).concat(...Object.values(V.ports).map(p => p.ships.filter(h => V.st.ships[h].pos.kind !== 'assumed'))).filter(shipOK);
    const secs = [['Deployed', 'dep'], ['Underway', 'uw'], ['In port & maintenance', 'port']];
    secs.forEach(([t, ph]) => {
      const g = gs.filter(x => phaseOf(x.status, x.pos) === ph), s = tracked.filter(h => phaseOf(V.st.ships[h].status, V.st.ships[h].pos) === ph).sort(byType);
      if (g.length + s.length) html += `<div class="sec"><span>${t}</span><span>${g.length + s.length}</span></div>` + g.map(groupItem).join('') + s.map(shipItem).join('');
    });
    const ports = Object.values(V.ports).filter(matches).sort((a, b) => b.ships.length - a.ships.length);
    if (ports.length) html += `<div class="sec"><span>Ships at home ports</span><span>${ports.reduce((s, p) => s + p.ships.length, 0)}</span></div>` + ports.map(portItem).join('');
    if (state.filter === 'all' && V.unknown.length) html += `<div class="sec"><span>No known position</span><span>${V.unknown.length}</span></div>
      <div class="item dim ${state.sel === 'u' ? 'sel' : ''}" data-unk="1"><span class="badge b-PORT">?</span><div style="min-width:0"><div class="nm">${V.unknown.length} ships</div><div class="sub">No home port in the NVR, no reports</div></div><div class="meta">list</div></div>`;
    if (!html) html = `<div class="empty" style="margin:12px 6px">No ${esc((fl || 'groups').toLowerCase())} on ${dmy(state.date)}.</div>`;
  }
  const el = $('#list'); if (el.__html !== html) { el.__html = html; el.innerHTML = html; }
}
function renderTheater() {
  const units = Object.values(V.groups).concat(V.singles).filter(u => u.fleet && phaseOf(u.status, u.pos) !== 'port');
  const by = {}; units.forEach(u => (by[u.fleet] = by[u.fleet] || []).push(u));
  const max = Math.max(...Object.values(by).map(a => a.length), 1);
  $('#theater').innerHTML = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([f, us]) =>
    `<div class="trow"><span>${esc(f)}</span><div class="bar">${us.map(u => `<span title="${esc(u.t === 'group' ? u.name : shipName(u.id))}" style="width:${100 / max}%;background:${KHEX[u.kind] || KHEX.SHIP};border-right:2px solid var(--panel)"></span>`).join('')}</div><span class="n">${us.length}</span></div>`).join('')
    || `<div class="empty">Nothing at sea on ${dmy(state.date)}, as far as the log knows.</div>`;
}

/* ---------------- map ---------------- */
const svg = d3.select('#map');
const world = svg.append('g');
const overlay = svg.append('g');
// Coastline: at world view, the simple 110m outline, merged from the country shapes already loaded. Zoomed in past
// LAND_DETAIL_K, the detailed 50m one. Its file (data/geo/land-50m.js, 545 KB) loads the first time it's needed, and
// the swap happens when a zoom or pan ends, never mid-gesture. The 50m outline costs about twice the GPU time per frame.
const LAND_DETAIL_K = 1.6;
const land110 = topojson.merge(TOPO_COUNTRIES, TOPO_COUNTRIES.objects.countries.geometries);
let land50 = null, land50Loading = false;
const borders = topojson.mesh(TOPO_COUNTRIES, TOPO_COUNTRIES.objects.countries, (a, b) => a !== b);
const grat = d3.geoGraticule10();
let projection, path, W = 0, H = 0, transform = d3.zoomIdentity;
// Sizes read by the label placement and flyTo. Reading them inside the zoom handler made the browser redo layout
// mid-frame on every zoom and pan event, so readLayout() keeps them, whenever the map's box changes size: on resize,
// and on phones when the wrapping header grows as the web fonts load (no resize event fires then).
// The phone layout and the viewport height are kept too: reading either can force a style and layout pass.
let INSP_W = 0, MAP_TOP = 0, ZOOM_BOX = null, TL_BOX = null, NOTE_BOX = null, IS_PHONE = false, VIEW_H = 0;
function readLayout() {
  const r = $('#mapwrap').getBoundingClientRect(); MAP_TOP = r.top;
  IS_PHONE = PHONE.matches; VIEW_H = innerHeight;
  INSP_W = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--insp')) + 24;
  // the zoom buttons and the timeline float over the map: labels treat them as obstacles
  const box = (sel, id) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b && b.width ? { id, x: b.left - r.left - 4, y: b.top - r.top - 4, w: b.width + 8, h: b.height + 8 } : null; };
  ZOOM_BOX = box('.zoombtns', '_zoom'); TL_BOX = box('#timeline', '_tl'); NOTE_BOX = box('.mapnote', '_note');
}
const ro = new ResizeObserver(readLayout); ro.observe($('#mapwrap'));
const SEAS = [['Pacific Ocean', [-150, 5]], ['Pacific Ocean', [170, 30]], ['Atlantic Ocean', [-35, 25]], ['Indian Ocean', [78, -18]], ['Arabian Sea', [63, 12]], ['South China Sea', [114, 14]], ['Philippine Sea', [132, 18]], ['Mediterranean', [18, 34]], ['Caribbean', [-75, 15]]];

// During a gesture only marker positions change; clusters, port merges and labels are redone when it ends.
const zoom = d3.zoom().scaleExtent([1, 14]).on('zoom', e => { transform = e.transform; world.attr('transform', transform); state.k = transform.k; moveOverlay(); hideTip(); })
  .on('end', () => { showLandDetail(); layoutOverlay(); });
svg.call(zoom).on('dblclick.zoom', null);

function setupProjection() {
  const r = $('#mapwrap').getBoundingClientRect(); W = r.width; H = r.height;
  readLayout();
  projection = d3.geoNaturalEarth1().rotate([-state.center, 0]).fitExtent([[24, 30], [W - 24, H - 30]], { type: 'Sphere' });
  path = d3.geoPath(projection);
  // Extra room on the right so flyTo can centre an edge group in the space left of the open inspector.
  zoom.translateExtent([[-W * 0.25, -H * 0.25], [W * 1.25 + INSP_W, H * 1.25]]).extent([[0, 0], [W, H]]);
}
function drawWorld() {
  world.selectAll('*').remove();
  const bg = world.append('g').attr('class', 'world-bg');
  bg.append('path').datum({ type: 'Sphere' }).attr('class', 'sphere').attr('d', path);
  bg.append('path').datum(grat).attr('class', 'grat').attr('d', path);
  bg.append('path').datum(land110).attr('class', 'land land110').attr('d', path);
  bg.append('path').datum(borders).attr('class', 'border').attr('d', path);
  if (land50) addLand50();
  world.append('g').attr('class', 'tracks');
  drawTracks();
  world.attr('transform', transform);
  showLandDetail();
}
// The 50m path goes in under the borders, hidden, and is projected only when first shown (projecting it takes ~16 ms).
const addLand50 = () => world.select('.world-bg').insert('path', '.border').datum(land50).attr('class', 'land land50').style('display', 'none');
function showLandDetail() {
  const detailed = transform.k >= LAND_DETAIL_K;
  if (detailed && !land50) return loadLand50();
  const l50 = world.select('.land50');
  if (detailed && !l50.empty() && !l50.attr('d')) l50.attr('d', path);
  l50.style('display', detailed ? null : 'none');
  world.select('.land110').style('display', detailed && !l50.empty() ? 'none' : null);
}
function loadLand50() {
  if (land50Loading) return;
  land50Loading = true;
  const s = document.createElement('script');
  s.src = 'data/geo/land-50m.js';
  s.onload = () => { land50 = topojson.feature(TOPO_LAND, TOPO_LAND.objects.land); addLand50(); showLandDetail(); };
  s.onerror = () => { land50Loading = false; s.remove(); }; // keep the 110m outline; try again on the next zoom
  document.head.appendChild(s);
}
// Tracks live in the zoomed world layer, so pans and zooms never touch them. A path is re-projected only when its
// line changes (a slider step that moves a ship in transit), and paths are keyed, so nothing else is rebuilt.
function drawTracks() {
  const tg = world.select('g.tracks');
  if (tg.empty()) return;
  tg.style('display', state.layers.tracks ? null : 'none');
  const data = [];
  if (V) for (const t of Object.values(V.tracks)) {
    if (t.past && t.past.length > 1) data.push({ id: t.key, unit: t.key, cls: 'track', line: t.past, kind: t.kind });
    if (t.ahead && t.ahead.length > 1) data.push({ id: t.key + '>', unit: t.key, cls: 'track ahead', line: t.ahead, kind: t.kind });
  }
  const sel = tg.selectAll('path').data(data, d => d.id);
  sel.exit().remove();
  sel.enter().append('path').merge(sel).each(function (d) {
    if (this.__line !== d.line) { // the same array is the same line; a new one may still hold the same points
      this.__line = d.line;
      const sig = d.line.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
      if (this.__sig !== sig) { this.__sig = sig; this.setAttribute('d', path({ type: 'LineString', coordinates: d.line })); }
    }
    this.dataset.k = d.unit;
    setA(this, 'class', d.cls + (d.unit === state.sel ? ' hi' : ''));
    setA(this, 'stroke', KHEX[d.kind] || KHEX.SHIP);
  });
}
// Selecting a group only changes which route is bright: toggle the class rather than redraw the coastline.
const highlightTrack = () => world.selectAll('.track').classed('hi', function () { return this.dataset.k === state.sel; });

/* ---------------- map overlay: markers, clusters, labels ---------------- */
// layoutOverlay() builds markers, clusters and labels when the date, the selection, the filters or the zoom level
// settle. During a pan or zoom gesture, moveOverlay() only moves them: each node keeps its projected point and a
// screen offset, and gets a new transform. Markers are keyed (group, ship, port, cluster), so a slider step updates
// the nodes that are already there instead of rebuilding them.
const PORT_MERGE = 26, CLUSTER_R = 46, STACK_K = 2.5, STACK_DY = 28;
const ovFleets = overlay.append('g'), ovSeas = overlay.append('g'), ovWps = overlay.append('g'), ovMarks = overlay.append('g'), ovForm = overlay.append('g');
const fleetEls = FLEETS.map(f => ovFleets.append('text').attr('class', 'fleetlbl').attr('text-anchor', 'middle').text(f.n).node());
const seaEls = SEAS.map(([n]) => ovSeas.append('text').attr('class', 'sealbl').attr('text-anchor', 'middle').text(n).node());
let movers = []; // { el, x, y (projected), dx, dy (screen px) }
function moveOverlay() {
  const { x, y, k } = transform;
  for (const m of movers) m.el.setAttribute('transform', `translate(${(x + k * m.x + m.dx).toFixed(1)},${(y + k * m.y + m.dy).toFixed(1)})`);
}
const markHasSel = d => (d.ports ? d.ports.some(p => p.key === state.sel) : d.t === 'cluster' ? d.members.some(u => u.key === state.sel) : d.key === state.sel);

function markerSymbol(kind, sel, assumed) {
  const c = KHEX[kind] || KHEX.CVN, da = assumed ? ' stroke-dasharray="3 2"' : '';
  if (kind === 'CSG') return `<path d="M0 -11 L11 0 L0 11 L-11 0Z" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="2"${da}/><path d="M-4 0 H4" stroke="${sel ? '#06101a' : c}" stroke-width="2"/>`;
  if (kind === 'ARG') return `<path d="M0 -11 L11 8 L-11 8Z" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="2" stroke-linejoin="round"${da}/><circle cy="2" r="2.2" fill="${sel ? '#06101a' : c}"/>`;
  return `<circle r="8" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="2"${da}/><circle r="2.5" fill="${sel ? '#06101a' : c}"/>`;
}
const portSize = n => (n >= 100 ? 10.5 : n >= 30 ? 9 : n >= 10 ? 8 : 6.5);
function markHTML(d, sel) {
  if (d.t === 'cluster') {
    const n = d.members.length;
    return `<circle class="ring" r="23" stroke="#dbe5ef"/><circle r="24" fill="transparent"/><circle r="15" fill="#0c131b" stroke="#dbe5ef" stroke-width="1.5"/>`
      + d.members.map((u, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return `<circle cx="${(15 * Math.cos(a)).toFixed(1)}" cy="${(15 * Math.sin(a)).toFixed(1)}" r="3.5" fill="${KHEX[u.kind] || KHEX.SHIP}"/>`; }).join('')
      + `<text text-anchor="middle" y="4.5" font-family="IBM Plex Mono" font-weight="600" font-size="13" fill="#dbe5ef">${n}</text>`;
  }
  if (d.t === 'port') {
    // one diamond per port with its ship count; dashed when every ship in it is only assumed to be there
    const s = portSize(d.n), c = KHEX.CVN;
    return `<circle r="14" fill="transparent"/><rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="1.5" transform="rotate(45)" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="1.5"${d.assumed === d.n ? ' stroke-dasharray="3 2"' : ''}/>`
      + `<text class="cnt" text-anchor="middle" y="3.5"${sel ? ' style="fill:#06101a"' : ''}>${d.n}</text>`;
  }
  const u = d.u;
  if (u.t === 'group') return (u.status === 'deployed' ? `<circle class="ring" r="19" stroke="${KHEX[u.kind] || KHEX.CVN}"/>` : '') + `<circle r="22" fill="transparent"/>` + markerSymbol(u.kind, sel, u.pos.kind === 'assumed');
  // a ship on its own: a carrier as before, any other ship smaller
  if (u.type === 'CVN') return `<circle r="16" fill="transparent"/>` + markerSymbol('CVN', sel, u.pos.kind === 'assumed');
  const c = KHEX[u.kind];
  return `<circle r="12" fill="transparent"/><circle r="4.5" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="1.6"/>`;
}
const markR = d => (d.t === 'cluster' ? 19 : d.t === 'port' ? portSize(d.n) + 2 : d.u.t === 'group' ? 12 : d.u.type === 'CVN' ? 9 : 6);
function labelJob(d, sel, dim, k) {
  if (d.t === 'cluster') {
    const ms = d.members, n = kind => ms.filter(u => u.t === 'group' && u.kind === kind).length, ships = ms.filter(u => u.t === 'ship').length;
    const parts = [n('CSG') && `${n('CSG')} CSG`, n('ARG') && `${n('ARG')} ARG`, ships && `${ships} ship${ships > 1 ? 's' : ''}`].filter(Boolean);
    return { r: 19, pri: dim ? 4 : 1, opt: dim, l1: ms.map(u => (u.t === 'group' ? u.short.replace(/ (CSG|ARG)$/, '') : shortName(u.id))).join(' · '),
      l2: `${parts.join(' · ')}${ms[0].fleet ? ' · ' + ms[0].fleet : ''} — tap to expand` };
  }
  if (d.t === 'port') {
    if (!sel && d.n < 10 && k <= 2.2) return null; // small ports get a label once zoomed in
    return { r: portSize(d.n) + 3, pri: sel ? 0 : 2 + (dim ? 3 : 0), opt: !sel, l1: d.ports[0].name + (d.ports.length > 1 ? ` +${d.ports.length - 1}` : ''),
      l2: `${d.n} ship${d.n > 1 ? 's' : ''}${d.cvn ? ` · ${d.cvn} CVN` : ''}` };
  }
  const u = d.u;
  if (u.t === 'group') return { r: 13, pri: sel ? 0 : 1 + (dim ? 3 : 0), opt: !sel && dim, l1: u.short, l2: `${u.members.length} ship${u.members.length > 1 ? 's' : ''}${u.fleet ? ' · ' + u.fleet : ''}` };
  const cvn = u.type === 'CVN';
  return { r: cvn ? 9 : 6, pri: sel ? 0 : (cvn ? 1 : 2) + (dim ? 3 : 0), opt: !sel && (dim || !cvn), l1: shortName(u.id), l2: `${u.id}${u.fleet ? ' · ' + u.fleet : ''}` };
}

function layoutOverlay() {
  movers = [];
  const k = transform.k, P0 = ll => projection(ll), SX = x => transform.applyX(x), SY = y => transform.applyY(y);
  ovFleets.style('display', state.layers.fleets ? null : 'none');
  const fs = Math.min(12 + k * 1.5, 20) + 'px';
  FLEETS.forEach((f, i) => { const p = P0(f.p); if (fleetEls[i].style.fontSize !== fs) fleetEls[i].style.fontSize = fs; movers.push({ el: fleetEls[i], x: p[0], y: p[1], dx: 0, dy: 0 }); });
  ovSeas.style('display', k > 1.6 ? null : 'none');
  SEAS.forEach(([, ll], i) => { const p = P0(ll); movers.push({ el: seaEls[i], x: p[0], y: p[1], dx: 0, dy: 0 }); });
  if (!V) return moveOverlay();

  // Ports: one marker per port with its ship count; ports closer than PORT_MERGE px on screen share one.
  const portMarks = [];
  Object.values(V.ports).filter(p => state.layers.home || p.key === state.sel).sort((a, b) => b.ships.length - a.ships.length).forEach(p => {
    const [x, y] = P0(p.ll), sx = SX(x), sy = SY(y);
    const m = portMarks.find(m => Math.hypot(m.sx - sx, m.sy - sy) < PORT_MERGE);
    if (m) { m.ports.push(p); m.n += p.ships.length; m.cvn += p.cvn; m.assumed += p.assumed; }
    else portMarks.push({ key: p.key, t: 'port', ports: [p], n: p.ships.length, cvn: p.cvn, assumed: p.assumed, x, y, sx, sy, dx: 0, dy: 0 });
  });
  // Groups and ships on their own. Units at one place share a spot and stack; spots closer than CLUSTER_R px merge
  // into a cluster marker, and so does a spot holding several units at world view.
  const spots = new Map();
  for (const u of Object.values(V.groups).filter(g => g.ll).concat(V.singles)) {
    const sk = u.pos.kind === 'transit' ? u.key : 'pl:' + u.pos.place;
    let s = spots.get(sk);
    if (!s) { const [x, y] = P0(u.ll); spots.set(sk, s = { units: [], x, y, sx: SX(x), sy: SY(y) }); }
    s.units.push(u);
  }
  const clusters = [];
  for (const s of spots.values()) {
    const c = clusters.find(c => Math.hypot(c.sx - s.sx, c.sy - s.sy) < CLUSTER_R);
    if (!c) { clusters.push({ spots: [s], x: s.x, y: s.y, sx: s.sx, sy: s.sy }); continue; }
    c.spots.push(s); const n = c.spots.length;
    c.x += (s.x - c.x) / n; c.y += (s.y - c.y) / n; c.sx += (s.sx - c.sx) / n; c.sy += (s.sy - c.sy) / n;
  }
  const marks = portMarks.slice();
  for (const c of clusters) {
    const members = c.spots.flatMap(s => s.units);
    if ((c.spots.length > 1 || (members.length > 1 && k < STACK_K)) && !members.some(u => u.key === state.sel)) {
      marks.push({ key: 'c:' + members.map(u => u.key).join(','), t: 'cluster', members, x: c.x, y: c.y, sx: c.sx, sy: c.sy, dx: 0, dy: 0 });
      continue;
    }
    for (const s of c.spots) {
      const under = portMarks.some(m => Math.hypot(m.sx - s.sx, m.sy - s.sy) < 8) ? 1 : 0; // a port marker already sits here
      s.units.forEach((u, i) => { const dy = (i + under) * STACK_DY; marks.push({ key: u.key, t: u.t, u, x: s.x, y: s.y, sx: s.sx, sy: s.sy + dy, dx: 0, dy }); });
    }
  }

  const sel = ovMarks.selectAll('g.mk').data(marks, d => d.key);
  sel.exit().remove();
  const all = sel.enter().append('g').each(function (d) { this.appendChild(document.createElementNS(SVGNS, 'g')).setAttribute('class', 'sym'); }).merge(sel).order();
  const obst = [], labels = [];
  let selMark = null, selNode = null;
  all.each(function (d) {
    const isSel = markHasSel(d), dim = !isSel && (!visibleOnMap(d) || !!state.sel);
    setA(this, 'class', `mk ${d.t}${dim ? ' dimmed' : ''}`);
    const sym = this.firstChild, html = markHTML(d, isSel);
    if (sym.__html !== html) { sym.__html = html; sym.innerHTML = html; }
    const fade = d.u ? fadeOf(d.u.pos) : 1;
    if (sym.__fade !== fade) { sym.__fade = fade; sym.style.opacity = fade < 1 ? fade.toFixed(2) : ''; }
    movers.push({ el: this, x: d.x, y: d.y, dx: d.dx, dy: d.dy });
    const r = markR(d);
    obst.push({ id: d.key, x: d.sx - r, y: d.sy - r, w: 2 * r, h: 2 * r });
    const L = labelJob(d, isSel, dim, k);
    if (L) { L.el = this; L.key = d.key; L.x = d.sx; L.y = d.sy; labels.push(L); } else hideLabel(this);
    if (isSel) { selNode = this; if (d.t === 'group') selMark = d; }
  });
  if (selNode && selNode.nextSibling) selNode.parentNode.appendChild(selNode); // bring the selection to the top
  drawWaypoints(obst);
  drawFormation(selMark, obst); // after all markers, so the ring can swing clear of them
  placeLabels(labels, obst);
  moveOverlay();
}
// The selected group's earlier stops, each with its dates.
function drawWaypoints(obst) {
  ovWps.selectAll('*').remove();
  const g = state.sel && state.sel[0] === 'g' && unitOf(state.sel), tr = g && state.layers.tracks && V.tracks[g.key];
  if (!tr) return;
  const pts = tr.pts.filter(p => !p.via);
  if (g.pos.kind !== 'transit') pts.pop(); // the group's marker sits on the last one
  const col = KHEX[g.kind] || KHEX.CVN;
  for (const p of pts) {
    const [x, y] = projection(p.ll), sx = transform.applyX(x), sy = transform.applyY(y), txt = `${pname(p.place)} · ${ptWhen(p)}`;
    const w = ovWps.append('g').attr('class', 'wp');
    w.append('circle').attr('r', 3.5).attr('stroke', col);
    w.append('text').attr('x', 7).attr('y', -6).text(txt);
    movers.push({ el: w.node(), x, y, dx: 0, dy: 0 });
    obst.push({ x: sx - 4, y: sy - 16, w: 12 + 5.6 * txt.length, h: 20 });
  }
}
/* Label placement: greedy, highest priority first. Each label tries spots around its marker (right first, as before),
   then spots further out joined by a leader line, and takes the first one that hits no marker, formation node or
   label already placed. A low-priority label (in port / dimmed) with no clear spot is dropped (its tooltip remains);
   others take the least-overlapping spot, first trying without their second line. Re-run when the view settles; the
   text nodes are kept on their marker and reused. */
const textWCache = {};
const textW = (el, cls, s) => textWCache[cls + '|' + s] ??= el.getComputedTextLength();
const showN = (n, on) => { if (n) { const v = on ? '' : 'none'; if (n.style.display !== v) n.style.display = v; } };
function hideLabel(el) { showN(el.__t1, false); showN(el.__t2, false); showN(el.__ld, false); }
function lblText(el, prop, cls, s) {
  let n = el[prop];
  if (!n) { n = el[prop] = document.createElementNS(SVGNS, 'text'); n.setAttribute('class', cls); el.appendChild(n); }
  if (n.textContent !== s) n.textContent = s;
  showN(n, true);
  return n;
}
function labelBounds() {
  // Keep labels out from under the open inspector (side panel on desktop, bottom sheet on phones).
  if (!state.sel) return [2, 2, W - 2, H - 2];
  if (IS_PHONE) return [2, 2, W - 2, Math.max(80, VIEW_H * (1 - SHEET) - 8 - MAP_TOP)];
  return [2, 2, W - INSP_W - 2, H - 2];
}
const overlapA = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function placeLabels(labels, obst) {
  const B = labelBounds(), placed = [];
  if (ZOOM_BOX) obst.push(ZOOM_BOX);
  if (TL_BOX) obst.push(TL_BOX);
  if (NOTE_BOX) obst.push(NOTE_BOX);
  labels.sort((a, b) => a.pri - b.pri).forEach(L => {
    const t1 = lblText(L.el, '__t1', 'lbl', L.l1);
    const t2 = L.l2 ? lblText(L.el, '__t2', 'lbl2', L.l2) : null;
    if (!t2) showN(L.el.__t2, false);
    const w1 = textW(t1, 'lbl', L.l1), w2 = t2 ? textW(t2, 'lbl2', L.l2) : 0;
    const inB = L.x >= B[0] && L.x <= B[2] && L.y >= B[1] && L.y <= B[3];
    const cost = b => {
      let o = 0;
      for (const q of placed) o += overlapA(b, q);
      for (const q of obst) if (q.id !== L.key) o += overlapA(b, q);
      const ob = inB ? b.w * b.h - overlapA(b, { x: B[0], y: B[1], w: B[2] - B[0], h: B[3] - B[1] }) : 0;
      return o + ob * 0.6;
    };
    const tryLines = two => {
      const w = Math.max(w1, two ? w2 : 0) + 2, h = two ? 28 : 16, r = L.r, g = r + 3, tr = two ? -14 : -8, d = r * 0.7;
      // [box-left, box-top, text-anchor] relative to the marker; ring 0 hugs it, rings 1-2 need a leader line
      const ring = e => [[g + e, tr, 's'], [-g - e - w, tr, 'e'], [d + e * .7, -d - h - e * .7, 's'], [d + e * .7, d + e * .7, 's'],
        [-w / 2, -g - h - e, 'm'], [-w / 2, g + e, 'm'], [-d - w - e * .7, -d - h - e * .7, 'e'], [-d - w - e * .7, d + e * .7, 'e']];
      let best = null;
      [0, 22, 46].forEach((e, ri) => ring(e).forEach(([bx, by, an], ci) => {
        if (best && best.c === 0) return;
        const box = { x: L.x + bx, y: L.y + by, w, h }, c = cost(box);
        if (!best || c + (ri * 8 + ci) * 0.01 < best.c + best.pen) best = { c, pen: (ri * 8 + ci) * 0.01, bx, by, an, w, h, e, box, two };
      }));
      return best;
    };
    let best = tryLines(!!t2);
    if (best.c > 0 && t2) { const b1 = tryLines(false); if (b1.c < best.c * 0.5) best = b1; }
    if (best.c > 0 && L.opt) return hideLabel(L.el);
    if (t2 && !best.two) showN(t2, false);
    const { bx, by, an, w, h } = best;
    const tx = String(an === 's' ? bx + 1 : an === 'e' ? bx + w - 1 : bx + w / 2), anchor = { s: 'start', e: 'end', m: 'middle' }[an];
    setA(t1, 'x', tx); setA(t1, 'y', String(by + 12)); setA(t1, 'text-anchor', anchor);
    if (best.two) { setA(t2, 'x', tx); setA(t2, 'y', String(by + 25)); setA(t2, 'text-anchor', anchor); }
    if (best.e) {
      // leader from the marker's edge to the nearest point of the label box
      const nx = Math.max(bx, Math.min(0, bx + w)), ny = Math.max(by, Math.min(0, by + h)), len = Math.hypot(nx, ny) || 1;
      let ld = L.el.__ld;
      if (!ld) { ld = L.el.__ld = document.createElementNS(SVGNS, 'line'); ld.setAttribute('class', 'leader'); L.el.insertBefore(ld, t1); }
      ld.setAttribute('x1', nx / len * (L.r + 1)); ld.setAttribute('y1', ny / len * (L.r + 1)); ld.setAttribute('x2', nx); ld.setAttribute('y2', ny);
      showN(ld, true);
    } else showN(L.el.__ld, false);
    placed.push(best.box);
  });
}
// Schematic escort ring around the selected group: its other ships, dashed by how sure their membership is.
function drawFormation(m, obst) {
  ovForm.selectAll('*').remove();
  const g = m && m.u;
  if (!g || g.members.length < 2) return;
  const ships = g.members.filter(h => h !== g.flag), n = ships.length, R = 84, c = [m.sx, m.sy];
  const ang = (i, rot) => (rot + (n === 1 ? 180 : 70 + 230 * i / (n - 1))) * Math.PI / 180;
  // Keep the usual orientation unless an escort node would sit on another marker; then rotate it to the nearest
  // orientation with the least overlap.
  let rot = 0, best = Infinity;
  const hitAt = r => ships.reduce((s, _, i) => { const x = c[0] + R * Math.cos(ang(i, r)), y = c[1] + R * Math.sin(ang(i, r)); return s + obst.reduce((t, q) => q.id !== m.key ? t + overlapA({ x: x - 20, y: y - 20, w: 40, h: 54 }, q) : t, 0); }, 0);
  for (const r of [0, 20, -20, 40, -40, 60, -60, 90, -90, 120, -120, 180]) { const h = hitAt(r); if (h < best - 1) { best = h; rot = r; } if (!h) break; }
  const fg = ovForm.append('g').attr('class', 'formation'), col = KHEX[g.kind] || KHEX.CVN;
  movers.push({ el: fg.node(), x: m.x, y: m.y, dx: m.dx, dy: m.dy });
  ships.forEach((h, i) => {
    const a = ang(i, rot), x = R * Math.cos(a), y = R * Math.sin(a), conf = V.st.ships[h].groupConf || 'reported';
    fg.append('line').attr('class', 'form-line').attr('x2', x).attr('y2', y);
    obst.push({ x: c[0] + x - 20, y: c[1] + y - 20, w: 40, h: 58 });
    const node = fg.append('g').attr('class', 'fnode').attr('transform', `translate(${x},${y})`).attr('data-s', h);
    node.append('circle').attr('class', 'bg').attr('r', 19).attr('stroke', col)
      .attr('stroke-dasharray', conf === 'reported' ? '4 3' : conf === 'unconfirmed' ? '1.5 3' : null).attr('stroke-opacity', conf === 'unconfirmed' ? .6 : 1);
    node.append('text').attr('text-anchor', 'middle').attr('y', 4).attr('font-family', 'IBM Plex Mono').attr('font-size', 10).attr('font-weight', 600).attr('fill', col).text(shipType(h));
    node.append('text').attr('text-anchor', 'middle').attr('y', 33).attr('class', 'lbl2').style('font-size', '10px').style('fill', '#b8c6d4').text(h);
  });
}
// One set of listeners for every marker, including ones a later layout adds.
overlay.on('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const m = e.target.closest('.mk,.fnode'); if (!m || m.contains(e.relatedTarget)) return;
  if (m.classList.contains('fnode')) showShipTip(m.dataset.s, e); else showMarkTip(m.__data__, e);
}).on('pointermove', e => { if (e.pointerType === 'mouse' && tip.classList.contains('on')) moveTip(e); })
  .on('pointerout', e => { const m = e.target.closest('.mk,.fnode'); if (m && !m.contains(e.relatedTarget)) hideTip(); })
  .on('click', e => {
    const f = e.target.closest('.fnode'); if (f) { e.stopPropagation(); return openShip(f.dataset.s); }
    const m = e.target.closest('.mk'); if (!m) return;
    e.stopPropagation(); hideTip();
    const d = m.__data__;
    if (d.t === 'cluster') { const k = Math.min(14, transform.k * 3), [px, py] = [d.x, d.y]; return svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W / 2 - k * px, H / 2 - k * py).scale(k)); }
    if (d.t === 'port') return select(d.key, { portSet: d.ports.map(p => p.id) });
    if (d.u.t === 'ship') return openShip(d.u.id);
    select(d.key);
  });

/* ---------------- tooltip ---------------- */
const tip = $('#tip');
const posWhen = pos => { const e = posEv(pos); return pos.kind === 'at' && e ? `as of ${dm(last(e.until || e.at))}` : howOf(pos); };
function showMarkTip(d, e) {
  if (d.t === 'cluster') return showClusterTip(d.members, e);
  if (d.t === 'port') return showPortTip(d, e);
  const u = d.u;
  if (u.t === 'ship') return showShipTip(u.id, e, true);
  tip.innerHTML = `<div class="t1"><span class="badge b-${esc(u.kind)}">${esc(u.kind)}</span>${esc(u.name)}</div>
    <div class="t2">${esc(whereOf(u.pos, true))}</div>
    ${u.meta.desig ? `<div class="t2" style="color:var(--dim)">${esc(u.meta.desig)}</div>` : ''}
    <div class="hulls">${u.members.map(h => `<span>${h}</span>`).join('')}</div>
    <div class="t3"><span>${STATUS_LBL[u.status] || 'Status not reported'}</span><span>${esc(posWhen(u.pos))}</span></div>`;
  tip.classList.add('on'); moveTip(e);
}
function showPortTip(d, e) {
  const ships = d.ports.flatMap(p => p.ships), byT = {};
  ships.forEach(h => { const t = shipType(h); byT[t] = (byT[t] || 0) + 1; });
  const rep = d.n - d.assumed;
  tip.innerHTML = `<div class="t1"><span class="badge b-PORT">${d.n}</span>${esc(d.ports.map(p => p.name).join(' · '))}</div>
    <div class="t2">${rep ? `${rep} reported here, ${d.assumed} assumed at home port` : `${d.n} ship${d.n > 1 ? 's' : ''} assumed at home port: no reports place ${d.n > 1 ? 'them' : 'it'} elsewhere`}</div>
    <div class="hulls">${Object.entries(byT).sort((a, b) => typeRank(a[0]) - typeRank(b[0])).map(([t, n]) => `<span>${n} ${esc(t)}</span>`).join('')}</div>
    <div class="t3"><span>In port</span><span>click to list</span></div>`;
  tip.classList.add('on'); moveTip(e);
}
function showClusterTip(m, e) {
  tip.innerHTML = `<div class="t1">${m.length} in proximity</div>` + m.map(u => `<div class="t2" style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="badge b-${u.t === 'group' ? esc(u.kind) : u.kind === 'SHIP' ? 'SHIP' : u.kind}">${esc(u.t === 'group' ? u.kind : u.type)}</span><span style="color:var(--text)">${esc(u.t === 'group' ? u.name : shipName(u.id))}</span></div>`).join('')
    + `<div class="t3"><span>${m.reduce((s, u) => s + (u.t === 'group' ? u.members.length : 1), 0)} ships total</span><span>click to expand</span></div>`;
  tip.classList.add('on'); moveTip(e);
}
function showShipTip(h, e, withWhere) {
  const s = SHIPS[h], r = ROSTER[h], st = V.st.ships[h];
  const where = withWhere ? `<div class="t2">${esc(whereOf(st.pos, true))}</div>` : '';
  const foot = withWhere ? `<div class="t3"><span>${STATUS_LBL[st.status] || 'Status not reported'}</span><span>${esc(posWhen(st.pos))}</span></div>` : '';
  tip.innerHTML = s
    ? `<div style="border-radius:7px;overflow:hidden;height:70px;margin:-2px -2px 8px">${photoHTML(h)}</div><div class="t1">${esc(s.name)}</div><div class="t2">${h} · ${esc(s.cls)}</div>${where}${foot || `<div class="t3"><span>Comm. ${s.comm || '—'}</span><span>crew ~${s.crew.toLocaleString()}</span></div>`}`
    : `<div class="t1">${badgeFor(h)}${esc(shipName(h))}</div><div class="t2">${h} · ${esc(r?.cls || typeLabel(shipType(h)))}</div>${where}${foot || `<div class="t3"><span>${esc(typeLabel(shipType(h)))}</span><span>Comm. ${r?.commissioned ? r.commissioned.slice(0, 4) : '—'}</span></div>`}`;
  tip.classList.add('on'); moveTip(e);
}
function moveTip(e) {
  const r = $('#mapwrap').getBoundingClientRect();
  let x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  if (x + tw > r.width - 10) x = e.clientX - r.left - tw - 16;
  if (y + th > r.height - 10) y = e.clientY - r.top - th - 16;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function hideTip() { tip.classList.remove('on'); }

/* ---------------- inspector ---------------- */
const insp = $('#insp');
const X_BTN = `<button class="x" data-act="close" aria-label="Close">✕</button>`;
const backBtn = lbl => `<button class="back" data-act="back"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M9 2L4 7l5 5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>${esc(lbl)}</button>`;
const llText = ll => `${Math.abs(ll[1]).toFixed(1)}°${ll[1] >= 0 ? 'N' : 'S'} ${Math.abs(ll[0]).toFixed(1)}°${ll[0] >= 0 ? 'E' : 'W'}`;
// Where something is on the map's date, and how we know.
function locBox(pos) {
  const e = posEv(pos);
  let a = '', c = '', a2 = '';
  if (pos.kind === 'transit') { const [p, q] = pos.ev; a = `${whenLabel(p)} → ${whenLabel(q)}`; c = 'Position estimated between sightings'; a2 = 'in transit'; }
  else if (pos.kind === 'assumed') { c = 'Assumed at home port: no reports'; a2 = 'assumed'; }
  else if (pos.kind === 'unknown') c = 'No home port in the NVR and no reports';
  else { a = e ? whenLabel(e) : ''; c = `${llText(pos.ll)} (approx.)`; a2 = pos.kind === 'stale' ? howOf(pos) : pos.inferred ? 'between sightings' : 'reported'; }
  return `<div class="locbox"><div class="p">${esc(whereOf(pos, true))}</div><div class="a">${esc(a)}</div><div class="c">${esc(c)}</div><div class="a">${esc(a2)}</div></div>`;
}
const srcList = list => (list.length ? `<div class="h5"><span>Sources</span></div><div class="srcs">${srcLinks(list)}</div>` : '');
// Air wings are keyed by group id or hull; some (v1 single-carrier ids like 'nimitz') only by hull.
function wingsOfGroup(g) {
  const out = wingsFor('group', g.id), ids = new Set(out.map(w => w[0]));
  for (const h of g.members) for (const w of wingsFor('hull', h)) if (!ids.has(w[0]) && w[1].group && !LGROUPS[w[1].group]) { ids.add(w[0]); out.push(w); }
  return out;
}
const THUMB_TYPES = new Set(['CVN', 'LHD', 'LPD', 'LSD', 'CG', 'DDG']);
const thumbHTML = h => (SHIPS[h] ? photoHTML(h, { thumb: true }) : THUMB_TYPES.has(shipType(h)) ? silhouette(shipType(h), h, { thumb: true }) : `<span class="tt">${esc(shipType(h))}</span>`);
function groupView(gid) {
  const g = V.groups[gid], meta = LGROUPS[gid] || {};
  if (!g) return `
  <div class="ihead">
    <div style="flex:1;min-width:0"><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span class="badge b-${esc(meta.kind)}">${esc(meta.kind)}</span></div>
      <div class="ititle">${esc(meta.name || gid)}</div>${meta.desig ? `<div class="isub">${esc(meta.desig)}</div>` : ''}</div>
    ${X_BTN}
  </div>
  <div class="ibody"><div class="empty" style="margin-top:14px">No ships sail with this group on ${dmy(state.date)}${state.asOf ? `, as believed on ${recLabel(state.asOf)}` : ''}. Move the date to see it.</div></div>`;
  const evs = eventsFor(g, V.D), note = noteOf(evs, g.pos), tr = V.tracks[g.key];
  const fc = believed().forecasts.filter(e => e.group === gid && LOG.hi(e.at) >= V.D);
  const stops = tr ? tr.pts.filter(p => !p.via) : [];
  return `
  <div class="ihead">
    <div style="flex:1;min-width:0">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span class="badge b-${esc(g.kind)}">${esc(g.kind)}</span>${g.status ? `<span class="status st-${g.status}"><i></i>${STATUS_LBL[g.status]}</span>` : ''}</div>
      <div class="ititle">${esc(g.name)}</div>
      <div class="isub">${[meta.desig, g.fleet].filter(Boolean).map(esc).join(' · ')}</div>
    </div>
    ${X_BTN}
  </div>
  <div class="ibody">
    ${locBox(g.pos)}
    ${note ? `<p class="note">${esc(note)}</p>` : ''}
    ${meta.embarked ? `<div class="h5"><span>Embarked</span></div><dl class="kv"><dt>Units</dt><dd>${esc(meta.embarked)}</dd>${meta.personnel && meta.personnel !== '—' ? `<dt>Personnel</dt><dd>${esc(meta.personnel)}</dd>` : ''}</dl>` : ''}
    ${(() => { const wings = wingsOfGroup(g); const wingIds = new Set(wings.map(w => w[0]));
      const ppl = Object.entries(FLAG_PEOPLE).filter(([, p]) => p.group === gid && !(p.role === 'cvw' && wingIds.has(p.wing))).sort(byRole);
      return (ppl.length ? `<div class="h5"><span>Leadership</span><span>${ppl.length}</span></div>${ppl.map(([id, p]) => personCard(id, p)).join('')}` : '')
        + (wings.length ? `<div class="h5"><span>${wings.some(w => w[1].kind === 'ACE') ? 'Aviation' : 'Air wing'}</span><span>${(n => n ? n + ' sqns' : '')(wings.reduce((s, w) => s + (w[1].squadrons || []).length, 0))}</span></div>${wings.map(([id, w]) => wingHTML(id, w)).join('')}` : ''); })()}
    <div class="h5"><span>${g.members.length > 1 ? 'Composition' : 'Unit'}</span><span>${g.members.length} ship${g.members.length > 1 ? 's' : ''}</span></div>
    ${g.members.map(h => { const ms = V.st.ships[h], conf = ms.groupConf || 'reported', ra = SHIPS[h] ? miniRack(h) : '';
      return `<div class="scard" data-s="${h}"><div class="thumb">${thumbHTML(h)}</div>
      <div style="min-width:0"><div class="n">${esc(shortName(h))}</div><div class="s">${h} · ${esc(typeLabel(shipType(h)))}</div></div>
      <div class="r"><span class="conf ${esc(conf)}"${ms.groupUncertain ? ' title="Joined within a window of dates that includes this one"' : ''}>${esc(conf)}${ms.groupUncertain ? '?' : ''}</span>${ra ? `<div class="minirack">${ra}</div>` : ''}</div></div>`; }).join('')}
    ${stops.length > 1 || g.pos.kind === 'transit' ? `<div class="h5"><span>Movement log</span><span>${stops.length} stop${stops.length === 1 ? '' : 's'}</span></div><div class="log">${stops.map(p => `<div><span>${esc(pname(p.place))}${p.evs[p.evs.length - 1].detail ? ` · ${esc(p.evs[p.evs.length - 1].detail)}` : ''}</span><span class="d">${esc(ptWhen(p))}</span></div>`).join('')}${g.pos.kind === 'transit' ? `<div><span>In transit to ${esc(pname(g.pos.to))}</span><span class="d">${dm(state.date)}</span></div>` : ''}</div>` : ''}
    ${fc.length ? `<div class="h5"><span>Expected</span><span>forecast</span></div><div class="log fc">${fc.map(e => `<div><span>${esc(e.place ? pname(e.place) : STATUS_LBL[e.status] || e.type)}${e.detail ? ` · ${esc(e.detail)}` : ''} <span class="conf ${esc(e.conf)}">${esc(e.conf)}</span></span><span class="d">${esc(whenLabel(e))}</span></div>`).join('')}</div>` : ''}
    ${srcList(sourcesOf(evs))}
  </div>`;
}
function ctxLabel() {
  const s = state.sel;
  if (!s || s[0] === 's') return null;
  if (s === 'u') return 'No known position';
  if (s[0] === 'g') return V.groups[s.slice(2)]?.short || LGROUPS[s.slice(2)]?.short || s.slice(2);
  const ids = state.portSet && state.portSet.length > 1 ? state.portSet : [s.slice(2)];
  return pname(ids[0]) + (ids.length > 1 ? ` +${ids.length - 1}` : '');
}
// Where the ship is on the map's date, with the latest note from its own events.
function shipWhere(h) {
  const s = V.st.ships[h], evs = eventsFor({ t: 'ship', id: h }, V.D), note = noteOf(evs, s.pos);
  return { s, evs, html: `<div class="h5"><span>Position on ${dmy(state.date)}</span><span>${STATUS_LBL[s.status] ? esc(STATUS_LBL[s.status]) + (s.statusDetail ? ' · ' + esc(s.statusDetail) : '') : ''}</span></div>
    ${locBox(s.pos)}${note ? `<p class="note">${esc(note)}</p>` : ''}` };
}
function shipView(h) {
  if (!SHIPS[h]) return rosterView(h);
  const s = SHIPS[h], ms = V.st.ships[h], g = ms.group && V.groups[ms.group], back = ctxLabel();
  const conf = g ? ms.groupConf || 'reported' : null;
  const awards = s.honors.map((x, i) => [x, i]).filter(([x]) => x.kind === 'award');
  const acts = s.honors.map((x, i) => [x, i]).filter(([x]) => x.kind === 'action');
  const age = s.comm ? +state.date.slice(0, 4) - s.comm : null;
  const hasUser = !!userPhoto(h), sp = !hasUser && shipPhoto(h);
  const co = Object.entries(CO_PEOPLE).find(([, p]) => p.hull === h);
  const wings = wingsFor('hull', h), wh = shipWhere(h);
  return `
  <div class="ihead">
    ${back ? backBtn(back) : ''}
    <div style="flex:1"></div>
    ${X_BTN}
  </div>
  <div class="ibody">
    <div class="photo" id="photo">${photoHTML(h)}
      <div class="pbar"><span>${hasUser ? 'Your photo' : sp ? '' : 'Class profile · illustrative'}</span><span style="display:flex;gap:6px">
        <a href="${s.wiki}" target="_blank" rel="noopener">Reference photo ↗</a>
        <label>${hasUser ? 'Replace' : 'Add photo'}<input type="file" accept="image/*" id="pfile" hidden></label>
        ${hasUser ? '<label data-act="rmphoto">Reset</label>' : ''}</span></div>
    </div>
    ${sp ? `<div class="pcred">${sp.caption ? esc(sp.caption) + ' · ' : ''}<a href="${esc(sp.source)}" target="_blank" rel="noopener">${esc(sp.credit)}</a></div>` : ''}
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
      <div><div class="ititle">${esc(s.name)}</div><div class="hullno" style="margin-top:4px">${h} · ${esc(s.cls)}${s.nick ? ' · ' + esc(s.nick) : ''}</div></div>
      ${conf ? `<span class="conf ${esc(conf)}" style="margin-top:4px" title="Membership in ${esc(g.short)}">${esc(conf)}</span>` : ''}
    </div>
    <div class="grid4">
      <div class="cell"><div class="k">Commissioned</div><div class="v">${s.comm || '—'}</div><div class="s">${esc(s.commDate)}</div></div>
      <div class="cell"><div class="k">Crew</div><div class="v">~${s.crew >= 1000 ? (s.crew / 1000).toFixed(1).replace('.0', '') + 'k' : s.crew}</div><div class="s">ship’s company</div></div>
      ${(() => { if (!s.embark) return `<div class="cell"><div class="k">Service</div><div class="v">${age != null ? age + ' yrs' : '—'}</div><div class="s">in commission</div></div>`;
        const m = s.embark.match(/^(.*?)\s*\((.*)\)$/); const num = m ? m[1] : s.embark, unit = m ? m[2] : '';
        const short = /^[~\d,+ ]+$/.test(num);
        return `<div class="cell"><div class="k">${esc(s.embarkLbl)}</div><div class="v" style="${short ? '' : 'font-size:14px;padding-top:4px'}">${esc(num)}</div><div class="s">${unit ? esc(unit) + ' embarked' : 'embarked'}</div></div>`; })()}
    </div>
    ${s.home ? `<dl class="kv" style="margin-top:12px"><dt>Homeport</dt><dd>${esc(s.home)}</dd>${s.embark && age != null ? `<dt>Service</dt><dd>${age} years in commission</dd>` : ''}</dl>` : ''}
    ${wh.html}
    ${co ? `<div class="h5"><span>Commanding officer</span></div>${personCard(co[0], co[1])}` : ''}
    ${wings.length ? `<div class="h5"><span>${wings.some(w => w[1].kind === 'ACE') ? 'Embarked aviation' : 'Air wing'}</span></div>${wings.map(([id, w]) => wingHTML(id, w)).join('')}` : ''}
    <div class="h5"><span>Unit awards</span><span>${awards.length || ''}</span></div>
    ${awards.length ? `<div class="rack">${awards.map(([x, i]) => ribbonEl(h, i, x)).join('')}</div>
      <div class="racknote">Hover or tap a ribbon for when and why. <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1.5px dashed var(--warn);vertical-align:-1px"></span> = secondary source. Ribbons are stylized.</div>`
      : `<div class="empty">No unit awards in this curated ledger yet. Official records live in the Navy Department Awards Web Service (NDAWS).</div>`}
    <div class="h5"><span>Notable actions</span><span>${acts.length || ''}</span></div>
    ${acts.length ? `<div class="acts">${acts.map(([x, i]) => `<button class="act" data-h="${h}" data-i="${i}"><span class="y">${esc(x.date.match(/\d{4}/g)?.[0] || '')}</span><span class="tt">${esc(x.title)}</span></button>`).join('')}</div>` : `<div class="empty">Nothing logged yet for this hull.</div>`}
    ${srcList(sourcesOf(wh.evs))}
  </div>`;
}
// A ship without a curated profile: what the Naval Vessel Register says, and where the log puts it.
function rosterView(h) {
  const r = ROSTER[h] || {}, ms = V.st.ships[h], g = ms.group && V.groups[ms.group], back = ctxLabel(), wh = shipWhere(h);
  const home = ms.home ? pname(ms.home) : r.homeport ? titleCase(r.homeport) : null;
  const nvr = r.nvr ? [{ t: `Naval Vessel Register — ${r.name || h} (record updated ${dmy(r.nvr.updated)})`, u: `https://www.nvr.navy.mil/nvr/getHull.htm?shipId=${r.nvr.id}` }] : [];
  return `
  <div class="ihead">
    ${back ? backBtn(back) : ''}
    <div style="flex:1"></div>
    ${X_BTN}
  </div>
  <div class="ibody">
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
      <div><div class="ititle">${esc(r.name || h)}</div><div class="hullno" style="margin-top:4px">${h}${r.cls ? ' · ' + esc(r.cls) : ''}</div></div>
      ${g ? `<span class="conf ${esc(ms.groupConf || 'reported')}" style="margin-top:4px" title="Membership in ${esc(g.short)}">${esc(ms.groupConf || 'reported')}</span>` : ''}
    </div>
    <div class="grid4">
      <div class="cell"><div class="k">Commissioned</div><div class="v">${r.commissioned ? r.commissioned.slice(0, 4) : '—'}</div><div class="s">${r.commissioned ? dmy(r.commissioned) : 'not listed'}</div></div>
      <div class="cell"><div class="k">Type</div><div class="v">${esc(r.type || shipType(h))}</div><div class="s">${esc(TYPES[r.type]?.label || '')}</div></div>
      <div class="cell"><div class="k">Home port</div><div class="v" style="font-size:14px;padding-top:4px">${esc(home || '—')}</div><div class="s">${home ? (ms.homeFromNvr ? 'per the NVR' : 'per the log') : 'not in the NVR'}</div></div>
    </div>
    <dl class="kv" style="margin-top:12px"><dt>Type</dt><dd>${esc(TYPE_NAMES[r.type] || r.type || '—')}</dd>${r.fleet ? `<dt>Fleet</dt><dd>${esc(titleCase(r.fleet))}</dd>` : ''}${r.status ? `<dt>NVR status</dt><dd>${esc(r.status)}</dd>` : ''}</dl>
    ${wh.html}
    ${srcList(nvr.concat(sourcesOf(wh.evs)))}
  </div>`;
}
// The ships in a port (or in the ports that shared the clicked marker), reported ones first.
const posTag = pos => (pos.kind === 'assumed' ? ['assumed', 'assumed'] : pos.kind === 'stale' ? ['stale', `seen ${pos.age}d ago`] : ['at', 'reported']);
const shipRow = h => { const pos = V.st.ships[h].pos, [cls, txt] = posTag(pos); return `<div class="prow" data-s="${h}"><span class="ty">${esc(shipType(h))}</span><span class="nm">${esc(shortName(h))}</span><span class="hl">${h}</span>${pos.kind === 'unknown' ? '' : `<span class="tag ${cls}">${esc(txt)}</span>`}</div>`; };
function portView(id) {
  const ids = state.portSet && state.portSet.includes(id) ? state.portSet : [id];
  const ports = ids.map(i => V.ports[i] || { id: i, name: pname(i), ships: [], assumed: 0, cvn: 0 });
  const n = ports.reduce((s, p) => s + p.ships.length, 0), rep = n - ports.reduce((s, p) => s + p.assumed, 0);
  const order = list => list.slice().sort((a, b) => (V.st.ships[a].pos.kind === 'assumed') - (V.st.ships[b].pos.kind === 'assumed') || byType(a, b));
  return `
  <div class="ihead">
    <div style="flex:1;min-width:0">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span class="badge b-PORT">PORT</span><span class="status st-inport"><i></i>${n} ship${n === 1 ? '' : 's'}</span></div>
      <div class="ititle">${esc(ports[0].name)}${ports.length > 1 ? ` <span style="color:var(--muted);font-weight:500">and ${ports.length - 1} nearby</span>` : ''}</div>
      <div class="isub">${esc(fleetArea(PLACES[id].ll))} · in port on ${dmy(state.date)}</div>
    </div>
    ${X_BTN}
  </div>
  <div class="ibody">
    <p class="note">${rep ? `${rep} reported here. ` : ''}${n - rep ? `${n - rep} assumed at their home port: the log has no report placing them anywhere else, so the map keeps them at the home port the Naval Vessel Register gives.` : ''}${n ? '' : 'No ships here on this date.'}</p>
    ${ports.map(p => `${ports.length > 1 ? `<div class="h5"><span>${esc(p.name)}</span><span>${p.ships.length}</span></div>` : '<div style="height:10px"></div>'}<div class="plist">${order(p.ships).map(shipRow).join('')}</div>`).join('')}
  </div>`;
}
function unknownView() {
  const n = V.unknown.length;
  return `
  <div class="ihead">
    <div style="flex:1;min-width:0">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span class="badge b-PORT">?</span></div>
      <div class="ititle">No known position</div>
      <div class="isub">${n} ship${n === 1 ? '' : 's'} on ${dmy(state.date)}</div>
    </div>
    ${X_BTN}
  </div>
  <div class="ibody">
    <p class="note">These ships have no home port in the Naval Vessel Register and no report in the log, so the map can't place them. They're still counted, and search finds them.</p>
    <div style="height:10px"></div><div class="plist">${V.unknown.map(shipRow).join('')}</div>
  </div>`;
}
function personView(id) {
  const p = PEOPLE[id];
  const backTo = state.ship ? shortName(state.ship) : ctxLabel() || '';
  return `
  <div class="ihead">
    <button class="back" data-act="back"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M9 2L4 7l5 5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>${esc(backTo)}</button>
    <div style="flex:1"></div>
    <button class="x" data-act="close" aria-label="Close">✕</button>
  </div>
  <div class="ibody">
    <div class="phead">${avatar(p)}<div style="min-width:0"><div class="ititle">${esc(p.rank)} ${esc(p.name)}</div><div class="isub">${esc(p.billet)}</div>
      <div style="margin-top:6px;display:flex;gap:8px;align-items:center"><span class="conf ${esc(p.conf)}">${esc(p.conf)}</span>${p.since ? `<span class="hullno">since ${esc(p.since)}</span>` : ''}</div></div></div>
    ${p.photo && PHOTO_SRC[p.photo] && p.photoCredit ? `<div class="pcred">Portrait: ${p.photoSrc ? `<a href="${esc(p.photoSrc)}" target="_blank" rel="noopener">${esc(p.photoCredit)}</a>` : esc(p.photoCredit)}</div>` : ''}
    ${p.bio ? `<p class="note">${esc(p.bio)}</p>` : ''}
    ${p.career && p.career.length ? `<div class="h5"><span>Career</span></div><ul class="career">${p.career.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    <div class="h5"><span>Sources</span></div>
    <div class="srcs">${srcLinks(p.src)}</div>
  </div>`;
}
// keepScroll: a date change re-renders the open inspector in place.
function renderInspector(keepScroll) {
  if (!V || (!state.sel && !state.ship)) { insp.classList.remove('open'); return; }
  const body = insp.querySelector('.ibody'), top = keepScroll && body ? body.scrollTop : 0;
  const s = state.sel || '';
  insp.innerHTML = state.person && PEOPLE[state.person] ? personView(state.person) : state.ship ? shipView(state.ship)
    : s[0] === 'g' ? groupView(s.slice(2)) : s[0] === 'p' ? portView(s.slice(2)) : unknownView();
  insp.classList.add('open');
  insp.querySelector('.ibody').scrollTop = top;
  const pf = insp.querySelector('#pfile'); if (pf) pf.addEventListener('change', e => e.target.files[0] && setPhoto(state.ship, e.target.files[0]));
  const ph = insp.querySelector('#photo');
  if (ph) {
    ph.addEventListener('dragover', e => { e.preventDefault(); ph.classList.add('drop'); });
    ph.addEventListener('dragleave', () => ph.classList.remove('drop'));
    ph.addEventListener('drop', e => { e.preventDefault(); ph.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) setPhoto(state.ship, f); });
  }
}
function setPhoto(h, file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const w = Math.min(900, img.width), c = document.createElement('canvas');
    c.width = w; c.height = Math.round(img.height * w / img.width);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', .82);
    try { localStorage.setItem('fw-photo-' + h, data); } catch (e) { insp.querySelector('#photo').insertAdjacentHTML('beforeend', '<div style="position:absolute;top:8px;left:8px;font-size:11px;background:#0c131b;padding:4px 8px;border-radius:6px">Shown for this session only — browser storage unavailable</div>'); insp.querySelector('#photo').firstElementChild.outerHTML = `<img src="${data}">`; return; }
    renderInspector(); URL.revokeObjectURL(url);
  };
  img.src = url;
}

/* ---------------- honors popover ---------------- */
const pop = $('#pop'); let popAnchor = null;
function openPop(el) {
  const h = el.dataset.h, x = SHIPS[h].honors[+el.dataset.i];
  const a = x.kind === 'award' ? AWARD_TYPES[x.code] : null;
  const sw = a ? (a.trophy ? `<div class="sw" style="width:22px;height:22px;border-radius:5px;background:linear-gradient(135deg,#b88a2b,#f1d27a 45%,#9c7420);display:flex;align-items:center;justify-content:center">${CUP_SVG}</div>` : `<div class="sw" style="background:${ribbonBg(x.code)}"></div>`) : `<div class="sw" style="width:22px;height:22px;border-radius:50%;border:1.5px solid var(--csg);display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:9px;color:var(--csg)">OP</div>`;
  pop.innerHTML = `<div class="pt">${sw}<h6>${esc(x.title)}</h6></div>
    <div class="pd">${esc(x.date)}</div>
    <p>${esc(x.why)}</p>
    ${a ? `<div class="pg">${esc(a.desc)}</div>` : ''}
    <div class="pf"><span class="conf ${x.conf}">${x.conf === 'documented' ? 'primary / reporting' : 'secondary source'}</span>${x.src ? `<a href="${x.src.u}" target="_blank" rel="noopener">${esc(x.src.t)} ↗</a>` : '<span style="font-size:11px;color:var(--dim)">General historical record</span>'}</div>`;
  document.querySelectorAll('.rib.act,.act.act2').forEach(n => n.classList.remove('act', 'act2'));
  el.classList.add(el.classList.contains('rib') ? 'act' : 'act2');
  const r = el.getBoundingClientRect(), pw = 310;
  pop.classList.add('on');
  const ph = pop.offsetHeight;
  let left = r.left - pw - 14, top = r.top + r.height / 2 - ph / 2;
  if (left < 8) left = Math.min(r.left, innerWidth - pw - 8), top = r.bottom + 10;
  top = Math.max(8, Math.min(top, innerHeight - ph - 8));
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
  popAnchor = el;
}
function closePop() { pop.classList.remove('on'); popAnchor = null; document.querySelectorAll('.rib.act,.act.act2').forEach(n => n.classList.remove('act', 'act2')); }
let popTimer;
insp.addEventListener('pointerover', e => { const el = e.target.closest('.rib,.act'); if (el && e.pointerType === 'mouse') { clearTimeout(popTimer); openPop(el); } });
insp.addEventListener('pointerout', e => { const el = e.target.closest('.rib,.act'); if (el && e.pointerType === 'mouse' && !el.contains(e.relatedTarget)) popTimer = setTimeout(() => { if (!pop.matches(':hover')) closePop(); }, 180); });
pop.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') popTimer = setTimeout(closePop, 150); });
pop.addEventListener('pointerenter', () => clearTimeout(popTimer));

/* ---------------- navigation ---------------- */
const SHEET = 0.62; // must match #insp height in the phone media query
function flyTo(ll, k) {
  const p = projection(ll); if (!p) return;
  const vw = W - INSP_W;
  // On phones the inspector is a bottom sheet: centre in the strip of map still visible above it.
  let vh = H;
  if (IS_PHONE) vh = Math.max(80, Math.min(H, VIEW_H * (1 - SHEET) - 8 - MAP_TOP));
  const t = d3.zoomIdentity.translate(vw / 2 - k * p[0], vh / 2 - k * p[1]).scale(k);
  svg.transition().duration(850).ease(d3.easeCubicInOut).call(zoom.transform, t);
}
function flyToKey(key) {
  const u = unitOf(key); if (!u || !u.ll) return;
  flyTo(u.ll, key[0] === 'p' ? 4 : key[0] === 'g' && u.members.length > 1 ? 3.4 : 3);
}
// The ports that share a marker with port `id` at zoom k (the zoom flyTo uses for a port), `id` first, so a port picked
// from the list or a link lists the same ships as the marker it lights up.
function portsNear(id, k = 4) {
  const p0 = projection(PLACES[id].ll);
  return [id].concat(Object.values(V.ports).filter(p => p.id !== id && Math.hypot(...projection(p.ll).map((v, i) => v - p0[i])) * k < PORT_MERGE)
    .sort((a, b) => b.ships.length - a.ships.length).map(p => p.id));
}
// Select a group ('g:id'), a port ('p:id'), a ship on its own ('s:hull') or the ships with no known position ('u').
function select(key, { fly = true, portSet = null } = {}) {
  closePop(); state.sel = key; state.ship = key && key[0] === 's' ? key.slice(2) : null; state.person = null;
  state.portSet = key && key[0] === 'p' ? portSet || portsNear(key.slice(2)) : null;
  renderList(); renderInspector(); highlightTrack(); layoutOverlay();
  if (key && fly) flyToKey(key);
  setHash();
}
// Open a ship in whatever holds it on the map's date: its group, its port, itself at sea, or the unknown list.
function openShip(h) {
  if (!ROSTER[h] && !SHIPS[h]) return;
  closePop();
  const ctx = V.where[h] || 'u';
  const inSet = ctx[0] === 'p' && state.sel && state.sel[0] === 'p' && state.portSet && state.portSet.includes(ctx.slice(2));
  if (state.sel !== ctx && !inSet) { state.sel = ctx; state.portSet = ctx[0] === 'p' ? portsNear(ctx.slice(2)) : null; renderList(); highlightTrack(); layoutOverlay(); flyToKey(ctx); }
  state.ship = h; state.person = null; renderList(); renderInspector(); setHash();
}
function openPerson(id) {
  const p = PEOPLE[id]; if (!p) return;
  if (p.hull) openShip(p.hull); else if (p.group && 'g:' + p.group !== state.sel) select('g:' + p.group); else if (state.ship) { state.ship = null; }
  closePop(); state.person = id; renderInspector();
}
function closeAll() { state.sel = null; state.ship = null; state.person = null; state.portSet = null; closePop(); renderList(); renderInspector(); highlightTrack(); layoutOverlay(); setHash(); }
function back() {
  closePop();
  if (state.person) state.person = null;
  else if (state.ship && state.sel && state.sel[0] !== 's') state.ship = null;
  else return closeAll();
  renderList(); renderInspector(); setHash();
}
/* Hash: the selection, then the map's date and recording when they aren't the defaults.
   #tr  #tr-cvn-71  #ddg-87  #port-san-diego  #unknown  #tr&date=2026-10-01&asof=2026-11-11T09:14
   Old links keep working: '#group-gw' is an alias of '#gw', and v1 single-carrier ids like '#nimitz' open the carrier. */
function hashString() {
  const s = state.sel || '';
  const sel = !s ? '' : s[0] === 'g' ? s.slice(2) + (state.ship ? '-' + state.ship.toLowerCase() : '') : state.ship ? state.ship.toLowerCase()
    : s[0] === 'p' ? 'port-' + s.slice(2) : s === 'u' ? 'unknown' : '';
  return [sel, state.date && state.date !== DDEF ? 'date=' + state.date : '', state.asOf ? 'asof=' + state.asOf : ''].filter(Boolean).join('&');
}
function setHash() {
  const h = hashString();
  try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) { location.hash = h; }
}
// Reads the date and recording into state; returns the selection token, resolved by selectFromToken once V is built.
function fromHash() {
  let tok = null; const prm = {};
  for (const p of decodeURIComponent((location.hash || '').slice(1)).split('&').filter(Boolean)) {
    const i = p.indexOf('=');
    if (i > 0) prm[p.slice(0, i)] = p.slice(i + 1); else if (!tok) tok = p.toLowerCase();
  }
  const d = prm.date;
  state.date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) && LOG.isoOf(LOG.dayOf(d)) === d ? clampDate(d) : DDEF;
  state.asOf = prm.asof && RECS.includes(prm.asof) && prm.asof !== RECS[RECS.length - 1] ? prm.asof : null;
  return tok;
}
function selectFromToken(tok) {
  state.sel = null; state.ship = null; state.person = null; state.portSet = null;
  if (!tok) return;
  tok = tok.replace(/^group-/, '');
  if (tok === 'unknown') { state.sel = 'u'; return; }
  if (tok.startsWith('port-') && PLACES[tok.slice(5)]) { state.sel = 'p:' + tok.slice(5); state.portSet = portsNear(tok.slice(5)); return; }
  const ship = h => { state.ship = h; state.sel = V.where[h] || 'u'; if (state.sel[0] === 'p') state.portSet = portsNear(state.sel.slice(2)); };
  if (ROSTER[tok.toUpperCase()]) return ship(tok.toUpperCase());
  const [gid, ...rest] = tok.split('-'), hull = rest.join('-').toUpperCase();
  if (LGROUPS[gid]) { state.sel = 'g:' + gid; if (ROSTER[hull]) ship(hull); return; }
  const v1 = typeof GROUPS !== 'undefined' && GROUPS.find(g => g.id === gid);
  if (v1) ship(ROSTER[hull] ? hull : v1.flag);
}

/* ---------------- events ---------------- */
function setFilter(f) { state.filter = f; document.querySelectorAll('#filters .chip').forEach(c => c.classList.toggle('on', c.dataset.f === f)); renderList(); layoutOverlay(); }
$('#list').addEventListener('click', e => {
  if (!V) return;
  if (e.target.closest('[data-act="allf"]')) return setFilter('all');
  const it = e.target.closest('[data-g]'); if (it) { const k = 'g:' + it.dataset.g; return select(k === state.sel && !state.ship ? null : k); }
  const pt = e.target.closest('[data-port]'); if (pt) { const k = 'p:' + pt.dataset.port; return select(k === state.sel && !state.ship ? null : k); }
  if (e.target.closest('[data-unk]')) return select(state.sel === 'u' && !state.ship ? null : 'u');
  const sh = e.target.closest('[data-s]'); if (sh) return openShip(sh.dataset.s);
  const pp = e.target.closest('[data-p]'); if (pp) openPerson(pp.dataset.p);
});
insp.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a) { const act = a.dataset.act;
    if (act === 'close') return closeAll();
    if (act === 'back') return back();
    if (act === 'rmphoto') { e.preventDefault(); try { localStorage.removeItem('fw-photo-' + state.ship); } catch (x) {} return renderInspector(); }
  }
  const pc = e.target.closest('.pcard'); if (pc) { closePop(); state.person = pc.dataset.p; return renderInspector(); }
  const sc = e.target.closest('.scard,.prow'); if (sc) return openShip(sc.dataset.s);
  const hn = e.target.closest('.rib,.act'); if (hn) { e.stopPropagation(); if (popAnchor === hn && e.pointerType !== 'mouse') closePop(); else openPop(hn); }
});
document.addEventListener('pointerdown', e => { if (pop.classList.contains('on') && !e.target.closest('#pop,.rib,.act')) closePop(); });
insp.addEventListener('scroll', closePop, true);
$('#q').addEventListener('input', e => { state.q = e.target.value; if (V) { renderList(); layoutOverlay(); } });
$('#filters').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && V) setFilter(b.dataset.f); });
$('#unk').addEventListener('click', () => { if (V) select('u'); });
$('#center').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.center = +b.dataset.c; savePrefs(); syncControls(); transform = d3.zoomIdentity; svg.call(zoom.transform, transform); setupProjection(); drawWorld(); layoutOverlay(); if (state.sel) flyToKey(state.sel); });
document.querySelectorAll('.tg').forEach(b => b.addEventListener('click', () => { const l = b.dataset.l; state.layers[l] = !state.layers[l]; savePrefs(); syncControls();
  world.select('.tracks').style('display', state.layers.tracks ? null : 'none'); layoutOverlay(); }));
$('#zin').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.6);
$('#zout').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
$('#zfit').onclick = () => svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity);
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
  else if (e.key === 'Escape') { if (pop.classList.contains('on')) closePop(); else if (document.activeElement === $('#q') && state.q) { $('#q').value = ''; state.q = ''; renderList(); layoutOverlay(); } else if (state.person || state.ship || state.sel) back(); }
});
function syncControls() {
  document.querySelectorAll('#center button').forEach(b => b.classList.toggle('on', +b.dataset.c === state.center));
  document.querySelectorAll('.tg').forEach(b => b.classList.toggle('on', !!state.layers[b.dataset.l]));
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setupProjection(); drawWorld(); layoutOverlay(); }, 120); });

/* ---------------- timeline ---------------- */
// The slider fires on every input event. The map redraws at most once per animation frame (state for the date, then
// keyed updates of tracks and markers, nothing animated); the list, the fleet-area bars, the inspector and the hash
// follow once the slider rests, or when it's let go.
const tl = { slider: $('#tslider'), raf: 0, slow: 0 };
const dayIndex = d => LOG.dayOf(d) - LOG.dayOf(DMIN);
function setupTimeline() {
  const n = dayIndex(DMAX), pct = d => `calc(8px + (100% - 16px) * ${(dayIndex(d) / (n || 1)).toFixed(4)})`;
  tl.slider.max = n;
  $('#tmin').textContent = dm(DMIN);
  $('#tmax').textContent = DMAX === todayISO() ? 'today' : dm(DMAX);
  $('#trecs').innerHTML = [...new Set(RECS.map(r => r.slice(0, 10)))].filter(d => d >= DMIN && d <= DMAX)
    .map(d => `<i style="left:${pct(d)}" title="Recorded ${dmy(d)}"></i>`).join('');
  // "As we believed on": every recording, newest first; the latest means everything recorded so far.
  const recShort = r => dm(r.slice(0, 10)) + (r.slice(0, 4) !== DMAX.slice(0, 4) ? ' ' + r.slice(0, 4) : '') + (r.length > 10 ? ', ' + r.slice(11, 16) : '');
  $('#tasof').innerHTML = RECS.slice().reverse().map((r, i) => `<option value="${i ? esc(r) : ''}" title="${esc(recLabel(r))}">${esc(recShort(r))}${i ? '' : ' (latest)'}</option>`).join('');
  $('#tasof').closest('label').hidden = RECS.length < 2;
  $('#timeline').hidden = false;
  ro.observe($('#timeline')); ro.observe($('.mapnote')); readLayout();
  syncTimeline();
}
function syncTimeline() {
  tl.slider.value = dayIndex(state.date);
  const late = LOG.dayOf(state.date) - LOG.dayOf(RECS.length ? RECS[RECS.length - 1].slice(0, 10) : DDEF);
  $('#twd').textContent = new Date(state.date + 'T12:00:00Z').toUTCString().slice(0, 3) + ' ';
  $('#tdate').textContent = dmy(state.date);
  const note = $('#tnote');
  note.textContent = state.date === DDEF ? 'day of the latest report' : late > 0 ? `${late} day${late > 1 ? 's' : ''} after the latest report: positions go stale` : '';
  note.classList.toggle('late', late > 0);
  $('#tlatest').hidden = state.date === DDEF;
  tl.slider.setAttribute('aria-valuetext', dmy(state.date));
  const as = $('#tasof'); as.value = state.asOf || ''; as.classList.toggle('old', !!state.asOf);
}
// A ship open in the inspector moves with the date: keep whatever holds it (group, port, its own marker) selected.
function followShip() {
  if (!state.ship) return;
  const ctx = V.where[state.ship] || 'u';
  if (ctx === state.sel || (ctx[0] === 'p' && state.sel && state.sel[0] === 'p' && state.portSet && state.portSet.includes(ctx.slice(2)))) return;
  state.sel = ctx; state.portSet = ctx[0] === 'p' ? portsNear(ctx.slice(2)) : null;
}
function redrawMap() { tl.raf = 0; V = buildView(); followShip(); drawTracks(); renderStats(); if (state.q) searchHits = search(); layoutOverlay(); }
function redrawPanels() { clearTimeout(tl.slow); renderList(); renderTheater(); renderInspector(true); setHash(); }
function setDate(d) {
  d = clampDate(d);
  if (d === state.date) return;
  state.date = d; syncTimeline(); hideTip();
  if (!tl.raf) tl.raf = requestAnimationFrame(redrawMap);
  clearTimeout(tl.slow); tl.slow = setTimeout(redrawPanels, 160);
}
tl.slider.addEventListener('input', () => setDate(LOG.isoOf(LOG.dayOf(DMIN) + +tl.slider.value)));
tl.slider.addEventListener('change', () => { if (tl.raf) { cancelAnimationFrame(tl.raf); redrawMap(); } redrawPanels(); });
document.querySelectorAll('.tstep').forEach(b => b.addEventListener('click', () => setDate(LOG.isoOf(LOG.dayOf(state.date) + +b.dataset.step))));
$('#tlatest').addEventListener('click', () => setDate(DDEF));
// An earlier recording shows what the log said then: claims later corrected or retracted come back.
$('#tasof').addEventListener('change', e => {
  state.asOf = e.target.value || null;
  V = buildView(); followShip();
  syncTimeline(); renderAll(); setHash();
});

/* ---------------- init ---------------- */
// The coastline draws at once; markers, list and inspector once the log has loaded.
syncControls(); setupProjection(); drawWorld(); layoutOverlay();
function renderAll() { syncTimeline(); drawTracks(); renderStats(); renderTheater(); renderList(); layoutOverlay(); renderInspector(); }
loadLog().then(() => {
  const tok = fromHash();
  V = buildView(); selectFromToken(tok);
  renderStats(); setupTimeline(); // the map note and the timeline take their size before labels avoid them
  renderAll(); setHash(); // normalise aliases and stale hulls
  if (state.sel) setTimeout(() => flyToKey(state.sel), 200);
  addEventListener('hashchange', () => {
    if (location.hash.slice(1) === hashString()) return;
    const tok = fromHash();
    V = buildView();
    selectFromToken(tok); setHash(); closePop();
    renderAll(); if (state.sel) flyToKey(state.sel);
  });
}).catch(err => {
  console.error(err);
  $('#list').innerHTML = `<div class="empty" style="margin:12px 6px">Couldn't load the fleet log (${esc(err.message)}). The page reads data/log/ with fetch, so it has to be served over HTTP, for example with <code>python3 -m http.server</code>: opening index.html from disk doesn't work.</div>`;
});
})();
