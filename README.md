# Fleetwatch — U.S. Navy fleet tracker

Single-page D3 map. Everything ships in one self-contained `index.html`.

## Files
- `template.html` — layout, styles and all app logic (map, clustering, inspector, ribbons, popovers, hash routing)
- `data.js` — the dataset: `SRC` (sources), `AWARD_TYPES` (ribbon colors), `SHIPS` (per-hull facts + honors), `GROUPS` (positions, composition, tracks), `FLEETS`
- `build.py` — inlines data + map geometry into the template

## Setup
```
npm install          # pulls world-atlas, d3, topojson-client
python3 build.py test   # -> test.html (local libraries, open in a browser)
python3 build.py pub    # -> index.html (CDN libraries, for hosting)
```

## Common edits
- **Move a group / new snapshot:** edit `pos`, `asOf`, `place`, `note`, `track` in `GROUPS`, and `SNAPSHOT` at the top of `data.js`.
- **Add a ship:** add an entry to `SHIPS` keyed by hull number, then reference it in a group's `ships` list with a confidence (`confirmed` | `reported` | `unconfirmed`).
- **Add an award:** push `{ kind: 'award', code: 'NUC', date, title, why, conf, src }` onto a ship's `honors`. New ribbon types go in `AWARD_TYPES`.
- **Add a notable action:** `{ kind: 'action', date, title, why, conf, src }`. Only wars, combat operations, hostile encounters and international crises belong here — not port visits, firsts, tests, renamings, ceremonies or decommissionings.
- **Photos:** the hosted page can't load remote images, so real photos must be embedded as data URIs or shipped as files alongside `index.html`.
