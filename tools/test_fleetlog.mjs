#!/usr/bin/env node
// Tests for the fleet log resolver (js/fleetlog.js) against the migrated v1 data.
//   node tools/test_fleetlog.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG = path.join(ROOT, 'data', 'log');
const FleetLog = createRequire(import.meta.url)(path.join(ROOT, 'js', 'fleetlog.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(LOG, f), 'utf8'));
const events = fs.readFileSync(path.join(LOG, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const data = { ships: read('ships.json'), places: read('places.json'), groups: read('groups.json') };
const L = FleetLog.create({ ...data, events });
const A = '2026-11-11T09:14'; // initial import, before the fact-check

test('log validates', () => {
  assert.deepEqual(L.validate(read('sources.json')), []);
});

test('validate catches bad events', () => {
  const bad = [
    { id: 'x1', rec: '2026-12-01', type: 'fix', ship: 'DDG-71', at: '2026-12-01', place: 'atlantis', basis: 'reported' },
    { id: 'x2', rec: '2026-12-01', type: 'fix', ship: 'DDG-9999', at: '2026-13-01', place: 'norfolk' },
    { id: 'x3', rec: '2026-11-01', type: 'retract', replaces: ['nope'] },
    { id: 'x3', rec: '2026-12-02', type: 'status', group: 'tr', at: '2026-12-01', status: 'sunbathing' },
    { id: 'x5', rec: '2026-12-02', type: 'member', ship: 'CG-65', in: 'no-such-group', at: '2026-12-01' },
  ];
  const errs = FleetLog.create({ ...data, events: bad }).validate();
  const has = s => assert.ok(errs.some(e => e.includes(s)), `expected an error mentioning "${s}" in:\n${errs.join('\n')}`);
  has('unknown place atlantis'); has('not in roster'); has('bad at'); has('earlier than the line before');
  has('replaces nope'); has('duplicate id'); has('unknown status'); has('member needs');
});

test('beliefs: as of the initial import, none of the fact-check is visible', () => {
  const b = L.beliefs(A);
  assert.ok(b.every(e => e.rec <= A));
  assert.ok(b.some(e => e.type === 'member' && e.ship === 'DDG-120' && e.in === 'tr'), 'Levin in TR was believed');
});

test('beliefs: replaced and retracted events drop out of the latest view', () => {
  const ids = new Set(L.beliefs().map(e => e.id));
  for (const e of events) for (const r of e.replaces || []) assert.ok(!ids.has(r), `${r} should be gone`);
  assert.ok(![...ids].some(id => events.find(e => e.id === id).type === 'retract'));
});

test('a date-only "as of" includes everything recorded that day', () => {
  assert.equal(L.beliefs('2026-11-11').length, L.beliefs('2026-11-11T11:24').length);
  assert.ok(L.beliefs('2026-11-11').length > L.beliefs(A).length);
  assert.equal(L.beliefs('2026-11-10').length, 0);
});

test('6 Nov: fact-checked membership', () => {
  const s = L.stateAt('2026-11-06').ships;
  assert.equal(s['CVN-71'].group, 'tr');
  assert.equal(s['DDG-71'].group, 'gw');
  assert.equal(s['CG-62'].group, null, 'Robert Smalls left GW in August');
  assert.equal(s['DDG-120'].group, null, 'Levin was never with TR');
  assert.equal(s['DDG-65'].group, null, 'Benfold never followed GW west');
  assert.deepEqual(L.stateAt('2026-11-06').groups.gw.members.sort(), ['CVN-73', 'DDG-71', 'DDG-86']);
});

test('6 Nov as believed before the fact-check', () => {
  const s = L.stateAt('2026-11-06', { asOf: A }).ships;
  assert.equal(s['CG-62'].group, 'gw');
  assert.equal(s['CG-62'].groupConf, 'confirmed');
  assert.equal(s['DDG-120'].group, 'tr');
  assert.equal(s['DDG-71'].group, 'ghwb');
  assert.equal(s['DDG-87'].home, 'norfolk', 'the wrong home port the fact-check retracted');
  assert.equal(L.stateAt('2026-11-06').ships['DDG-87'].home, 'mayport', 'falls back to the NVR');
});

test('positions on 6 Nov', () => {
  const s = L.stateAt('2026-11-06').ships;
  assert.deepEqual([s['CVN-71'].pos.kind, s['CVN-71'].pos.place], ['at', 'singapore']);
  assert.equal(s['DDG-73'].pos.place, 'singapore', 'escorts inherit the group position');
  assert.equal(s['LHD-8'].pos.place, 'yokosuka');
  assert.equal(s['CVN-75'].status, 'maint');
  // Boxer: last seen in the Indian Ocean on 2 Nov as believed on 11 Nov; later reports put it there on 9 Nov
  // too, so now 6 Nov falls between two sightings at the same place.
  const then = L.stateAt('2026-11-06', { asOf: '2026-11-11' }).ships['LHD-4'].pos;
  assert.deepEqual([then.kind, then.place], ['stale', 'indian-ocean']);
  assert.deepEqual([s['LHD-4'].pos.kind, s['LHD-4'].pos.place, s['LHD-4'].pos.inferred], ['at', 'indian-ocean', true]);
});

test('stays, transits and port visits along TR’s route', () => {
  const at = d => L.stateAt(d).ships['CVN-71'].pos;
  assert.equal(at('2026-10-17').place, 'yokosuka', 'inside the 16–19 Oct port visit');
  assert.equal(at('2026-10-25').place, 'japan-pacific', 'Keen Sword 27');
  const mid = at('2026-10-05');
  assert.equal(mid.kind, 'transit');
  assert.deepEqual([mid.from, mid.to], ['san-diego', 'yokosuka']);
  // Drawn west across the Pacific through the "Pacific transit" point, not east across the Atlantic.
  assert.ok(mid.ll[0] <= -117.2 || mid.ll[0] >= 139.67, `lon ${mid.ll[0]} should be in the Pacific`);
  assert.ok(mid.ll[0] >= -180 && mid.ll[0] <= 180);
});

test('crossing the date line keeps longitude in range', () => {
  for (const d of ['2026-10-01', '2026-10-08', '2026-10-12', '2026-10-14', '2026-10-15']) {
    const p = L.stateAt(d).ships['CVN-71'].pos;
    assert.ok(p.ll[0] >= -180 && p.ll[0] <= 180, `${d}: lon ${p.ll[0]}`);
  }
});

test('a long stay that starts before a short fix still counts as "last seen"', () => {
  // Bush: Indian Ocean 23 Apr, then Arabian Sea Apr–Sep. Mason left the group later.
  const m = L.stateAt('2026-11-06').ships['DDG-87'];
  assert.equal(m.pos.place, 'arabian-sea');
  assert.equal(m.status, 'deployed', 'still deployed after leaving the group');
});

test('membership inside its window is marked uncertain', () => {
  const r = L.stateAt('2026-10-20').ships['DDG-71'];
  assert.equal(r.group, 'gw');
  assert.equal(r.groupUncertain, true);
  assert.equal(L.stateAt('2026-11-06').ships['DDG-71'].groupUncertain, false);
});

test('ships with no events sit at their NVR home port, marked assumed', () => {
  const s = L.stateAt('2026-11-06').ships;
  const quiet = Object.entries(s).filter(([h]) => !events.some(e => e.ship === h));
  const named = new Set(events.flatMap(e => (e.ship ? [e.ship] : [])));
  assert.equal(quiet.length + named.size, Object.keys(data.ships.ships).length);
  assert.ok(quiet.length > 150, 'most of the roster has no events');
  for (const [h, x] of quiet) {
    const nvr = data.ships.ships[h].homeport;
    assert.equal(x.pos.kind, nvr ? 'assumed' : 'unknown', h);
  }
});

test('forecasts never move ships; they are listed separately', () => {
  // As believed on 11 Nov, Lincoln's move to Bremerton was only forecast, so on 31 Dec its home port was still
  // San Diego, and TR was "last seen" in Singapore rather than moved to its forecast arrival.
  const R = '2026-11-11';
  assert.equal(L.stateAt('2026-12-31', { asOf: R }).ships['CVN-72'].home, 'san-diego');
  assert.equal(L.stateAt('2026-11-20', { asOf: R }).ships['CVN-71'].pos.place, 'singapore', 'TR is "last seen" in Singapore, not moved to the forecast');
  assert.equal(L.stateAt('2026-11-20', { asOf: R }).ships['CVN-71'].pos.kind, 'stale');
  const f = L.forecasts(R).map(e => `${e.ship || e.group}:${e.type}`).sort();
  assert.deepEqual(f, ['CVN-68:status', 'CVN-72:home', 'CVN-78:status', 'makin:fix', 'tr:fix']);
  // Later recordings add forecasts but never positions from them: a forecast's place is never a ship's position.
  const fc = new Set(L.forecasts().map(e => e.id));
  for (const d of ['2026-12-17', '2027-02-01', '2027-05-01'])
    for (const s of Object.values(L.stateAt(d).ships)) assert.ok((s.pos.ev || []).every(e => !fc.has(e.id)), d);
});

test('before anything is on record, ships are assumed at home', () => {
  const s = L.stateAt('2026-01-15').ships;
  assert.equal(s['CVN-71'].pos.kind, 'assumed');
  assert.equal(s['CVN-71'].group, null);
  assert.equal(s['DDG-65'].home, 'everett', 'Benfold moved to Everett in Nov 2025');
});

test('stateAt gives the same answer every time it is asked (the index is cached per recording)', () => {
  // Latest, a recording, a date-only as-of, before anything, and a time between the two recordings.
  for (const asOf of [undefined, A, '2026-11-11', '2026-11-10', '2026-11-11T10:00'])
    for (const d of ['2026-04-05', '2026-10-05', '2026-11-06']) {
      const first = L.stateAt(d, { asOf });
      assert.deepEqual(L.stateAt(d, { asOf }), first, `${d} as of ${asOf}`);
      assert.deepEqual(FleetLog.create({ ...data, events }).stateAt(d, { asOf }), first, `${d} as of ${asOf}, fresh log`);
    }
  assert.deepEqual(L.stateAt('2026-11-06', { asOf: '2026-11-11T10:00' }).ships['DDG-120'], L.stateAt('2026-11-06', { asOf: A }).ships['DDG-120']);
  assert.deepEqual(L.recordings().slice(0, 2), ['2026-11-11T09:14', '2026-11-11T11:24']);
});

test('runs in a browser as a plain script', () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'fleetlog.js'), 'utf8'), ctx);
  assert.equal(typeof ctx.window.FleetLog.create, 'function');
  const B = ctx.window.FleetLog.create({ ...data, events });
  assert.equal(B.stateAt('2026-11-06').ships['CVN-71'].pos.place, 'singapore');
  assert.equal(B.stateAt('2026-10-05').ships['CVN-71'].pos.kind, 'transit');
  assert.equal(JSON.stringify(B.routeBetween('norfolk', 'rota')), JSON.stringify(L.routeBetween('norfolk', 'rota')));
});

// ---- sea routes ----
// Spherical helpers written independently of the resolver's own (haversine and cross-track formulas). km.
const RAD = Math.PI / 180, R = 6371;
const hav = (a, b) => 2 * R * Math.asin(Math.sqrt(Math.sin((b[1] - a[1]) * RAD / 2) ** 2 +
  Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2));
const brg = (a, b) => Math.atan2(Math.sin((b[0] - a[0]) * RAD) * Math.cos(b[1] * RAD),
  Math.cos(a[1] * RAD) * Math.sin(b[1] * RAD) - Math.sin(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.cos((b[0] - a[0]) * RAD));
// Distance from p to the great-circle arc a–b, and how far along the arc its foot is.
function toArc(p, a, b) {
  const d12 = hav(a, b), d13 = hav(a, p) / R;
  if (d12 < 1e-6) return { off: hav(a, p), along: 0 };
  const dt = brg(a, p) - brg(a, b), xt = Math.asin(Math.sin(d13) * Math.sin(dt));
  const along = Math.sign(Math.cos(dt)) * Math.acos(Math.min(1, Math.cos(d13) / Math.cos(xt))) * R;
  if (along < 0) return { off: hav(a, p), along: 0 };
  if (along > d12) return { off: hav(b, p), along: d12 };
  return { off: Math.abs(xt) * R, along };
}
const lengthOf = r => r.slice(1).reduce((s, p, i) => s + hav(r[i], p), 0);
// Closest approach of p to the route, and the distance along the route to there.
function onRoute(r, p) {
  let best = { off: Infinity, along: 0 }, done = 0;
  for (let i = 0; i < r.length - 1; i++) {
    const x = toArc(p, r[i], r[i + 1]);
    if (x.off < best.off) best = { off: x.off, along: done + x.along };
    done += hav(r[i], r[i + 1]);
  }
  return best;
}
const passes = (r, ll, km) => onRoute(r, ll).off <= km;
// Chokepoints, where they are (not where the waypoints are), and how close a route through them comes.
const STRAIT = {
  malacca: [[100.98, 2.9], 50], singapore: [[104.0, 1.2], 25], hormuz: [[56.4, 26.5], 40], babElMandeb: [[43.4, 12.6], 30],
  suez: [[32.3, 30.6], 25], gibraltar: [[-5.6, 35.95], 20], panama: [[-79.7, 9.1], 25], juanDeFuca: [[-124.0, 48.35], 20],
  goodHope: [[18.5, -34.36], 300],
};
const through = (r, ...names) => names.every(n => passes(r, ...STRAIT[n]));

test('routeBetween: from one place to the other, cached, read-only', () => {
  const r = L.routeBetween('norfolk', 'rota');
  assert.deepEqual(r[0], data.places.places.norfolk.ll);
  assert.deepEqual(r.at(-1), data.places.places.rota.ll);
  assert.equal(L.routeBetween('norfolk', 'rota'), r, 'the same array on the second call');
  assert.deepEqual(L.routeBetween('rota', 'norfolk'), r.slice().reverse(), 'backwards is the same route reversed');
  assert.throws(() => r.push([0, 0]), TypeError);
  assert.deepEqual(L.routeBetween('rota', 'rota'), [data.places.places.rota.ll]);
  assert.equal(L.routeBetween('rota', 'atlantis'), null);
  for (const p of r) assert.ok(p[0] >= -180 && p[0] <= 180 && p[1] >= -90 && p[1] <= 90);
});

test('routes go through the chokepoints, not over land', () => {
  const sdBah = L.routeBetween('san-diego', 'bahrain');
  assert.ok(through(sdBah, 'singapore', 'malacca', 'hormuz'), 'San Diego → Bahrain: Singapore, Malacca, Hormuz');
  assert.ok(!through(sdBah, 'suez') && !through(sdBah, 'panama'));
  const norBah = L.routeBetween('norfolk', 'bahrain');
  assert.ok(through(norBah, 'gibraltar', 'suez', 'babElMandeb', 'hormuz'), 'Norfolk → Bahrain: Gibraltar, Suez, Bab-el-Mandeb, Hormuz');
  assert.ok(!through(norBah, 'goodHope'));
  assert.ok(through(L.routeBetween('san-diego', 'norfolk'), 'panama'), 'San Diego → Norfolk: Panama');
  assert.ok(through(L.routeBetween('bremerton', 'west-med'), 'juanDeFuca', 'panama', 'gibraltar'));
  assert.ok(!through(L.routeBetween('bremerton', 'rota'), 'gibraltar'), 'Rota is outside the Strait');
  assert.ok(through(L.routeBetween('norfolk', 'off-southern-africa'), 'goodHope'));
  // No shortcut across the Isthmus of Panama, the Arabian Peninsula or Africa: much longer than the straight line.
  assert.ok(lengthOf(L.routeBetween('bahrain', 'red-sea')) > 1.5 * hav(data.places.places.bahrain.ll, data.places.places['red-sea'].ll));
});

test('every pair of places has a route, and the lanes are all joined up', () => {
  const ids = Object.keys(data.places.places);
  for (const a of ids) for (const b of ids) {
    const r = L.routeBetween(a, b);
    assert.ok(a === b ? r.length === 1 : r.length >= 2, `${a} → ${b}`);
  }
  const { waypoints, lanes } = FleetLog.lanes();
  const next = waypoints.map(() => []);
  for (const [i, j] of lanes) next[i].push(j), next[j].push(i);
  const seen = new Set([0]), todo = [0];
  while (todo.length) for (const v of next[todo.pop()]) if (!seen.has(v)) seen.add(v), todo.push(v);
  assert.equal(seen.size, waypoints.length);
});

// Every transit position in the log, as believed now and at each recording.
const transits = [];
for (const asOf of [...L.recordings(), null])
  for (let d = L.dayOf('2026-03-01'); d <= L.dayOf('2026-12-31'); d++)
    for (const [hull, s] of Object.entries(L.stateAt(L.isoOf(d), { asOf }).ships))
      if (s.pos.kind === 'transit') transits.push({ hull, day: d, asOf, pos: s.pos });

test('a ship in transit sits on its route, at its progress along it', () => {
  assert.ok(transits.length > 100);
  for (const { hull, day, pos } of transits) {
    const where = `${hull} ${L.isoOf(day)}`;
    assert.deepEqual(pos.route[0], data.places.places[pos.from].ll, where);
    assert.deepEqual(pos.route.at(-1), data.places.places[pos.to].ll, where);
    assert.ok(pos.progress >= 0 && pos.progress <= 1, where);
    const at = onRoute(pos.route, pos.ll);
    assert.ok(at.off < 0.5, `${where}: ${at.off.toFixed(2)} km off its route`);
    assert.ok(Math.abs(at.along - pos.progress * lengthOf(pos.route)) < 1, `${where}: progress`);
  }
});

test('along great circles, not straight lines in lon/lat', () => {
  // TR crossing the western Pacific: the marker is on the great circle, which bows north of the lon/lat line.
  const p = L.stateAt('2026-10-12').ships['CVN-71'].pos, r = p.route, { off, along } = onRoute(r, p.ll);
  let i = 0, done = 0;
  while (done + hav(r[i], r[i + 1]) < along) done += hav(r[i], r[i + 1]), i++;
  const [a, b] = [r[i], r[i + 1]], f = (along - done) / hav(a, b);
  const lonB = b[0] - a[0] > 180 ? b[0] - 360 : a[0] - b[0] > 180 ? b[0] + 360 : b[0];
  const flat = [a[0] + (lonB - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  assert.ok(hav(a, b) > 2000, 'a long leg');
  assert.ok(off < 0.5);
  assert.ok(p.ll[1] > flat[1] + 1, `${p.ll} should be well north of the lon/lat line at ${flat}`);
});

test('via points are time anchors; between anchors the ship moves at a constant speed', () => {
  const tr = d => L.stateAt(d).ships['CVN-71'].pos;
  const route = tr('2026-10-01').route, total = lengthOf(route);
  const via = onRoute(route, [-150, 28]);
  assert.ok(via.off < 1e-6, 'the route goes through the via point');
  // The via is dated 27 Sep–16 Oct, so it anchors the track at 6 Oct 12:00.
  const s = d => tr(d).progress * total;
  assert.ok(s('2026-10-06') < via.along && s('2026-10-07') > via.along);
  const steps = ['2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03'].map(s);
  for (let k = 1; k < steps.length - 1; k++)
    assert.ok(Math.abs((steps[k + 1] - steps[k]) - (steps[k] - steps[k - 1])) < 0.5, 'same distance each day');
  // San Diego to the via point heads west-south-west, not up the coast first.
  const toVia = route.slice(0, route.findIndex(q => q[0] === -150 && q[1] === 28) + 1);
  assert.ok(toVia.every(q => q[1] < 36), JSON.stringify(toVia));
  // Bush's South Atlantic via point is on its route too.
  const bush = L.stateAt('2026-04-05').ships['CVN-77'].pos;
  assert.equal(bush.kind, 'transit');
  assert.ok(onRoute(bush.route, [-20, 0]).off < 1e-6);
  assert.ok(through(bush.route, 'goodHope') || bush.to === 'off-southern-africa');
});

test('a transit route is the same array from day to day', () => {
  assert.equal(L.stateAt('2026-10-02').ships['CVN-71'].pos.route, L.stateAt('2026-10-03').ships['CVN-71'].pos.route);
  const gw = L.stateAt('2026-06-01').ships['CVN-73'].pos;
  assert.equal(gw.kind, 'transit');
  assert.equal(gw.route, L.routeBetween(gw.from, gw.to, { type: 'CVN' }), 'no via points: the same array routeBetween gives');
});

// ---- ship types: carriers can't use the Panama Canal ----
STRAIT.capeHorn = [[-67.27, -55.98], 150];

test('routeBetween with a ship type: a carrier goes round Cape Horn, a destroyer through Panama', () => {
  const cvn = L.routeBetween('san-diego', 'norfolk', { type: 'CVN' });
  assert.ok(through(cvn, 'capeHorn'), 'CVN San Diego → Norfolk rounds Cape Horn');
  assert.ok(!through(cvn, 'panama') && !through(cvn, 'suez') && !through(cvn, 'goodHope'));
  const ddg = L.routeBetween('san-diego', 'norfolk', { type: 'DDG' });
  assert.ok(through(ddg, 'panama') && !through(ddg, 'capeHorn'), 'DDG San Diego → Norfolk goes through Panama');
  assert.equal(ddg, L.routeBetween('san-diego', 'norfolk'), 'two arguments: all canals open, as before');
  assert.equal(L.routeBetween('san-diego', 'norfolk', {}), ddg);
  assert.equal(L.routeBetween('san-diego', 'norfolk', { type: 'CVN' }), cvn, 'cached per type');
  assert.deepEqual(L.routeBetween('norfolk', 'san-diego', { type: 'CVN' }), cvn.slice().reverse());
  // West Coast carriers to the Mediterranean or the Middle East: no Panama either way.
  for (const [a, b] of [['bremerton', 'norfolk'], ['bremerton', 'west-med'], ['san-diego', 'arabian-sea'], ['pearl-harbor', 'caribbean']])
    assert.ok(!through(L.routeBetween(a, b, { type: 'CVN' }), 'panama'), `CVN ${a} → ${b}`);
  // Where Panama isn't on the way, a carrier's route is the same as anyone's.
  assert.deepEqual(L.routeBetween('san-diego', 'bahrain', { type: 'CVN' }), L.routeBetween('san-diego', 'bahrain'));
});

test('a strike group sails the route its carrier can take; escorts on their own may use Panama', () => {
  // A made-up east-coast move: the TR CSG from San Diego to Norfolk, and Benfold alone the same days.
  const rec = '2027-03-01';
  const ev = (id, e) => ({ id: `x${id}`, rec, basis: 'reported', ...e });
  const log = FleetLog.create({ ...data, events: [
    ev(1, { type: 'member', ship: 'CVN-71', in: 'tr', at: '2027-01-01' }),
    ev(2, { type: 'member', ship: 'DDG-73', in: 'tr', at: '2027-01-01' }),
    ev(3, { type: 'fix', group: 'tr', place: 'san-diego', at: '2027-01-05' }),
    ev(4, { type: 'fix', group: 'tr', place: 'norfolk', at: '2027-02-25' }),
    ev(5, { type: 'fix', ship: 'DDG-65', place: 'san-diego', at: '2027-01-05' }),
    ev(6, { type: 'fix', ship: 'DDG-65', place: 'norfolk', at: '2027-02-25' }),
  ] });
  const s = log.stateAt('2027-01-25');
  const cvn = s.ships['CVN-71'].pos, ddg = s.ships['DDG-73'].pos, alone = s.ships['DDG-65'].pos;
  assert.deepEqual([cvn.kind, ddg.kind, alone.kind], ['transit', 'transit', 'transit']);
  assert.equal(ddg.route, cvn.route, 'the escort has the same route array as its carrier');
  assert.equal(s.groups.tr.pos.route, cvn.route, "the group's position carries it too");
  assert.deepEqual(ddg.ll, cvn.ll);
  assert.ok(through(cvn.route, 'capeHorn') && !through(cvn.route, 'panama'));
  assert.ok(through(alone.route, 'panama'), 'a destroyer sailing alone takes the canal');
  // Membership on the day counts: with the carrier gone from the group, the escort may use Panama.
  const split = FleetLog.create({ ...data, events: [...log.events,
    ev(7, { type: 'member', ship: 'CVN-71', in: null, at: '2027-01-03' })] }).stateAt('2027-01-25');
  assert.ok(through(split.ships['DDG-73'].pos.route, 'panama'));
});
