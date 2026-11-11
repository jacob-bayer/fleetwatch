import sys, json, os, base64

mode = sys.argv[1]
t = open('template.html').read()
land = open('node_modules/world-atlas/land-50m.json').read()
ctry = open('node_modules/world-atlas/countries-110m.json').read()

# Core dataset plus optional add-on data files (each defines one const).
data = open('data.js').read()
for fname, const in [('airwings.js', 'AIR_WINGS'), ('leaders_flag.js', 'LEADERS_FLAG'), ('leaders_co.js', 'LEADERS_CO')]:
    data += '\n' + (open(fname).read() if os.path.exists(fname) else f'const {const} = {{}};') + '\n'

# Photos are inlined as data URIs: the hosted page cannot load remote or sibling image files.
MIME = {'.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png'}
photo_data = {}
for sub in ('ships', 'people'):
    d = os.path.join('photos', sub)
    if not os.path.isdir(d):
        continue
    for f in sorted(os.listdir(d)):
        ext = os.path.splitext(f)[1].lower()
        if ext in MIME:
            b64 = base64.b64encode(open(os.path.join(d, f), 'rb').read()).decode()
            photo_data[f'{sub}/{f}'] = f'data:{MIME[ext]};base64,{b64}'
credits_path = os.path.join('photos', 'ships', 'credits.json')
ship_photos = json.load(open(credits_path)) if os.path.exists(credits_path) else {}
data += '\nconst PHOTO_DATA = ' + json.dumps(photo_data) + ';\n'
data += 'const SHIP_PHOTOS = ' + json.dumps(ship_photos, ensure_ascii=False) + ';\n'

if mode == 'test':
    libs = '<script src="node_modules/d3/dist/d3.min.js"></script><script src="node_modules/topojson-client/dist/topojson-client.min.js"></script>'
else:
    libs = '<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"></script><script src="https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js"></script>'
t = t.replace('<!--__LIBS__-->', libs).replace('/*__DATA__*/', data).replace('/*__LAND__*/', land).replace('/*__COUNTRIES__*/', ctry)
out = 'test.html' if mode == 'test' else 'index.html'
open(out, 'w').write(t)
print(f'{out}: {len(t) / 1e6:.1f} MB, {len(photo_data)} photos embedded')
