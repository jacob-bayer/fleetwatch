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
- Don't read layout (`getBoundingClientRect`, `getComputedStyle`, `matchMedia`, `innerHeight`) in the zoom handler
  or per slider frame: use the values `readLayout()` keeps.
- During a zoom or pan, only existing marker nodes move (`moveOverlay`). Clustering, port merging and labels are
  redone when the gesture ends (`layoutOverlay`).
- The date slider redraws the map at most once per animation frame, with keyed updates. The list, inspector and URL
  follow 160 ms after it rests.
- No shadows or filters over the map: a shadow on the timeline bar tripled the phone's GPU time while zooming.

## Next steps (as of 14 Dec 2026)

### Agreed with the user

1. **Done 16 Dec: draggable timeline.** The page draws the map from `data/log/` for any day, with a date slider
   and an "as we believed on" control. It opens on the latest recording's day. Date and as-of are in the URL hash.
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
5. **Done 16 Dec: transits follow sea routes.** A waypoint graph inside `js/fleetlog.js`, by ship type (carriers
   can't use Panama, and a group sails a route every member can take). After adding a place to `places.json`,
   run `node tools/check_routes.mjs`.
6. **CI on pull requests.** A GitHub Action that runs `node tools/test_fleetlog.mjs` and `node tools/fleetlog.mjs
   check`, and fails if any existing line of `data/log/events.jsonl` changed compared with `main` (append-only).
7. **Roster history.** `data/log/ships.json` lists today's battle force. To scroll back, ships need commissioning
   and decommissioning dates (the NVR has both), so they appear and disappear on the right days. Refresh the
   roster monthly (`tools/nvr_roster.py`).
8. **Done 16 Dec: all 286 ships drawn fast.** One marker per port with a count. Still to do: check pan, zoom
   and the slider on a real phone.
9. **Backfill earlier history** from 2026 USNI trackers, so the timeline covers more than a few months. Can be
   split across subagents, one per month, each adding its own recording. Do it after the runbook (4).
10. **Accuracy on the page.** Once there are several recordings, a small panel with the `score` results: how
    often `confirmed`/`reported` claims held up, and which forecasts came true.
11. **One source of truth.** The page now reads the log. `GROUPS` in `data/fleet.js` only resolves old links like
    `#nimitz`; drop its positions and tracks (keep ship profiles and honors).

Can run in parallel now: 4, 6, 7. Backfill (9) comes after 4.

Loose ends from the timeline work:
- The GHWB track doubles back: its April "Arabian Sea" window sorts before the 23 Apr Indian Ocean fix. A data
  question.
- `tools/nvr_roster.py` writes "USS O&apos;kane". The page decodes it; the tool should decode before title-casing.
- Labels get busy where groups stack (GW, GHWB and Mason in the Arabian Sea).

## Data

- **What the page reads:** the fleet log in `data/log/` (fetched, so the page must be served over HTTP), plus
  `data/fleet.js` (ship profiles and honors for 27 hulls) and `data/airwings.js`. `data/leaders_*.js` is not
  loaded.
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
  - `node tools/perf.mjs [url] [--runs N] [--json]` measures pan, zoom and the slider in headless Chrome (see
    above).
  - `node tools/check_routes.mjs` checks that no sea route crosses land or uses a canal closed to its ship type.
