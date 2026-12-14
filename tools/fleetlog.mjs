#!/usr/bin/env node
// Command line for the fleet log (data/log/). Uses the same resolver as the page, js/fleetlog.js.
//
//   node tools/fleetlog.mjs check                     validate events.jsonl against the roster, places, groups, sources
//   node tools/fleetlog.mjs state 2026-11-06 [--as-of R] [--all]
//                                                     where every ship was on a date (ships with no events are
//                                                     summarized unless --all)
//   node tools/fleetlog.mjs score R1 [R2] [--on D]    what we believed at R1 against what we believed at R2
//                                                     (default: everything recorded). R = a date or a rec value.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG = path.join(ROOT, 'data', 'log');
const FleetLog = createRequire(import.meta.url)(path.join(ROOT, 'js', 'fleetlog.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(LOG, f), 'utf8'));
const events = fs.readFileSync(path.join(LOG, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).map((l, i) => {
  try { return JSON.parse(l); } catch (e) { throw new Error(`events.jsonl line ${i + 1}: ${e.message}`); }
});
const sources = read('sources.json');
const L = FleetLog.create({ ships: read('ships.json'), places: read('places.json'), groups: read('groups.json'), events });

const args = process.argv.slice(2);
const flag = (name, dflt = null) => { const i = args.indexOf(name); return i < 0 ? dflt : args.splice(i, 2)[1] ?? true; };
const has = name => { const i = args.indexOf(name); return i >= 0 && args.splice(i, 1); };
const cmd = args.shift();

const placeName = id => (id ? L.places[id]?.name || id : '—');
function where(pos) {
  switch (pos.kind) {
    case 'at': return placeName(pos.place) + (pos.inferred ? ' (between two sightings there)' : '');
    case 'transit': return `between ${placeName(pos.from)} and ${placeName(pos.to)}`;
    case 'stale': return `${placeName(pos.place)} (${pos.departed ? 'left' : 'last seen'} ${pos.age} d before)`;
    case 'assumed': return `${placeName(pos.place)} (home port, assumed)`;
    default: return 'unknown';
  }
}
// What a position claims, for comparing two beliefs: the place, or the pair of places it was between.
const placeKey = pos => (pos.kind === 'transit' ? `${pos.from}→${pos.to}` : pos.place || 'unknown');
const km = (a, b) => {
  const r = Math.PI / 180, [x1, y1] = a, [x2, y2] = b;
  const h = Math.sin((y2 - y1) * r / 2) ** 2 + Math.cos(y1 * r) * Math.cos(y2 * r) * Math.sin((x2 - x1) * r / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
};
const pad = (s, n) => String(s).padEnd(n);
const shipName = h => `${h} ${L.ships[h]?.name || ''}`;
// Ships the log says anything about: named in an event, or a member of a group that is.
const subjects = () => [...new Set(events.flatMap(e => (e.ship ? [e.ship] : [])))].sort();

if (cmd === 'check') {
  const errs = L.validate(sources);
  const recs = L.recordings();
  console.log(`${events.length} events, ${recs.length} recordings (${recs[0]} … ${recs.at(-1)}), ${Object.keys(L.ships).length} ships in roster`);
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
  console.log('ok');
} else if (cmd === 'state') {
  const date = args.shift();
  const s = L.stateAt(date, { asOf: flag('--as-of') });
  const all = has('--all');
  const rows = Object.entries(s.ships).filter(([h]) => all || subjects().includes(h));
  console.log(`State on ${date}${s.asOf ? `, as believed on ${s.asOf}` : ''}\n`);
  for (const [h, x] of rows)
    console.log(`${pad(shipName(h), 34)} ${pad(x.group ? x.group + (x.groupUncertain ? '?' : '') : '—', 8)} ${pad(x.status || '—', 9)} ${where(x.pos)}`);
  if (!all) {
    const rest = Object.entries(s.ships).filter(([h]) => !subjects().includes(h));
    const kinds = {};
    for (const [, x] of rest) kinds[x.pos.kind] = (kinds[x.pos.kind] || 0) + 1;
    console.log(`\n${rest.length} other ships have no events: ${Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', ')} (home port from the NVR). --all lists them.`);
  }
} else if (cmd === 'score') {
  const R1 = args.shift(), R2 = args.shift() || null;
  if (!R1) { console.error('usage: score R1 [R2] [--on D]'); process.exit(2); }
  const b1 = L.beliefs(R1);
  const fixDays = b1.filter(e => e.type === 'fix' && e.basis !== 'forecast').map(e => L.mid(e.at));
  const r1Day = L.dayOf(R1.slice(0, 10));
  const on = flag('--on') || L.isoOf(Math.floor(Math.max(...fixDays.filter(d => d <= r1Day))));
  const ships = subjects();

  // 1. One day, ship by ship.
  const s1 = L.stateAt(on, { asOf: R1 }), s2 = L.stateAt(on, { asOf: R2 });
  console.log(`Beliefs recorded by ${R1}, checked against ${R2 ? 'beliefs recorded by ' + R2 : 'everything recorded'}\n`);
  console.log(`On ${on}, ship by ship (only differences):`);
  const byConf = {};
  let diffs = 0;
  for (const h of ships) {
    const a = s1.ships[h], b = s2.ships[h], out = [];
    if (a.group !== b.group) out.push(`group ${a.group || 'none'} → ${b.group || 'none'}`);
    if (a.status !== b.status) out.push(`status ${a.status || 'unknown'} → ${b.status || 'unknown'}`);
    if (a.home !== b.home) out.push(`home ${placeName(a.home)} → ${placeName(b.home)}`);
    if (placeKey(a.pos) !== placeKey(b.pos))
      out.push(`position ${where(a.pos)} → ${where(b.pos)}` + (a.pos.ll && b.pos.ll ? ` (~${km(a.pos.ll, b.pos.ll)} km)` : ''));
    if (a.group) {
      const c = a.groupConf || '?';
      byConf[c] = byConf[c] || { right: 0, wrong: 0 };
      byConf[c][a.group === b.group ? 'right' : 'wrong']++;
    }
    if (out.length) { diffs++; console.log(`  ${pad(shipName(h), 34)} ${out.join('; ')}`); }
  }
  if (!diffs) console.log('  none');

  // 2. Every day from the first event to R1: ship-days that changed.
  // From the first sighting, membership or status on record (home port moves can reach back years).
  const start = Math.min(...events.filter(e => ['fix', 'member', 'status'].includes(e.type) && e.basis !== 'forecast').map(e => L.lo(e.at)));
  const end = L.dayOf(on);
  const tally = { group: 0, status: 0, home: 0, place: 0, total: 0 };
  const dist = [];
  for (let d = start; d <= end; d++) {
    const x1 = L.stateAt(L.isoOf(d), { asOf: R1 }), x2 = L.stateAt(L.isoOf(d), { asOf: R2 });
    for (const h of ships) {
      const a = x1.ships[h], b = x2.ships[h];
      tally.total++;
      if (a.group !== b.group) tally.group++;
      if (a.status !== b.status) tally.status++;
      if (a.home !== b.home) tally.home++;
      if (placeKey(a.pos) !== placeKey(b.pos)) { tally.place++; if (a.pos.ll && b.pos.ll) dist.push(km(a.pos.ll, b.pos.ll)); }
    }
  }
  const pct = n => `${n} (${(100 * n / tally.total).toFixed(1)}%)`;
  console.log(`\n${L.isoOf(start)} to ${on}: ${tally.total} ship-days for ${ships.length} ships. Changed later:`);
  console.log(`  group ${pct(tally.group)}, status ${pct(tally.status)}, home port ${pct(tally.home)}, position ${pct(tally.place)}`);
  if (dist.length) {
    dist.sort((a, b) => a - b);
    console.log(`  position moved: median ~${dist[dist.length >> 1]} km, worst ~${dist.at(-1)} km`);
  }

  // 3. Calibration: group claims on that day, by the confidence we gave them.
  console.log(`\nGroup membership on ${on}, by the confidence we gave it:`);
  for (const [c, n] of Object.entries(byConf)) console.log(`  ${pad(c, 12)} ${n.right} held, ${n.wrong} overturned`);

  // 4. Forecasts held at R1, and what has happened since.
  const later = L.beliefs(R2).filter(e => e.basis !== 'forecast');
  const lastRec = L.beliefs(R2).map(e => e.rec).sort().at(-1).slice(0, 10);
  console.log('\nForecasts held at R1:');
  for (const f of L.forecasts(R1)) {
    const subj = f.ship || f.group;
    const hit = later.find(e => (e.ship || e.group) === subj && e.type === f.type && L.hi(e.at) >= L.lo(f.at) && e.rec > f.rec &&
      (f.type === 'fix' ? e.place === f.place : f.type === 'status' ? e.status === f.status : e.port === f.port));
    const revised = L.beliefs(R2).find(e => (e.replaces || []).includes(f.id));
    const due = Array.isArray(f.at) ? `${f.at[0]}…${f.at[1]}` : f.at;
    const what = f.type === 'fix' ? `at ${placeName(f.place)}` : f.type === 'status' ? `status ${f.status}` : `home port ${placeName(f.port)}`;
    let outcome;
    if (hit) outcome = `happened (${Array.isArray(hit.at) ? hit.at.join('…') : hit.at}${L.mid(hit.at) > L.hi(f.at) ? ', late' : L.mid(hit.at) < L.lo(f.at) ? ', early' : ', on time'})`;
    else if (L.dayOf(lastRec) < L.hi(f.at)) outcome = `open: nothing recorded after ${lastRec} yet`;
    else outcome = 'did not happen in the window (or not yet recorded)';
    console.log(`  ${pad(subj, 8)} ${pad(what, 30)} due ${pad(due, 23)} ${outcome}${revised ? ` — revised by ${revised.id}` : ''}`);
  }
} else {
  console.error('usage: node tools/fleetlog.mjs check | state <date> [--as-of R] [--all] | score R1 [R2] [--on D]');
  process.exit(2);
}
