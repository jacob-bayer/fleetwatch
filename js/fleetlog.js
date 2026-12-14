/* Fleet log resolver. Answers "where was every ship on date D, as we believed on date R?" from the event log.
   Plain script: defines the global FleetLog in the browser, and module.exports in Node.
   Data model and rules: docs/data-model.md. */
(function (root) {
  'use strict';

  const TYPES = ['fix', 'via', 'status', 'member', 'home', 'retract'];
  const STATUSES = ['deployed', 'underway', 'inport', 'maint', 'inactive'];
  const BASES = ['reported', 'inferred', 'forecast'];
  const CONFS = ['confirmed', 'reported', 'unconfirmed'];

  // ---- dates: 'YYYY-MM-DD' or a window [earliest, latest]; compared as day numbers ----
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const dayOf = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  const isoOf = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const lo = at => dayOf(Array.isArray(at) ? at[0] : at);
  const hi = at => dayOf(Array.isArray(at) ? at[1] : at);
  const mid = at => (lo(at) + hi(at)) / 2;
  // A date-only "as of" includes everything recorded that day.
  const recKey = r => (DATE.test(r) ? r + 'T99' : r);

  function create(data) {
    const ships = data.ships.ships || data.ships;
    const places = data.places.places || data.places;
    const groups = data.groups.groups || data.groups;
    const events = data.events;
    const nvrPlace = {};
    for (const [id, p] of Object.entries(places)) for (const n of p.nvr || []) nvrPlace[n] = id;

    // ---- which events we believed as of R ----
    function beliefs(asOf) {
      const R = asOf ? recKey(asOf) : null;
      const kept = R ? events.filter(e => e.rec <= R) : events.slice();
      const dropped = new Set(kept.flatMap(e => e.replaces || []));
      return kept.filter(e => !dropped.has(e.id) && e.type !== 'retract');
    }

    function index(evs) {
      const by = { ship: {}, group: {} };
      for (const e of evs) {
        if (e.basis === 'forecast') continue;
        const k = e.ship ? 'ship' : 'group', s = e.ship || e.group;
        ((by[k][s] = by[k][s] || {})[e.type] = by[k][s][e.type] || []).push(e);
      }
      for (const k of ['ship', 'group'])
        for (const s of Object.values(by[k])) for (const t of Object.values(s)) t.sort((a, b) => mid(a.at) - mid(b.at));
      return by;
    }

    // Latest event in list whose date (window midpoint) is on or before day D.
    function latest(list, D) {
      let found = null;
      for (const e of list || []) if (mid(e.at) <= D) found = e;
      return found;
    }

    function membershipAt(ix, hull, D) {
      const e = latest(ix.ship[hull]?.member, D);
      return e ? { group: e.in, ev: e, uncertain: D >= lo(e.at) && D <= hi(e.at) } : { group: null, ev: null, uncertain: false };
    }

    function homeAt(ix, hull, D) {
      const e = latest(ix.ship[hull]?.home, D);
      if (e) return { port: e.port, ev: e };
      const nvr = ships[hull] && nvrPlace[ships[hull].homeport];
      return nvr ? { port: nvr, ev: null, fromNvr: true } : { port: null, ev: null };
    }

    function statusAt(ix, hull, group, D) {
      const own = latest(ix.ship[hull]?.status, D);
      const grp = group ? latest(ix.group[group]?.status, D) : null;
      const e = !grp ? own : !own ? grp : mid(own.at) >= mid(grp.at) ? own : grp;
      return e ? { status: e.status, detail: e.detail || null, ev: e } : { status: null, ev: null };
    }

    // The ship's own fixes, plus its groups' fixes for the days it sailed with them.
    function fixesFor(ix, hull) {
      const own = (ix.ship[hull]?.fix || []).concat(ix.ship[hull]?.via || []);
      const fromGroups = [];
      const gids = new Set((ix.ship[hull]?.member || []).map(m => m.in).filter(Boolean));
      for (const g of gids)
        for (const f of (ix.group[g]?.fix || []).concat(ix.group[g]?.via || []))
          if (membershipAt(ix, hull, Math.floor(mid(f.at))).group === g) fromGroups.push(f);
      return own.concat(fromGroups).map(f => ({ f, t0: mid(f.at), t1: f.until ? mid(f.until) : mid(f.at) }))
        .sort((a, b) => a.t0 - b.t0 || a.t1 - b.t1);
    }

    function lerpLL(a, b, k) {
      let lon2 = b[0];
      if (lon2 - a[0] > 180) lon2 -= 360; else if (a[0] - lon2 > 180) lon2 += 360;
      let lon = a[0] + (lon2 - a[0]) * k;
      if (lon > 180) lon -= 360; else if (lon < -180) lon += 360;
      return [lon, a[1] + (b[1] - a[1]) * k];
    }
    const llOf = f => (f.type === 'via' ? f.ll : places[f.place].ll);

    function positionAt(ix, hull, D, status, home) {
      const all = fixesFor(ix, hull);
      const fixes = all.filter(x => x.f.type === 'fix');
      const inside = fixes.filter(x => x.t0 <= D && D <= x.t1).pop();
      if (inside) return { kind: 'at', place: inside.f.place, ll: llOf(inside.f), ev: [inside.f] };
      // Last seen = the fix that ended most recently (a long stay can start before a short fix and end after it).
      const prev = fixes.filter(x => x.t1 < D).reduce((p, x) => (!p || x.t1 >= p.t1 ? x : p), null);
      const next = fixes.find(x => x.t0 > D);
      if (prev && next) {
        if (prev.f.place === next.f.place && prev.f.activity !== 'departed')
          return { kind: 'at', place: prev.f.place, ll: llOf(prev.f), inferred: true, ev: [prev.f, next.f] };
        // In transit: draw it along prev → via points → next, in proportion to time.
        const pts = [prev].concat(all.filter(x => x.f.type === 'via' && x.t0 > prev.t1 && x.t0 < next.t0), [next]);
        const T = [prev.t1].concat(pts.slice(1, -1).map(x => x.t0), [next.t0]);
        let i = 0;
        while (i < T.length - 2 && D > T[i + 1]) i++;
        const k = (D - T[i]) / ((T[i + 1] - T[i]) || 1);
        return { kind: 'transit', from: prev.f.place, to: next.f.place, ll: lerpLL(llOf(pts[i].f), llOf(pts[i + 1].f), k),
          ev: [prev.f, next.f] };
      }
      if (prev) return { kind: 'stale', place: prev.f.place, ll: llOf(prev.f), age: Math.round(D - prev.t1),
        departed: prev.f.activity === 'departed', ev: [prev.f] };
      if (home.port && status.status !== 'deployed' && status.status !== 'underway')
        return { kind: 'assumed', place: home.port, ll: places[home.port].ll, ev: [] };
      return { kind: 'unknown', ev: [] };
    }

    // ---- state of the fleet on date `date`, as believed on `asOf` (default: everything recorded) ----
    function stateAt(date, opts = {}) {
      const D = dayOf(date);
      const ix = index(beliefs(opts.asOf));
      const out = { date, asOf: opts.asOf || null, ships: {}, groups: {} };
      for (const hull of Object.keys(ships)) {
        const m = membershipAt(ix, hull, D);
        const home = homeAt(ix, hull, D);
        const st = statusAt(ix, hull, m.group, D);
        const pos = positionAt(ix, hull, D, st, home);
        out.ships[hull] = { group: m.group, groupUncertain: m.uncertain, groupConf: m.ev ? m.ev.conf : null,
          status: st.status, statusDetail: st.detail,
          home: home.port, homeFromNvr: !!home.fromNvr, pos };
        if (m.group) (out.groups[m.group] = out.groups[m.group] || { members: [] }).members.push(hull);
      }
      for (const [g, s] of Object.entries(out.groups)) {
        const flag = groups[g]?.flag;
        s.flag = s.members.includes(flag) ? flag : s.members[0];
        s.pos = out.ships[s.flag].pos;
      }
      return out;
    }

    // Forecasts we held as of R (plans, kept apart from what happened).
    function forecasts(asOf) {
      return beliefs(asOf).filter(e => e.basis === 'forecast');
    }

    // Recording dates in the log, oldest first.
    function recordings() {
      return [...new Set(events.map(e => e.rec))].sort();
    }

    // ---- schema check: returns a list of problems (empty = valid) ----
    function validate(sources) {
      const errs = [], seen = new Set();
      let prevRec = '';
      const srcs = sources ? sources.sources || sources : null;
      // A real calendar date: Date.UTC would quietly turn 2026-13-01 into 2027-01-01.
      const real = s => typeof s === 'string' && DATE.test(s) && isoOf(dayOf(s)) === s;
      const okDate = at => (Array.isArray(at) ? at.length === 2 && real(at[0]) && real(at[1]) && at[0] <= at[1] : real(at));
      for (const e of events) {
        const p = m => errs.push(`${e.id || '(no id)'}: ${m}`);
        if (!e.id || seen.has(e.id)) p('missing or duplicate id');
        seen.add(e.id);
        if (!e.rec || e.rec < prevRec) p('rec missing or earlier than the line before'); else prevRec = e.rec;
        if (!TYPES.includes(e.type)) p(`unknown type ${e.type}`);
        if (e.basis && !BASES.includes(e.basis)) p(`unknown basis ${e.basis}`);
        if (e.conf && !CONFS.includes(e.conf)) p(`unknown conf ${e.conf}`);
        for (const r of e.replaces || []) if (!seen.has(r) || r === e.id) p(`replaces ${r}, which is not an earlier event`);
        for (const s of e.src || []) if (srcs && !srcs[s]) p(`unknown source ${s}`);
        if (e.type === 'retract') { if (!(e.replaces || []).length) p('retract without replaces'); continue; }
        if (!e.ship === !e.group) p('needs exactly one of ship, group');
        if (e.ship && !ships[e.ship]) p(`ship ${e.ship} not in roster`);
        if (e.group && !groups[e.group]) p(`group ${e.group} not in groups.json`);
        if (!okDate(e.at)) p(`bad at ${JSON.stringify(e.at)}`);
        if (e.until && (!okDate(e.until) || hi(e.until) < lo(e.at))) p(`bad until ${JSON.stringify(e.until)}`);
        if (e.type === 'fix' && !places[e.place]) p(`unknown place ${e.place}`);
        if (e.type === 'via' && !(Array.isArray(e.ll) && e.ll.length === 2)) p('via needs ll');
        if (e.type === 'status' && !STATUSES.includes(e.status)) p(`unknown status ${e.status}`);
        if (e.type === 'member' && (e.group || (e.in !== null && !groups[e.in]))) p(`member needs a ship and a known group in (or null)`);
        if (e.type === 'home' && !places[e.port]) p(`unknown port ${e.port}`);
      }
      return errs;
    }

    return { beliefs, stateAt, forecasts, recordings, validate, places, ships, groups, events, dayOf, isoOf, mid, lo, hi };
  }

  const api = { create, dayOf, isoOf, STATUSES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FleetLog = api;
})(typeof window !== 'undefined' ? window : globalThis);
