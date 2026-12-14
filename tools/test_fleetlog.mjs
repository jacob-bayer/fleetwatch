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
  assert.equal(L.beliefs('2026-11-11').length, L.beliefs().length);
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
  assert.equal(s['LHD-4'].pos.kind, 'stale');
  assert.equal(s['LHD-4'].pos.place, 'indian-ocean');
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
  assert.equal(quiet.length, 259);
  for (const [h, x] of quiet) {
    const nvr = data.ships.ships[h].homeport;
    assert.equal(x.pos.kind, nvr ? 'assumed' : 'unknown', h);
  }
});

test('forecasts never move ships; they are listed separately', () => {
  // Lincoln's move to Bremerton is only forecast, so on 31 Dec its home port is still San Diego.
  assert.equal(L.stateAt('2026-12-31').ships['CVN-72'].home, 'san-diego');
  assert.equal(L.stateAt('2026-11-20').ships['CVN-71'].pos.place, 'singapore', 'TR is "last seen" in Singapore, not moved to the forecast');
  assert.equal(L.stateAt('2026-11-20').ships['CVN-71'].pos.kind, 'stale');
  const f = L.forecasts().map(e => `${e.ship || e.group}:${e.type}`).sort();
  assert.deepEqual(f, ['CVN-68:status', 'CVN-72:home', 'CVN-78:status', 'makin:fix', 'tr:fix']);
});

test('before anything is on record, ships are assumed at home', () => {
  const s = L.stateAt('2026-01-15').ships;
  assert.equal(s['CVN-71'].pos.kind, 'assumed');
  assert.equal(s['CVN-71'].group, null);
  assert.equal(s['DDG-65'].home, 'everett', 'Benfold moved to Everett in Nov 2025');
});

test('runs in a browser as a plain script', () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'fleetlog.js'), 'utf8'), ctx);
  assert.equal(typeof ctx.window.FleetLog.create, 'function');
  const B = ctx.window.FleetLog.create({ ...data, events });
  assert.equal(B.stateAt('2026-11-06').ships['CVN-71'].pos.place, 'singapore');
});
