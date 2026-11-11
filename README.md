# Fleetwatch — U.S. Navy fleet tracker

Single-page D3 map. Everything ships in one self-contained `index.html`.

## Files
- `template.html` — layout, styles and all app logic (map, clustering, inspector, ribbons, popovers, hash routing)
- `data.js` — the core dataset: `SNAPSHOT` (as-of date; UI years derive from it), `SRC` (sources), `AWARD_TYPES` (ribbon colors), `SHIPS` (per-hull facts + honors), `GROUPS` (positions, composition, tracks), `FLEETS`
- Add-on data files, each defining one const (`build.py` substitutes an empty object if a file is missing):
  - `airwings.js` — `AIR_WINGS`: carrier air wings and Marine aviation combat elements
  - `leaders_flag.js` — `LEADERS_FLAG`: strike group, squadron, air wing and MEU commanders
  - `leaders_co.js` — `LEADERS_CO`: ship commanding officers, keyed `co-<hull>` (e.g. `co-cvn-71`)
- `photos/ships/*.webp` — ship photos, with credit, license, source and caption per hull in `photos/ships/credits.json`
- `photos/people/*.webp` — portraits, referenced by a leader record's `photo` (people without one show initials)
- `build.py` — inlines data, photos (as base64 data URIs) and map geometry into the template
- `index.html` — the published build (generated, but committed; rebuild it with every change)

## Build and test
```
npm install          # pulls world-atlas, d3, topojson-client
python3 build.py test   # -> test.html (local libraries, open in a browser)
python3 build.py pub    # -> index.html (CDN libraries, for hosting; ~3.5 MB)
python3 -m http.server 8765   # then open http://localhost:8765/test.html?v=N (bump N to skip the cache)
```
Check the phone layout (≤820px, bottom sheet), narrow desktop (821–1120px and ≤1300px) and full desktop.
Deep links use `#group-<id>` (e.g. `#group-tr`).

Check that every data file parses before building:
```
for f in data.js airwings.js leaders_*.js; do node -e "new Function(require('fs').readFileSync('$f','utf8'))" && echo "ok $f"; done
```

## Common edits
- **Move a group / new snapshot:** edit `pos`, `asOf`, `place`, `note`, `track` in `GROUPS`, and `SNAPSHOT` at the top of `data.js`.
- **Add a ship:** add an entry to `SHIPS` keyed by hull number, then reference it in a group's `ships` list with a confidence (`confirmed` | `reported` | `unconfirmed`).
- **Add an award:** push `{ kind: 'award', code: 'NUC', date, title, why, conf, src }` onto a ship's `honors`. New ribbon types go in `AWARD_TYPES`.
- **Add a notable action:** `{ kind: 'action', date, title, why, conf, src }`. Only wars, combat operations, hostile encounters and international crises belong here — not port visits, firsts, tests, renamings, ceremonies or decommissionings.
- **Sourcing:** every record carries `src: [{ t: 'Publisher — headline (date)', u: 'url' }]` and `conf`: `confirmed` (official Navy source or several reliable reports) or `reported` (single secondary source, or older than ~12 months).
- **Photos:** the hosted page can't load remote or sibling images, so `build.py` embeds everything under `photos/`. Use only U.S. Navy/DoD public-domain or freely licensed Wikimedia Commons images, convert with `cwebp -q 72 -resize <W> 0`, and add the credit to `credits.json` (ships) or the leader record's `photoCredit` (people).
