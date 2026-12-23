# Weekly fleet update

One update a week, as one pull request. It reads the week's public reporting, appends events to
`data/log/events.jsonl` (see [data-model.md](data-model.md)) and records what we couldn't verify. The first run was
the 23 Dec 2026 update (coverage 6 Nov to 17 Dec).

## 1. Set the window and the recording

- **Coverage:** from the day after the last update's coverage ended to the newest source you read. Say it in the PR,
  and start the next update the day after.
- **Recording:** everything in one update shares one recording. Ids are `<YYYYMMDD>a-001`, `-002`, … for the day you
  record, and `rec` is `YYYY-MM-DDTHH:MM`, the time you append them. Record soon after the coverage ends: the page
  opens on the latest recording's day, so a late recording shows every ship as days stale.

## 2. Read the sources, in this order

Only cite pages you opened and read. A claim seen only in a search snippet is never logged; list it under the PR's
gaps as a lead. Don't use archive.org, mirrors or republications to get round a block. If a fetch is blocked, it's a gap.

1. **USNI News**: the Fleet and Marine Tracker (Mondays), the Western Pacific Pulse (Fridays) and the week's news
   pieces. The HTML pages return a Cloudflare 403, but USNI's own WordPress API works with plain curl:
   - list the week: `https://news.usni.org/wp-json/wp/v2/posts?after=2026-12-17T00:00:00&per_page=100&_fields=id,date,link,title`
   - find trackers: `…/wp/v2/posts?search=fleet%20and%20marine%20tracker&per_page=10&_fields=id,date,link,title`
   - read one: `…/wp/v2/posts/<id>?_fields=id,date,link,title,content` (strip the HTML).

   The RSS feed `news.usni.org/category/fleet-tracker/feed` also works, but its cache can lag by weeks. Cite the
   canonical `link` the API returns. Tracker counts (deployed, underway) are in the header table.
2. **DVIDS** (`dvidshub.net`): image, video and news pages load with curl; the site search returns an empty 202. Find
   pages through unit pages (`/unit/<id>`), links in articles, and web search. Use the date in the caption, not the
   "Date Taken" field, which is in UTC and often a day earlier (note it when they differ). The location field
   "PACIFIC OCEAN" is boilerplate.
3. **Navy releases:** navy.mil, cpf.navy.mil and c7f.navy.mil return 403. Use the DVIDS copy, or Seapower Magazine's
   verbatim reproduction (publisher `seapower`).
4. **The War Zone** carrier tracker (about weekly; curl the page's `.md` version), Stars and Stripes, Military Times.
5. **Local news** (KPBS, WHRO, KIRO 7) for departures and homecomings.

Never use Wikipedia for positions. Low-grade aggregators (Wisevoter, Marine Insight, blog reposts) may only back a
claim that a better source also supports.

## 3. Turn reports into events

- **One event per claim**, with `basis` (`reported`: a source says so; `inferred`: we worked it out; `forecast`) and
  `conf` (`confirmed`: official, or several independent sources; `reported`: one credible source; `unconfirmed`:
  hedged, or a place we chose). Put the specifics in `detail`, and anything a reader needs to judge it in `note`.
- **Dates:** a day, or a window `[earliest, latest]` when that's all we know ("last week", "as of Monday"). Work
  weekdays out from the publication date. When two sources disagree on the day, use a window and name both in `note`.
- **Stays:** one fix with `until` covers a ship listed in the same place week after week.
- **Groups and ships:** a group's fixes move all its members. When a ship sails apart from its group (Anchorage,
  Portland in this update), give it a `member` event with `in: null` and a note that it is still assigned, then its own
  fixes, and its own `status` (without one its status goes blank). Rejoining is another `member` event.
- **Fleet area only** ("deployed to the U.S. 5th Fleet area of operations"): use the place the group is known to be in,
  or the broadest sea area that fits, set `conf` for the place (not the fleet), and say so in `note`.
- **USNI's "deployed warships in the region"** (listed under its Arabian Sea heading): `arabian-sea`, `conf:
  unconfirmed`, with the standard detail and note used in this update.
- **Round trips:** a ship that leaves a port and comes back with no fix in between is drawn "in transit" at the port.
  Add the at-sea fix the source gives (e.g. "in the Atlantic Ocean" → `western-atlantic`).
- **Corrections:** never edit or delete a line on `main`. Append an event that `replaces` the wrong one, or a
  `retract`. Say what changed in `note`.
- **Forecasts:** `basis: "forecast"` with a window. Say in `note` which part of the window is the source's and which is
  ours. The score checks them later.
- Don't add fixes dated before the timeline's start (31 Mar 2026): they stretch the slider. Statuses and home ports
  may be older.

## 4. Supporting files

- **`sources.json`**: every cited page, under its publisher key: `t` "Publisher — title (d Mon yyyy)", `u` the
  canonical URL, `pub`. A new publisher gets a grade and a `note` with the reason.
- **`places.json`**: add a place only when nothing fits. A port a ship visited is fine; prefer existing sea areas to new
  small ones. A new sea area gets a waypoint with the same id at its point in `js/fleetlog.js`; then rebuild the lanes
  with `node tools/check_routes.mjs --lanes`. A port whose way out crosses land gets a `PLACE_LINKS` entry or a harbour
  waypoint.
- **`groups.json`**: a new formation (name, kind, designation, flagship, embarked units).
- **`ships.json`**: never edit; `tools/nvr_roster.py` rebuilds it. Note roster disagreements in the PR, or add a `home`
  event where a source supports it.

## 5. Check

```bash
node tools/fleetlog.mjs check
node tools/test_fleetlog.mjs
node tools/check_routes.mjs
node tools/fleetlog.mjs state <last day covered>        # read it: does every group sit where the sources say?
node tools/fleetlog.mjs score <previous rec> <this rec>  # for the PR
```

All three checks must pass. If a test pins something to the old data, anchor it to an old recording with `asOf`
rather than deleting it. For a look at the page, serve the repo (`python3 -m http.server`) and drag the slider across
the week, with a group selected so its track shows.

## 6. The pull request

- Branch `update-YYYY-MM-DD`, title "Fleet update YYYY-MM-DD", one PR a week. Commit data, then docs.
- Description: the coverage window and where the next update starts; the big movements; the forecast score
  (what happened, on time or not, what is still open); counts of events, sources and places added; corrections to
  earlier beliefs; gaps (sources that failed, leads seen only in snippets, ships with no sighting); the checks you ran.

## 7. As a scheduled agent

The steps above run unattended on Tuesdays, after Monday's tracker: read the sources (section 2), append events, run
the checks, open the PR. Two steps still need a person:

- **Sources the agent can't read.** If USNI's API starts returning 403 too, or a key source is only on navy.mil or a
  blocked site, the agent lists it as a gap and logs nothing from it. A person opens those pages in a browser, and
  either pastes the text into the PR for the agent to turn into events, or accepts the gap.
- **Review and merge.** The agent never merges.
