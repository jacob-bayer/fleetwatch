# Fleetwatch

Static site, no build step, served by GitHub Pages. Run locally with `python3 -m http.server 8765` from the repo
root (also in `.claude/launch.json`).

## Performance comes first

The page has to stay smooth on desktop and phones. Prefer no animation to a pretty one, and don't add anything
that runs every frame without measuring it.

## Next steps (as of 14 Dec 2026)

1. **Draggable timeline.** A date slider that redraws the map from the fleet log with `js/fleetlog.js`
   (`FleetLog.create(...).stateAt(date, { asOf })`), plus an "as we believed on" control for comparing a guess
   with its correction. Ships between sightings are drawn in transit, ships not seen for a while fade with
   "last seen N days ago", and ships with no reports sit at their home port marked "assumed". The rules are in
   `docs/data-model.md`. The page still reads the v1 files, so this also moves it onto `data/log/`.
2. **Remove animations so the whole page runs smoother.**
   - `css/style.css`: the two endless keyframe animations, `march` (dashed route lines) and `pulse` (markers),
     and the 6 `transition`s.
   - `js/app.js`: the D3 zoom transitions (850 ms when a group is selected, 300 ms zoom buttons, 600 ms fit, the
     cluster-click zoom). Jump straight to the new view instead.

Also not done: the December data refresh, which would be the first weekly update in the log format.

## Data

- **v1, what the page reads today:** `data/fleet.js`, `data/airwings.js`, `data/leaders_*.js`. One snapshot
  (6 Nov 2026), 27 ships.
- **Fleet log, `data/log/`:** the roster of all 286 battle force ships from the Naval Vessel Register
  (`ships.json`), named ports and sea areas (`places.json`), groups, sources with publisher grades, and
  `events.jsonl`.
  - `events.jsonl` is append-only. Never edit or delete a line. To correct one, append an event that
    `replaces` it, so we can still score what we believed before.
  - Positions are named places, never coordinates. Approximate is the goal.
- **Tools:**
  - `node tools/fleetlog.mjs check | state <date> [--as-of R] | score R1 [R2]`
  - `node tools/test_fleetlog.mjs` for the resolver tests
  - `python3 -I tools/nvr_roster.py --cache <dir>` rebuilds the roster. It uses curl because Python's certificate
    store rejects the NVR's certificate chain.
  - `node tools/migrate_v1.mjs` rebuilds the log from the v1 data in git history.
