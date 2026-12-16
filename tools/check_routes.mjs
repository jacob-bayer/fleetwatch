#!/usr/bin/env node
// Land check for the sea lanes in js/fleetlog.js, against the 1:50m coastline the map draws (data/geo/land-50m.js).
// Needs d3-geo and topojson-client from node_modules (js/fleetlog.js itself has no dependencies).
//
//   node tools/check_routes.mjs                 check waypoints, lanes, the route between every pair of places, and
//                                               every transit in the log; exits 1 if any of them crosses land
//   node tools/check_routes.mjs --svg F.svg     also draw routes from home ports to deployment areas
//   node tools/check_routes.mjs --lanes [--eps E] [--max-km K]
//                                               rebuild the lanes in js/fleetlog.js from the waypoints: every pair
//                                               of waypoints in sight of each other over water, thinned so that a
//                                               route through the kept lanes is at most (1+E) times the direct one
//                                               (default E 0.02, K 9000). Canal and river lanes (~) are kept as is.
//
// Samples every route each STEP_KM along great circles. A port's point sits on land, so samples within its
// radius r are ignored; sea areas and via points get no such allowance.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as d3 from 'd3-geo';
import { feature } from 'topojson-client';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG = path.join(ROOT, 'data', 'log');
const FLEETLOG = path.join(ROOT, 'js', 'fleetlog.js');
const FleetLog = createRequire(import.meta.url)(FLEETLOG);
const read = f => JSON.parse(fs.readFileSync(path.join(LOG, f), 'utf8'));
const events = fs.readFileSync(path.join(LOG, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const L = FleetLog.create({ ships: read('ships.json'), places: read('places.json'), groups: read('groups.json'), events });
const places = L.places;

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i < 0 ? dflt : args[i + 1]; };
const STEP_KM = 1;

// Ports up rivers the 1:50m coastline does not show as water: the link between the port and its waypoint
// crosses "land" there, and that is expected.
const RIVER_PORTS = {
  'portland-or': 'Columbia River: Portland is ~150 km upriver; the lanes follow the river (~)',
  'portsmouth-va': 'Elizabeth River: Norfolk Naval Shipyard is ~12 km up it from Hampton Roads',
  'groton': 'Thames River: the base is ~8 km up it from Long Island Sound',
};

// ---- land: even-odd ray casting over the coastline's edges, bucketed by latitude band ----
function loadLand() {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data', 'geo', 'land-50m.js'), 'utf8') + ';this.T = TOPO_LAND', ctx);
  const land = feature(ctx.T, ctx.T.objects.land);
  const polys = land.features ? land.features.flatMap(f => f.geometry.coordinates) : land.geometry.coordinates;
  // world-atlas rings are spherical and may cross the antimeridian: unwrap each ring's longitudes so it closes in
  // the plane, and add a copy shifted by 360° if it reaches past ±180. Rings around the pole (Antarctica) are
  // skipped: no route goes south of 60°S.
  const rings = [];
  for (const poly of polys) for (const r0 of poly) {
    const ring = [r0[0].slice()];
    for (let i = 1; i < r0.length; i++) {
      let x = r0[i][0];
      const px = ring[i - 1][0];
      while (x - px > 180) x -= 360;
      while (x - px < -180) x += 360;
      ring.push([x, r0[i][1]]);
    }
    if (Math.abs(ring.at(-1)[0] - ring[0][0]) > 1) {
      if (Math.max(...ring.map(p => p[1])) > -60) throw new Error('land: a ring around the pole outside Antarctica');
      continue;
    }
    rings.push(ring);
    const xs = ring.map(p => p[0]);
    if (Math.max(...xs) > 180) rings.push(ring.map(([x, y]) => [x - 360, y]));
    if (Math.min(...xs) < -180) rings.push(ring.map(([x, y]) => [x + 360, y]));
  }
  const BAND = 0.05, bands = Array.from({ length: Math.ceil(180 / BAND) + 1 }, () => []);
  for (const ring of rings)
    for (let i = 0; i < ring.length - 1; i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[i + 1];
      if (y1 === y2) continue;
      const e = [x1, y1, x2, y2];
      for (let b = Math.floor((Math.min(y1, y2) + 90) / BAND); b <= Math.floor((Math.max(y1, y2) + 90) / BAND); b++) bands[b].push(e);
    }
  function isLand([lon, lat]) {
    if (lat < -60) return true;
    let inside = false;
    for (const [x1, y1, x2, y2] of bands[Math.floor((lat + 90) / BAND)])
      if ((y1 > lat) !== (y2 > lat) && x1 + (lat - y1) * (x2 - x1) / (y2 - y1) > lon) inside = !inside;
    return inside;
  }
  return { land, isLand };
}
const { land, isLand } = loadLand();

const km = (a, b) => d3.geoDistance(a, b) * 6371;
const fmt = p => `[${p[0].toFixed(2)}, ${p[1].toFixed(2)}]`;
const pathKm = pts => pts.slice(1).reduce((s, p, i) => s + km(pts[i], p), 0);

// Land samples along the great circle a → b (cached per segment): [{ p, d }] with d = km from a.
const segCache = new Map();
function landOn(a, b) {
  const key = a.join() + '|' + b.join();
  if (segCache.has(key)) return segCache.get(key);
  const d = km(a, b), n = Math.max(1, Math.ceil(d / STEP_KM)), f = d3.geoInterpolate(a, b), out = [];
  for (let i = 1; i < n; i++) { const p = f(i / n); if (isLand(p)) out.push({ p, d: d * i / n }); }
  segCache.set(key, out);
  return out;
}

if (args.includes('--lanes')) { rebuildLanes(); process.exit(0); }

const W = FleetLog.lanes();
const wpAt = new Map(W.waypoints.map((w, i) => [w.ll.join(), i]));
const inlandKey = new Set(W.lanes.filter(l => l[2]).flatMap(([i, j]) => {
  const a = W.waypoints[i].ll.join(), b = W.waypoints[j].ll.join();
  return [a + '|' + b, b + '|' + a];
}));
const exclusion = id => (places[id]?.kind === 'port' ? places[id].r : 0);

// Land on a route from place `fromId` to `toId`: [{ a, b, first, km }] per segment a → b that crosses any. Canal
// and river lanes are skipped, and so is a river port's link to its waypoint (unless `rivers` is false).
function crossings(pts, fromId, toId, rivers = true) {
  const runs = [], last = pts.length - 2;
  for (let k = 0; k <= last; k++) {
    const a = pts[k], b = pts[k + 1];
    if (inlandKey.has(a.join() + '|' + b.join())) continue;
    if (rivers && ((k === 0 && RIVER_PORTS[fromId]) || (k === last && RIVER_PORTS[toId]))) continue;
    const s = landOn(a, b).filter(x => km(x.p, pts[0]) > exclusion(fromId) && km(x.p, pts.at(-1)) > exclusion(toId));
    if (s.length) runs.push({ a, b, first: s[0].p, km: s.length * STEP_KM });
  }
  return runs;
}
const nameOf = p => { const i = wpAt.get(p.join()); return i === undefined ? fmt(p) : W.waypoints[i].id; };

check();

function check() {
  let problems = 0;
  const say = s => console.log(s);

  // 1. Waypoints at sea (those only on canal or river lanes may sit on land).
  const inlandOnly = new Set(W.waypoints.map((_, i) => i).filter(i => {
    const ls = W.lanes.filter(l => l[0] === i || l[1] === i);
    return ls.length && ls.every(l => l[2]);
  }));
  const wet = W.waypoints.filter((w, i) => isLand(w.ll) && !inlandOnly.has(i));
  say(`${W.waypoints.length} waypoints, ${W.lanes.length} lanes (${W.lanes.filter(l => l[2]).length} canal or river)`);
  for (const w of wet) { problems++; say(`  waypoint ${w.id} ${fmt(w.ll)} is on land`); }

  // 2. Lanes at sea.
  let badLanes = 0;
  for (const [i, j, inl] of W.lanes) {
    if (inl) continue;
    const s = landOn(W.waypoints[i].ll, W.waypoints[j].ll);
    if (!s.length) continue;
    badLanes++; problems++;
    say(`  lane ${W.waypoints[i].id} – ${W.waypoints[j].id} crosses land for ~${s.length} km from ${fmt(s[0].p)}`);
  }
  say(`lanes over land: ${badLanes}`);
  // ... and all joined up: every waypoint reachable from the first.
  const next = W.waypoints.map(() => []);
  for (const [i, j] of W.lanes) next[i].push(j), next[j].push(i);
  const reach = new Set([0]), todo = [0];
  while (todo.length) for (const v of next[todo.pop()]) if (!reach.has(v)) reach.add(v), todo.push(v);
  const cut = W.waypoints.filter((_, i) => !reach.has(i)).map(w => w.id);
  if (cut.length) { problems += cut.length; say(`  cut off from the rest: ${cut.join(' ')}`); }

  // 3. A sea area's point at sea (a port's point may be on land: its routes are checked below).
  for (const [id, p] of Object.entries(places)) {
    if (p.kind === 'port' || !isLand(p.ll)) continue;
    problems++; say(`  place ${id} (${p.kind}) is drawn on land at ${fmt(p.ll)}`);
  }

  // 4. Every pair of places: with all canals open, and for each ship type a canal is closed to.
  const ids = Object.keys(places).sort();
  const detours = [];
  for (const type of [undefined, ...new Set(Object.values(W.canals).flatMap(c => c.closedTo))]) {
    let pairs = 0, bad = 0;
    for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
      const a = ids[x], b = ids[y], pts = L.routeBetween(a, b, { type });
      pairs++;
      const runs = crossings(pts, a, b);
      if (runs.length) {
        bad++; problems++;
        say(`  ${type ? type + ' ' : ''}${a} → ${b}: ` +
          runs.map(r => `${nameOf(r.a)}–${nameOf(r.b)} ~${r.km} km on land from ${fmt(r.first)}`).join('; '));
      }
      const shut = new Set(W.lanes.filter(l => l[3] && W.canals[l[3]].closedTo.includes(type))
        .flatMap(([i, j]) => { const u = W.waypoints[i].ll.join(), v = W.waypoints[j].ll.join(); return [u + '|' + v, v + '|' + u]; }));
      if (pts.some((p, k) => k && shut.has(pts[k - 1].join() + '|' + p.join()))) {
        bad++; problems++; say(`  ${type} ${a} → ${b}: goes through a canal closed to ${type}`);
      }
      if (type) continue;
      const direct = [places[a].ll, places[b].ll], dk = km(...direct);
      if (!crossings(direct, a, b, false).length) detours.push({ a, b, ratio: pathKm(pts) / dk, extra: pathKm(pts) - dk });
    }
    say(`routes between ${ids.length} places${type ? ` for a ${type}` : ''}: ${pairs} pairs, ${bad} cross land or a closed canal`);
  }

  // 5. Every transit in the log, as believed at each recording and now.
  const seen = new Set();
  let legs = 0, badLegs = 0;
  const days = events.flatMap(e => [e.at, e.until].filter(Boolean).flatMap(a => [].concat(a))).map(L.dayOf);
  for (const asOf of [...L.recordings(), null])
    for (let d = Math.min(...days); d <= Math.max(...days); d++)
      for (const s of Object.values(L.stateAt(L.isoOf(d), { asOf }).ships)) {
        const p = s.pos;
        if (p.kind !== 'transit' || seen.has(p.route)) continue;
        seen.add(p.route); legs++;
        const runs = crossings(p.route, p.from, p.to);
        if (!runs.length) continue;
        badLegs++; problems++;
        say(`  transit ${p.from} → ${p.to}: ` + runs.map(r => `${nameOf(r.a)}–${nameOf(r.b)} ~${r.km} km on land`).join('; '));
      }
  say(`transits in the log: ${legs} distinct routes, ${badLegs} cross land`);

  // 6. Exceptions, and how much longer routes are than a direct great circle where that one is at sea.
  say('\nExpected crossings (not counted):');
  for (const [i, j, , canal] of W.lanes.filter(l => l[2]))
    say(`  lane ${W.waypoints[i].id} ~ ${W.waypoints[j].id} (canal or river${canal ? `; ${canal}, closed to ${W.canals[canal].closedTo.join(', ')}` : ''})`);
  for (const [id, why] of Object.entries(RIVER_PORTS)) say(`  ${id}: ${why}`);
  detours.sort((p, q) => q.ratio - p.ratio);
  const share = (lo, hi) => detours.filter(d => d.ratio >= 1 + lo && d.ratio < 1 + hi).length;
  say(`\nPairs whose direct great circle is at sea: ${detours.length}. Route longer than direct by`);
  say(`  <2%: ${share(-1, 0.02)}, 2–5%: ${share(0.02, 0.05)}, 5–10%: ${share(0.05, 0.1)}, ≥10%: ${share(0.1, Infinity)}`);
  for (const d of detours.filter(d => d.ratio >= 1.1).slice(0, 15))
    say(`  ${d.a} → ${d.b}: +${((d.ratio - 1) * 100).toFixed(0)}% (+${Math.round(d.extra)} km)`);

  const svg = opt('--svg');
  if (svg) {
    const detail = svg.replace(/(\.svg)?$/, '-detail.svg');
    fs.writeFileSync(svg, picture());
    fs.writeFileSync(detail, details());
    say(`\nwrote ${svg} and ${detail}`);
  }
  say(problems ? `\n${problems} problems` : '\nok');
  process.exit(problems ? 1 : 0);
}

// ---- rebuild the lanes: visibility over water, then a greedy (1+eps) spanner ----
function rebuildLanes() {
  const eps = +opt('--eps', 0.02), maxKm = +opt('--max-km', 9000);
  // Read the table itself, so that lanes to waypoints since renamed or removed don't get in the way.
  const src = fs.readFileSync(FLEETLOG, 'utf8');
  const re = /(const WAYPOINTS = `\n)([\s\S]*?)(`;)/;
  if (!re.test(src)) throw new Error('WAYPOINTS table not found in js/fleetlog.js');
  const old = src.match(re)[2].split('\n').filter(l => l.trim());
  const rows = old.filter(l => !l.trim().startsWith('#')).map(l => l.trim().split(/\s+/));
  const wp = rows.map(([id, lon, lat]) => ({ id, ll: [+lon, +lat] })), n = wp.length;
  const at = new Map(wp.map((w, i) => [w.id, i]));
  const inlandLanes = rows.flatMap(([id, , , ...to], i) => to.filter(t => t[0] === '~' && at.has(t.slice(1))).map(t => [i, at.get(t.slice(1))]));
  const clear = (a, b) => {
    const d = km(a, b), f = d3.geoInterpolate(a, b);
    for (const step of [10, STEP_KM]) { const m = Math.ceil(d / step); for (let i = 1; i < m; i++) if (isLand(f(i / m))) return false; }
    return true;
  };
  const cand = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const d = km(wp[i].ll, wp[j].ll);
    if (d <= maxKm && clear(wp[i].ll, wp[j].ll)) cand.push([i, j, d, false]);
  }
  const adj = Array.from({ length: n }, () => []), kept = [];
  const add = e => { adj[e[0]].push([e[1], e[2]]); adj[e[1]].push([e[0], e[2]]); kept.push(e); };
  for (const [i, j] of inlandLanes) add([i, j, km(wp[i].ll, wp[j].ll), true]);
  const within = (s, t, bound) => {
    const dist = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
    dist[s] = 0;
    for (;;) {
      let u = -1, du = Infinity;
      for (let k = 0; k < n; k++) if (!done[k] && dist[k] < du) { du = dist[k]; u = k; }
      if (u < 0 || du > bound) return false;
      if (u === t) return true;
      done[u] = 1;
      for (const [v, w] of adj[u]) if (du + w < dist[v]) dist[v] = du + w;
    }
  };
  cand.sort((a, b) => a[2] - b[2]);
  for (const e of cand) if (!within(e[0], e[1], (1 + eps) * e[2])) add(e);
  // Rewrite the table: each lane once, on the line of whichever end has fewer so far (keeps lines short).
  const out = wp.map(() => []);
  for (const [i, j, , inl] of kept.sort((a, b) => Math.min(a[0], a[1]) - Math.min(b[0], b[1]) || Math.max(a[0], a[1]) - Math.max(b[0], b[1]))) {
    const [x, y] = out[Math.max(i, j)].length < out[Math.min(i, j)].length ? [Math.max(i, j), Math.min(i, j)] : [Math.min(i, j), Math.max(i, j)];
    out[x].push((inl ? '~' : '') + wp[y].id);
  }
  const w = Math.max(...wp.map(x => x.id.length));
  const table = wp.map((x, i) => `${x.id.padEnd(w)} ${String(x.ll[0]).padStart(7)} ${String(x.ll[1]).padStart(6)}  ${out[i].join(' ')}`.trimEnd());
  // Keep the section comments (lines starting with #) where they were.
  const lines = [];
  let k = 0;
  for (const l of old) if (l.trim().startsWith('#')) lines.push(l); else lines.push('  ' + table[k++]);
  fs.writeFileSync(FLEETLOG, src.replace(re, (_, a, __, c) => `${a}${lines.join('\n')}\n${c}`));
  console.log(`${n} waypoints, ${cand.length} pairs in sight of each other, kept ${kept.length} lanes (eps ${eps}, max ${maxKm} km)`);
}

// ---- review pictures (SVG, 1600x900) ----
function svgDoc(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="sans-serif">` +
    `<rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
}
function xy(p) { return p.map(v => v.toFixed(1)); }
function line(gp, coordinates, attrs) { return `<path d="${gp({ type: 'LineString', coordinates })}" fill="none" ${attrs}/>`; }

// World maps: one per home port with its routes to the main deployment areas (any ship but a carrier), the
// transits in the log with their via points, and carriers, which can't use the Panama Canal. Last, Cape Horn at
// 1:50m with the lanes.
function picture() {
  const homes = ['san-diego', 'norfolk', 'yokosuka', 'bahrain', 'pearl-harbor', 'mayport', 'rota', 'bremerton'];
  const areas = ['arabian-sea', 'persian-gulf', 'red-sea', 'east-med', 'west-med', 'south-china-sea', 'philippine-sea',
    'sea-of-japan', 'caribbean', 'norwegian-sea', 'baltic', 'off-southern-africa'];
  const colors = ['#c0392b', '#1f5fa8', '#2e8b3a', '#7d3c98', '#d35400', '#138d90', '#8c564b', '#c2185b'];
  const transits = new Map();
  for (const asOf of [...L.recordings(), null])
    for (let d = L.dayOf('2026-01-01'); d <= L.dayOf('2026-12-31'); d++)
      for (const s of Object.values(L.stateAt(L.isoOf(d), { asOf }).ships)) if (s.pos.kind === 'transit') transits.set(s.pos.route, s.pos);
  const CVN = { type: 'CVN' }, solid = c => `stroke="${c}" stroke-width="1.6"`, dashed = 'stroke="#555" stroke-width="1.2" stroke-dasharray="4 3"';
  const pair = (a, b, opts, attrs) => ({ pts: L.routeBetween(a, b, opts), attrs, ends: [a, b] });
  const panels = [
    ...homes.map((h, k) => ({ title: `From ${places[h].name}`, color: colors[k], home: h, routes: areas.map(a => pair(h, a, {}, solid(colors[k]))) })),
    { title: `Transits in the log (${transits.size} routes; orange: via points)`, color: '#333',
      routes: [...transits.values()].map(p => ({ pts: p.route, attrs: solid('#333'), ends: [p.from, p.to] })),
      extra: events.filter(e => e.type === 'via').map(v => v.ll) },
    { title: 'Carriers changing coasts (dashed: a destroyer)', color: '#b03a2e',
      routes: [pair('san-diego', 'norfolk', CVN, solid('#b03a2e')), pair('bremerton', 'norfolk', CVN, solid('#b03a2e')),
        pair('pearl-harbor', 'mayport', CVN, solid('#b03a2e')), pair('san-diego', 'norfolk', {}, dashed)] },
    { title: 'Carriers: West Coast to the Med and Gulf', color: '#b03a2e',
      routes: [pair('san-diego', 'east-med', CVN, solid('#b03a2e')), pair('bremerton', 'west-med', CVN, solid('#b03a2e')),
        pair('san-diego', 'arabian-sea', CVN, solid('#b03a2e')), pair('bremerton', 'persian-gulf', CVN, solid('#b03a2e'))] },
    { title: 'Carriers round Cape Horn (1:50m; grey: lanes)', color: '#b03a2e', box: [-84, -58.5, -48, -38],
      routes: [pair('san-diego', 'norfolk', CVN, solid('#b03a2e'))] },
  ];
  const PW = 400, PH = 300, parts = [];
  panels.forEach((P, k) => {
    const x0 = (k % 4) * PW, y0 = Math.floor(k / 4) * PH, ext = [[x0 + 4, y0 + 24], [x0 + PW - 4, y0 + PH - 4]];
    const proj = P.box
      ? d3.geoMercator().fitExtent(ext, { type: 'MultiPoint', coordinates: [P.box.slice(0, 2), P.box.slice(2)] }).clipExtent([[x0, y0 + 22], [x0 + PW, y0 + PH]])
      : d3.geoNaturalEarth1().rotate([-20, 0]).fitExtent(ext, { type: 'Sphere' });
    const gp = d3.geoPath(proj);
    const dot = (ll, r, fill) => { const [x, y] = xy(proj(ll)); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#fff"/>`; };
    parts.push(P.box ? `<rect x="${x0}" y="${y0 + 22}" width="${PW}" height="${PH - 22}" fill="#eef4f8" stroke="#bbb"/>`
      : `<path d="${gp({ type: 'Sphere' })}" fill="#eef4f8" stroke="#bbb"/>`);
    parts.push(`<path d="${gp(land)}" fill="#d9d4c7"/>`);
    if (P.box) for (const [i, j] of W.lanes) parts.push(line(gp, [W.waypoints[i].ll, W.waypoints[j].ll], 'stroke="#999" stroke-width="0.8"'));
    for (const r of P.routes) parts.push(line(gp, r.pts, r.attrs));
    if (!P.box) for (const r of P.routes) for (const e of r.ends) parts.push(dot(places[e].ll, 2.5, '#222'));
    for (const ll of P.extra || []) parts.push(dot(ll, 4, '#e67e22'));
    if (P.home) parts.push(dot(places[P.home].ll, 4.5, P.color));
    parts.push(`<text x="${x0 + 8}" y="${y0 + 17}" font-size="14" font-weight="600" fill="${P.color}">${P.title}</text>`);
  });
  return svgDoc(4 * PW, 3 * PH, parts.join(''));
}

// Chokepoints and harbour approaches against the 1:50m coastline: lanes (grey; canals and rivers dashed),
// waypoints, places (red) and the way each place joins the lanes (red).
function details() {
  const regions = [
    ['Puget Sound', [-125.2, 46.9, -121.9, 48.7]], ['Hampton Roads', [-76.6, 36.6, -75.3, 37.4]],
    ['Tokyo Bay', [139.2, 34.4, 140.6, 35.6]], ['Sasebo and Kyushu', [128.5, 30.2, 132, 34.8]],
    ['Singapore and Malacca', [99.5, 0.5, 105.2, 5.5]], ['Strait of Hormuz', [50, 24, 58.8, 28]],
    ['Bab-el-Mandeb', [41.5, 11, 46.5, 15.5]], ['Suez', [31.8, 27.3, 34.5, 31.8]],
    ['Gibraltar and Rota', [-7.5, 35.4, -4.5, 37.0]], ['Panama', [-83.5, 6.3, -78.5, 10.2]],
    ['Danish straits', [9, 54.2, 15.6, 58.4]], ['Sicily and Messina', [11, 36, 16.5, 39.2]],
  ];
  const PW = 400, PH = 300, parts = [];
  const wp = W.waypoints;
  regions.forEach(([title, [a, b, c, d]], k) => {
    const x0 = (k % 4) * PW, y0 = Math.floor(k / 4) * PH;
    const box = { type: 'MultiPoint', coordinates: [[a, b], [c, d]] };
    const proj = d3.geoMercator().fitExtent([[x0 + 4, y0 + 22], [x0 + PW - 4, y0 + PH - 4]], box)
      .clipExtent([[x0, y0 + 18], [x0 + PW, y0 + PH]]);
    const gp = d3.geoPath(proj), inBox = ([x, y]) => x >= a && x <= c && y >= b && y <= d;
    parts.push(`<rect x="${x0}" y="${y0 + 18}" width="${PW}" height="${PH - 18}" fill="#eef4f8" stroke="#bbb"/>`);
    parts.push(`<path d="${gp(land)}" fill="#d9d4c7" stroke="#b5ab94" stroke-width="0.5"/>`);
    for (const [i, j, inl] of W.lanes)
      parts.push(line(gp, [wp[i].ll, wp[j].ll], `stroke="#666" stroke-width="1"${inl ? ' stroke-dasharray="4 3"' : ''}`));
    for (const [id, p] of Object.entries(places)) {
      if (!inBox(p.ll) || wpAt.has(p.ll.join())) continue; // a place on a waypoint has no link of its own
      const firsts = new Set(Object.keys(places).filter(q => q !== id).map(q => L.routeBetween(id, q)[1]?.join()));
      for (const f of firsts) if (f) parts.push(line(gp, [p.ll, f.split(',').map(Number)], 'stroke="#c0392b" stroke-width="1.2"'));
    }
    for (const w of wp) if (inBox(w.ll)) {
      const [x, y] = xy(proj(w.ll));
      parts.push(`<circle cx="${x}" cy="${y}" r="2.2" fill="#333"/><text x="${+x + 3}" y="${+y - 3}" font-size="9" fill="#333">${w.id}</text>`);
    }
    for (const [id, p] of Object.entries(places)) if (inBox(p.ll)) {
      const [x, y] = xy(proj(p.ll));
      parts.push(`<circle cx="${x}" cy="${y}" r="3" fill="#c0392b"/><text x="${+x + 4}" y="${+y + 10}" font-size="10" fill="#c0392b">${id}</text>`);
    }
    parts.push(`<text x="${x0 + 6}" y="${y0 + 14}" font-size="13" font-weight="600">${title}</text>`);
  });
  return svgDoc(4 * PW, 3 * PH, parts.join(''));
}

