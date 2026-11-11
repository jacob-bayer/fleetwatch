import sys,json
mode=sys.argv[1]
t=open('template.html').read()
land=open('node_modules/world-atlas/land-50m.json').read()
ctry=open('node_modules/world-atlas/countries-110m.json').read()
data=open('data.js').read()
if mode=='test':
    libs='<script src="node_modules/d3/dist/d3.min.js"></script><script src="node_modules/topojson-client/dist/topojson-client.min.js"></script>'
else:
    libs='<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"></script><script src="https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js"></script>'
t=t.replace('<!--__LIBS__-->',libs).replace('/*__DATA__*/',data).replace('/*__LAND__*/',land).replace('/*__COUNTRIES__*/',ctry)
open('test.html' if mode=='test' else 'index.html','w').write(t)
