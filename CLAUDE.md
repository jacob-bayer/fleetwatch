# Fleetwatch

Static site, no build step, served by GitHub Pages. Run locally with `python3 -m http.server 8765` from the repo
root (also in `.claude/launch.json`).

## Performance comes first

The page has to stay smooth on desktop and phones. Prefer no animation to a pretty one, and don't add anything
that runs every frame without measuring it.

- Measure with `node tools/perf.mjs` (with the local server running) before and after any change to drawing. It
  prints the work per frame while zooming and panning, for desktop and a simulated phone. A simulated phone is not
  a real one: check a real phone too for anything big.
- Nothing animates on its own: deployed groups get a still ring, the selected route is a still dashed line.
- Selecting a group toggles the route highlight; only projection changes (resize, Pacific/Atlantic) redraw the map.
- The coastline is the 110m one at world view and the 50m one past 1.6x zoom (`LAND_DETAIL_K` in `js/app.js`).
  `data/geo/land-50m.js` loads the first time it's needed, and the swap happens when a gesture ends.
- Don't read layout (`getBoundingClientRect`, `getComputedStyle`) in the zoom handler: use the values
  `readLayout()` keeps.

## Next steps (as of 14 Dec 2026)

### Agreed with the user

1. **Draggable timeline.** A date slider that redraws the map from the fleet log with `js/fleetlog.js`
   (`FleetLog.create(...).stateAt(date, { asOf })`), plus an "as we believed on" control for comparing a guess
   with its correction. Ships between sightings are drawn in transit, ships not seen for a while fade with
   "last seen N days ago", and ships with no reports sit at their home port marked "assumed". The rules are in
   `docs/data-model.md`. The page still reads the v1 files, so this also moves it onto `data/log/`.
2. **Done 14 Dec:** the two endless animations are gone, plus three measured speedups (see "Performance comes
   first" above).
3. **Leadership is hidden, not removed.** `index.html` no longer loads `data/leaders_*.js`, so the app treats the
   leadership data as empty. Don't research commanders, don't add them to the log, and don't show them on the
   page. Unless the user decides to keep the feature, remove what's left: `data/leaders_flag.js`,
   `data/leaders_co.js`, `photos/people/` (568 KB), the person code in `js/app.js` (`FLAG_PEOPLE`, `CO_PEOPLE`,
   `PEOPLE`, `personCard`, `personView`, the `.pcard` click handling, people in search), the `/* people */`
   styles in `css/style.css`, and the leadership row in the README. **Decided 14 Dec: keep it hidden for now.**
   Don't delete any of it unless the user asks.

### Suggested: confirm with the user before starting, unless marked agreed

4. **Weekly update runbook, then the December refresh.** Write `docs/updating.md`: which sources to check and in
   what order (USNI Fleet Tracker on Mondays, DVIDS photo captions, The War Zone's carrier roundup, Navy
   releases), how to turn reports into events, append-only, one pull request per week. The 6 Nov to 14 Dec
   refresh is the first update done that way, and it settles the four open forecasts (`node tools/fleetlog.mjs
   score <rec>`). Later this can be a scheduled weekly agent that opens the PR.
5. **Agreed 14 Dec. Route transits by sea.** Between two places, `js/fleetlog.js` draws a straight line unless the log has
   `via` points, so most transits will cross land. Route through chokepoints (Malacca, Hormuz, Bab-el-Mandeb,
   Suez, Gibraltar, Panama, Cape of Good Hope). Needed before the timeline looks right; no UI work involved.
6. **CI on pull requests.** A GitHub Action that runs `node tools/test_fleetlog.mjs` and `node tools/fleetlog.mjs
   check`, and fails if any existing line of `data/log/events.jsonl` changed compared with `main` (append-only).
7. **Roster history.** `data/log/ships.json` lists today's battle force. To scroll back, ships need commissioning
   and decommissioning dates (the NVR has both), so they appear and disappear on the right days. Refresh the
   roster monthly (`tools/nvr_roster.py`).
8. **Agreed 14 Dec. Draw 286 ships fast.** About 60 ships are in San Diego and 46 in Norfolk. Draw one marker
   per port with a count, not one per ship, and keep the number of SVG nodes low. The zoom handler rebuilds every
   marker and label on every frame (`placeOverlay`): cheap at today's ~70 nodes, not at 286 ships. Move markers
   during a gesture and re-cluster and place labels when it ends. Measure with `tools/perf.mjs` before and after,
   and on a real phone.
9. **Backfill earlier history** from 2026 USNI trackers, so the timeline covers more than a few months. Can be
   split across subagents, one per month, each adding its own recording. Do it after the runbook (4).
10. **Accuracy on the page.** Once there are several recordings, a small panel with the `score` results: how
    often `confirmed`/`reported` claims held up, and which forecasts came true.
11. **One source of truth.** Once the page reads the log, drop positions and tracks from `GROUPS` in
    `data/fleet.js` (keep ship profiles and honors), and update the README, which still describes the 6 Nov
    snapshot.

Can run in parallel now: 4, 5, 6. The timeline (1) goes best after 5 and alongside 8. Backfill (9) comes
after 4.

## Data

- **v1, what the page reads today:** `data/fleet.js` and `data/airwings.js` (`data/leaders_*.js` is no longer
  loaded). One snapshot (6 Nov 2026), 27 ships.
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
  - `node tools/perf.mjs [url] [--runs N] [--json]` measures pan and zoom in headless Chrome (see above).
