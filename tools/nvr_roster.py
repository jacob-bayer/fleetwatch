"""Build data/log/ships.json from the Naval Vessel Register (NVR) battle force list.

    python3 tools/nvr_roster.py --cache /some/empty/dir

Downloads into --cache (skipping files already there), then writes the roster. Uses curl because the NVR's
certificate chain is trusted by the system keychain but not by every Python install.

What comes from the NVR: hull, name, class (by lead hull), category, status, fleet, home port, commissioning
date and the date the NVR record was last updated. NVR home ports can lag: Lincoln's record (updated Feb 2026)
still says San Diego. Home port changes we know about go in events.jsonl as `home` events.
"""
import argparse, html, json, re, subprocess, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NVR = 'https://www.nvr.navy.mil/nvr/'

# Class names by NVR lead hull. Fallback is "<lead hull> class".
CLASS_NAMES = {
    'CVN 68': 'Nimitz', 'CVN 78': 'Gerald R. Ford', 'CG 47': 'Ticonderoga', 'DDG 51': 'Arleigh Burke',
    'DDG 1000': 'Zumwalt', 'LCS 1': 'Freedom', 'LCS 2': 'Independence', 'SSBN 726': 'Ohio', 'SSGN 726': 'Ohio',
    'SSN 21': 'Seawolf', 'SSN 688': 'Los Angeles', 'SSN 774': 'Virginia', 'LHA 6': 'America', 'LHD 1': 'Wasp',
    'LPD 17': 'San Antonio', 'LSD 41': 'Whidbey Island', 'LSD 49': 'Harpers Ferry', 'MCM 1': 'Avenger',
    'AKE 1': 'Lewis and Clark', 'AO 187': 'Henry J. Kaiser', 'AO 205': 'John Lewis', 'AOE 6': 'Supply',
    'AGOS 19': 'Victorious', 'AGOS 23': 'Impeccable', 'ARS 50': 'Safeguard', 'AS 39': 'Emory S. Land',
    'ATF 166': 'Powhatan', 'EPF 1': 'Spearhead', 'ESB 3': 'Lewis B. Puller', 'ESD 1': 'Montford Point',
    'LCC 19': 'Blue Ridge',
}


def curl(url, fields=None):
    cmd = ['curl', '-sS', '-m', '60', '--fail', '-A', 'Mozilla/5.0', url]
    if fields is not None:
        cmd[1:1] = ['-X', 'POST']
        for k, v in fields.items():
            cmd += ['--data-urlencode', f'{k}={v}']
    return subprocess.run(cmd, capture_output=True, check=True).stdout.decode('utf-8', 'replace')


def cached(path, fetch):
    if not path.exists():
        path.write_text(fetch())
        time.sleep(0.3)
    return path.read_text()


def detail_fields(page):
    page = re.sub(r'<script.*?</script>|<style.*?</style>', '', page, flags=re.S)
    lines = [l.strip() for l in html.unescape(re.sub(r'<[^>]+>', '\n', page)).split('\n')]
    lines = [l for l in lines if l and l != '-->']
    sections = {'MILESTONE DATES', 'PHYSICAL CHARACTERISTICS', 'PROGRAM CHARACTERISTICS'}
    f = {}
    for i, l in enumerate(lines[:-1]):
        if l == 'Site Updated:':
            break
        if l.endswith(':') and len(l) < 60:
            nxt = lines[i + 1]
            f[l[:-1]] = '' if nxt.endswith(':') or nxt in sections else nxt
    return f


def iso(us_date):
    m = re.fullmatch(r'(\d\d)/(\d\d)/(\d{4})', us_date or '')
    return f'{m[3]}-{m[1]}-{m[2]}' if m else None


def title_name(n):
    n = re.sub(r'\bMC (\w)', r'MC\1', n)  # NVR writes "WILLIAM MC LEAN"
    out = []
    for w in n.split():
        if w == 'JR':
            out.append('Jr.')
        elif len(w) == 1 and w.isalpha():
            out.append(w + '.')
        elif re.fullmatch(r'(II|III|IV)', w):
            out.append(w)
        else:
            w = '-'.join(p.capitalize() for p in w.split('-'))
            w = re.sub(r"^Mc(\w)", lambda m: 'Mc' + m[1].upper(), w)
            w = re.sub(r"^O'(\w)", lambda m: "O'" + m[1].upper(), w)
            out.append(w)
    return ' '.join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', required=True, type=Path)
    a = ap.parse_args()
    c = a.cache
    (c / 'hull').mkdir(parents=True, exist_ok=True)

    bf = json.loads(cached(c / 'battleforce.json', lambda: curl(NVR + 'getShipBattleForce.ajax', {})))['data']
    profiles = {}
    v1 = (ROOT / 'data' / 'fleet.js').read_text()
    for hull, name in re.findall(r"^  '([A-Z]+-\d+)': \{ name: '([^']+)'", v1, flags=re.M):
        profiles[hull] = name

    ships, types = {}, {}
    for row in bf:
        key = row['hull'].replace(' ', '_')
        lst = json.loads(cached(c / f'class_{key}.json', lambda: curl(NVR + 'getHullListData.ajax', {
            'hullType': row['hull'], 'listType': 'BF', 'fleetCategoryId': str(row['fleetCategoryId']),
            'shipClassTitle': row['shipClassTitle']})))['data']
        if len(lst) != row['hullCount']:
            raise SystemExit(f"{row['hull']}: NVR count {row['hullCount']} but list has {len(lst)}")
        t_code, t_label = row['shipClassTitle'].split(': ', 1)
        cls_name = CLASS_NAMES.get(row['hull']) or row['hull'].replace(' ', '-')
        types[t_code] = t_label.capitalize().replace('(nuclear-powered)', '(nuclear)')
        for h in lst:
            d = detail_fields(cached(c / 'hull' / f"{h['shipId']}.html",
                                     lambda: curl(f"{NVR}getHull.htm?shipId={h['shipId']}")))
            hull = h['hull'].replace(' ', '-')
            status = d.get('Status', '').lower()
            # USNS = Military Sealift Command (T- hulls); USS = commissioned; no prefix = delivered, not yet
            # commissioned (e.g. DDG-127 in 2026)
            prefix = 'USNS ' if hull.startswith('T-') else 'USS ' if 'in commission' in status else ''
            ships[hull] = {
                'hull': hull,
                'name': profiles.get(hull) or prefix + title_name(h['hullName']),
                'nvrName': h['hullName'],
                'type': t_code,
                'cls': f'{cls_name} class',
                'category': row['FleetCategoryName'],
                'status': status,
                'fleet': d.get('Fleet') or None,
                'homeport': d.get('Homeport') or None,
                'commissioned': iso(d.get('Commission Date')) or iso(d.get('In Service Date')),
                'profile': hull in profiles,
                'nvr': {'id': h['shipId'], 'updated': iso(d.get('Last Updated'))},
            }
        print(f"{row['hull']:9} {len(lst):3}")

    missing = sorted(set(profiles) - set(ships))
    out = {
        '_about': 'Battle force roster from the Naval Vessel Register (https://www.nvr.navy.mil/). '
                  'Generated by tools/nvr_roster.py; do not edit by hand.',
        'fetched': time.strftime('%Y-%m-%d'),
        'count': len(ships),
        'types': types,
        'ships': ships,
    }
    (ROOT / 'data' / 'log' / 'ships.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
    print(f'{len(ships)} ships written; v1 profiles not in the battle force list: {missing or "none"}')


if __name__ == '__main__':
    main()
