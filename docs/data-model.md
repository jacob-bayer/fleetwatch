# Fleet log: data model

Status: the page draws positions from the log in `data/log/` for the date on its timeline. The v1 files in
`data/*.js` still supply ship profiles, honors and air wings; `GROUPS` in `data/fleet.js` is no longer used for
positions.

## Why change the data

v1 is a single snapshot. Each refresh overwrote a group's position, note and ships, so what we believed on a
given day survived only in git history. Three goals need more than that:

1. **Timeline.** Drag a slider back in time and watch ships and groups move.
2. **Scoring our guesses.** Many positions are estimates ("Arabian Sea (approx.)"), and group membership is
   often inferred. We want to go back later and measure how wrong we were.
3. **The whole fleet.** v1 covers 27 hulls. The Naval Vessel Register (NVR) counts 286 battle force ships.

## How the Navy would keep this

The Navy's own records are a useful checklist, because they solve the same problems at higher resolution.

| Navy practice | What it does | What we borrow |
|---|---|---|
| **Deck log** | Each ship's legal record of events: underway, moored, anchored, position fixes at set times. Entries are never erased. A mistake is corrected by a new, signed entry. | `events.jsonl` only grows. A correction is a new event that names the one it `replaces`. |
| **Fix type** | Each logged position says how it was obtained: GPS, radar, celestial, or dead reckoning (an estimate from course and speed). | Each fix has a `basis` (reported by a source, inferred by us, forecast). It names a place, a port or a sea area, never coordinates: we only claim to know roughly where a ship is. |
| **Movement reports and PIM** | Ships report departures and arrivals, plus a planned track (the "planned/position and intended movement"). The plan and what happened are separate records. | Forecasts ("expected to relieve GW mid-November") are events with `basis: "forecast"`. Scoring compares them with what happened. |
| **Two chains of command** | Administrative: home port, squadron, type commander. Operational: the task force or group a ship sails with right now, which changes when a ship "chops" between fleets or detaches. | `home` events (administrative) are kept apart from `member` events (operational). v1 mixed them into one `GROUPS` list. |
| **Readiness cycle** | A ship's schedule runs through maintenance, training, deployment and sustainment phases. | `status` events: `deployed`, `underway`, `inport`, `maint`, `inactive`. |
| **Track databases on other navies** | The closer analogue to us: analysts who build a picture of someone else's fleet from reports. NATO's "Admiralty code" rates each report twice: how reliable the source usually is (A to F), and how credible this claim is (1 to 6). | Publishers get a reliability grade in `sources.json`. Each claim keeps its own `conf`. Scoring can then check both grades against outcomes. |
| **Ground truth, eventually** | Deck logs go to the National Archives; recent ones can be requested under FOIA. | A slow but real source for scoring old guesses, years later. |

We don't borrow the resolution (hourly fixes, coordinates, track numbers, message formats). Public reporting gives
days and sea areas, so that is what the log records.

The main lessons: store **events, not snapshots**; keep **plans apart from outcomes**; keep **operational
apart from administrative**; and **rate the source and the claim separately**.

## Files

| File | Holds | Changes |
|---|---|---|
| `data/log/ships.json` | The roster: every battle force hull from the NVR, with class, type, commissioning date, NVR home port and fleet, and the NVR record's last-update date | Rebuilt by `tools/nvr_roster.py` |
| `data/log/places.json` | Named ports and sea areas that events point to, each with one point to draw it at and a rough size in km. NVR home port names map here. | When a new area comes up |
| `data/log/groups.json` | Named formations (strike groups, amphibious ready groups): name, designation, embarked units | When a group forms |
| `data/log/sources.json` | Publishers with a reliability grade, and every cited article | Each refresh adds articles |
| `data/log/events.jsonl` | The log: one event per line, only ever appended to | Each refresh adds lines |

JSON Lines keeps pull requests readable: a refresh adds lines at the end, and a reviewer reads exactly those
lines.

## Events

Every event has:

- `id`: unique, `<recorded date><batch letter>-<n>`, e.g. `20261111b-007`
- `rec`: when we recorded it (date, or date and time)
- `type`: see below
- `ship` (hull, e.g. `DDG-71`) or `group` (id, e.g. `gw`) as the subject
- `at`: when it was true. A date, or `[earliest, latest]` when we only know a window.
- `basis`: `reported` (a source says so), `inferred` (we worked it out), `forecast` (expected, not yet happened)
- `conf`: `confirmed`, `reported` or `unconfirmed`, as in v1
- `src`: source ids from `sources.json`
- optional `note`, and optional `replaces: [ids]` for corrections

| `type` | Means | Extra fields |
|---|---|---|
| `fix` | The subject was at a place. With `until`, it stayed there until then. | `place` (a `places.json` id), optional `detail` ("Changi Naval Base", "Exercise Keen Sword 27"), `until`, `activity` (`arrived`, `departed`), `fleet` |
| `via` | A routing point between fixes (e.g. "South Atlantic"), so drawn routes stay at sea. Not a sighting. | `label`, `ll` |
| `status` | From `at` on, the subject's status is `status`. | `status`, optional `detail` (e.g. `RCOH`) |
| `member` | From `at` on, the ship sails with group `in` (`null` = no group). | `in`, optional `from` |
| `home` | From `at` on, the ship's home port is `port`. | `port` (a `places.json` id) |
| `retract` | The events in `replaces` were wrong and nothing replaces them. | `replaces` |

A group's `fix` and `status` apply to every ship that is a member at that time, unless the ship has its own
newer event.

## Working out the state on a date

`js/fleetlog.js` answers "where was every ship on date D, as we believed on date R?" It runs in the browser
and in Node.

1. **Beliefs as of R:** keep events with `rec ≤ R`, then drop any event that a kept event `replaces`.
2. **Membership, status, home port:** the latest event of that type with `at ≤ D` (a window counts from its
   midpoint). Home port falls back to the NVR roster.
3. **Position:** the ship's own fixes plus its group's fixes while it was a member, ordered by date.
   - D falls inside a stay (`at` to `until`): that fix.
   - D falls between two fixes: the map draws it between the two places, through any `via` points. The result
     is marked `interpolated`: we know it was in transit, not where.
   - D is after the last fix: hold it, marked `stale` with its age.
   - No fix at all: the home port, marked `assumed`. Most of the 286 ships will sit here until something says
     otherwise.

## Scoring

For two recording dates R1 < R2, compare what R1 said about each date D ≤ R1 with what R2 says about D.

- Positions: was it the same place? If not, roughly how far apart are the two places (distance between their
  map points, as a coarse measure).
- Membership and status: right or wrong.
- Forecasts: did the event happen, and how far off was the date?
- Grades: how often `confirmed` and `reported` claims, and claims from each publisher, survived later reports.

The first scoreable pair is already in the history. The initial import and the fact-check of 11 Nov 2026 both
describe 6 Nov, and the fact-check overturned several claims.

## Updating

A weekly update adds events at the end of `events.jsonl`, plus any new `sources.json` entries, and opens a pull
request. Lines are never edited or deleted. To fix one, append an event that `replaces` it.
