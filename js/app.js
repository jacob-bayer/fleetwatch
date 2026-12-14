/* Fleetwatch app: map, clustering, inspector, ribbons, popovers and hash routing.
   Reads the data globals defined by the scripts in data/ (see README). */
(function(){
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KCOL = { CSG: 'var(--csg)', ARG: 'var(--arg)', CVN: 'var(--cvn)' };
const KHEX = { CSG: '#4cc9f0', ARG: '#f7b267', CVN: '#9fb0c3' };
const GBY = Object.fromEntries(GROUPS.map(g => [g.id, g]));
const shipGroup = {}; GROUPS.forEach(g => g.ships.forEach(([h]) => { if (!shipGroup[h]) shipGroup[h] = g.id; }));
const SNAPD = new Date(SNAPSHOT.date + 'T12:00:00Z');
const daysOld = d => Math.round((SNAPD - new Date(d + 'T12:00:00Z')) / 864e5);
const isPort = g => g.status === 'inport' || g.status === 'maint';
const STATUS_LBL = { deployed: 'Deployed', underway: 'Underway · training', inport: 'In port', maint: 'Maintenance' };

const state = { center: 150, layers: { tracks: true, fleets: true, home: true }, filter: 'all', q: '', sel: null, ship: null, person: null, k: 1 };
try { const s = JSON.parse(localStorage.getItem('fw-prefs') || '{}'); if (s.center) state.center = s.center; if (s.layers) Object.assign(state.layers, s.layers); } catch (e) {}
const savePrefs = () => { try { localStorage.setItem('fw-prefs', JSON.stringify({ center: state.center, layers: state.layers })); } catch (e) {} };

/* ---------------- ship silhouettes ---------------- */
function silhouette(type, hull, opts = {}) {
  const num = (hull.split('-')[1] || '');
  const id = 'g' + Math.random().toString(36).slice(2, 8);
  const sky = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a3c"/><stop offset=".62" stop-color="#2b3f55"/><stop offset=".62" stop-color="#0f1e2c"/><stop offset="1" stop-color="#08121b"/></linearGradient>
  <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6b7a"/><stop offset="1" stop-color="#3a4552"/></linearGradient></defs>
  <rect width="400" height="200" fill="url(#${id}s)"/>
  <g opacity=".25" stroke="#4b6680" stroke-width="1">${[132,142,154,168,184].map((y,i)=>`<path d="M0 ${y} Q100 ${y-2} 200 ${y} T400 ${y}" fill="none" stroke-dasharray="${8+i*4} ${10+i*6}"/>`).join('')}</g>`;
  const H = `fill="url(#${id}h)"`, S = 'fill="#4a5664"', D = 'fill="#2c3540"', M = 'stroke="#6b7a8a" stroke-width="2" fill="none"';
  let ship = '', bowX = 340, wl = 124, nY = 116;
  switch (type) {
    case 'CVN':
      ship = `<path d="M18 98 L372 98 L388 92 L366 122 L40 124 L26 112 Z" ${H}/>
      <path d="M10 92 L390 92 L390 99 L10 99 Z" ${D}/>
      <rect x="236" y="58" width="34" height="34" ${S}/><rect x="244" y="44" width="18" height="15" ${S}/>
      <path d="M253 44 V24 M246 30 H260 M248 36 H258" ${M}/>
      ${[40,80,120,170,300,340].map(x=>`<path d="M${x} 90 l10 -4 l12 0 l-4 4 z" fill="#3c4855"/>`).join('')}`;
      bowX = 350; nY = 114; break;
    case 'LHD':
      ship = `<path d="M30 96 L358 96 L380 90 L356 124 L46 124 L34 112 Z" ${H}/>
      <path d="M22 90 L382 90 L382 97 L22 97 Z" ${D}/>
      <rect x="190" y="48" width="58" height="42" ${S}/><rect x="204" y="34" width="30" height="15" ${S}/>
      <path d="M219 34 V16 M211 22 H227" ${M}/><rect x="252" y="64" width="16" height="26" ${S}/>
      <path d="M70 88 l14 -5 l14 0 l-5 5z M120 88 l14 -5 l14 0 l-5 5z" fill="#3c4855"/>`;
      bowX = 336; nY = 112; break;
    case 'LPD':
      ship = `<path d="M24 104 L352 104 L384 92 L360 126 L40 126 L28 116 Z" ${H}/>
      <rect x="24" y="98" width="110" height="7" ${D}/>
      <path d="M134 104 L134 70 L300 70 L320 104 Z" ${S}/>
      <path d="M150 70 L162 22 L176 22 L184 70 Z" fill="#56636f"/><path d="M262 70 L272 30 L284 30 L292 70 Z" fill="#56636f"/>
      <rect x="196" y="56" width="40" height="14" ${S}/>`;
      bowX = 330; nY = 118; break;
    case 'LSD':
      ship = `<path d="M22 104 L350 104 L382 92 L358 126 L38 126 L26 116 Z" ${H}/>
      <rect x="22" y="96" width="170" height="8" ${D}/>
      <path d="M190 104 L190 66 L300 66 L318 104 Z" ${S}/><rect x="214" y="50" width="54" height="16" ${S}/>
      <path d="M240 50 V22 M230 30 H250" ${M}/><path d="M90 96 L120 54 M120 54 L126 60" stroke="#6b7a8a" stroke-width="3" fill="none"/>`;
      bowX = 330; nY = 118; break;
    case 'CG':
      ship = `<path d="M30 106 L346 106 L382 94 L356 126 L46 126 L34 116 Z" ${H}/>
      <path d="M150 106 L150 72 L210 72 L216 106 Z" ${S}/><path d="M232 106 L232 66 L296 66 L304 106 Z" ${S}/>
      <rect x="240" y="52" width="34" height="14" ${S}/><path d="M256 52 V20 M246 28 H266 M249 36 H263" ${M}/>
      <path d="M176 72 V44 M168 50 H184" ${M}/><rect x="190" y="60" width="12" height="12" fill="#3c4855"/>
      <rect x="318" y="98" width="16" height="8" fill="#56636f"/><rect x="66" y="98" width="16" height="8" fill="#56636f"/>`;
      bowX = 330; nY = 118; break;
    default: // DDG
      ship = `<path d="M34 106 L346 106 L384 94 L358 126 L50 126 L38 116 Z" ${H}/>
      <path d="M196 106 L196 68 L286 68 L298 106 Z" ${S}/><rect x="226" y="52" width="40" height="16" ${S}/>
      <path d="M246 52 L242 20 M236 28 H256 M238 36 H254" ${M}/><rect x="170" y="78" width="18" height="28" fill="#3c4855"/>
      <rect x="318" y="98" width="16" height="8" fill="#56636f"/><path d="M100 104 h40 v-6 h-40z" fill="#3c4855"/>`;
      bowX = 330; nY = 118;
  }
  const label = opts.label === false ? '' : `<text x="${bowX}" y="${nY}" font-family="IBM Plex Mono,monospace" font-weight="600" font-size="15" fill="#dfe7ef" text-anchor="middle">${num}</text>`;
  return `<svg viewBox="${opts.thumb ? '30 40 340 150' : '0 0 400 200'}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${sky}<g transform="translate(0,22)">${ship}${label}<path d="M0 126 H400" stroke="#26394d" stroke-width="1"/></g></svg>`;
}
const userPhoto = hull => { try { return localStorage.getItem('fw-photo-' + hull); } catch (e) { return null; } };
const shipPhoto = h => { const p = SHIP_PHOTOS[h]; return p && PHOTO_SRC['ships/' + p.file] ? p : null; };
const photoHTML = (h, opts) => {
  const u = userPhoto(h); if (u) return `<img src="${u}" alt="">`;
  const p = shipPhoto(h); if (p) return `<img src="${PHOTO_SRC['ships/' + p.file]}" alt="${esc(SHIPS[h].name)}">`;
  return silhouette(SHIPS[h].type, h, opts);
};

/* ---------------- people & air wings ---------------- */
// Leadership is hidden for now (see CLAUDE.md): index.html doesn't load data/leaders_*.js, so these are empty and
// the leadership sections, commanding officers, person pages and people search don't appear.
const FLAG_PEOPLE = typeof LEADERS_FLAG === 'undefined' ? {} : LEADERS_FLAG;
const CO_PEOPLE = typeof LEADERS_CO === 'undefined' ? {} : LEADERS_CO;
const PEOPLE = Object.assign({}, FLAG_PEOPLE, CO_PEOPLE);
const ROLE_ORDER = { csg: 0, esg: 1, desron: 2, cvw: 3, phibron: 4, meu: 5, co: 6 };
const byRole = (a, b) => (ROLE_ORDER[a[1].role] ?? 9) - (ROLE_ORDER[b[1].role] ?? 9);
const initials = n => { const w = n.split(/\s+/).filter(x => /^[A-Z]/.test(x)); return (w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : ''); };
const avatar = p => { const src = p.photo && PHOTO_SRC[p.photo]; return `<span class="av">${src ? `<img src="${src}" alt="">` : esc(initials(p.name))}</span>`; };
const personCard = (id, p) => `<button class="pcard" data-p="${id}">${avatar(p)}<span style="min-width:0"><span class="pn">${esc(p.rank)} ${esc(p.name)}</span><span class="pb">${esc(p.billet)}</span></span><span class="conf ${esc(p.conf)}">${esc(p.conf)}</span></button>`;
const srcLinks = list => (list || []).map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)} ↗</a>`).join('');
const wingsFor = (key, val) => Object.entries(AIR_WINGS).filter(([, w]) => w[key] === val);
function wingHTML(wid, w) {
  const cag = Object.entries(FLAG_PEOPLE).find(([, p]) => p.wing === wid);
  return `<div class="wing">
    <div class="wt"><span class="wn">${esc(w.name)}</span><span class="wm">${w.tail ? esc(w.tail) + ' · ' : ''}${w.status === 'embarked' ? 'embarked' : 'ashore'}</span></div>
    ${w.home ? `<div class="ws">${esc(w.home)}</div>` : ''}
    ${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}
    <div class="sqs">${(w.squadrons || []).map(s => `<div class="sq"><span class="id">${esc(s.id)}</span><span><span class="ac">${esc(s.aircraft)}</span>${s.nick ? ` <span class="nk">· ${esc(s.nick)}</span>` : ''}${s.conf === 'reported' ? ' <span class="conf reported">reported</span>' : ''}</span>${s.role ? `<span class="rl">${esc(s.role)}</span>` : ''}</div>`).join('')}</div>
    ${cag ? `<div style="margin-top:8px">${personCard(cag[0], cag[1])}</div>` : ''}
    ${w.src && w.src.length ? `<div class="srcs">${srcLinks(w.src)}</div>` : ''}
  </div>`;
}

/* ---------------- ribbons ---------------- */
function ribbonBg(code) {
  const a = AWARD_TYPES[code]; if (!a || a.trophy) return '';
  const n = a.stripes.length, step = 100 / n;
  return 'linear-gradient(' + (a.horizontal ? '180deg' : '90deg') + ',' + a.stripes.map((c, i) => `${c} ${(i * step).toFixed(2)}% ${((i + 1) * step).toFixed(2)}%`).join(',') + ')';
}
const CUP_SVG = `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2h8v3a4 4 0 0 1-8 0zM4 3H2v1.5a2.5 2.5 0 0 0 2.3 2.5M12 3h2v1.5A2.5 2.5 0 0 1 11.7 7M8 9v3M5 14h6" stroke="#3b2a05" stroke-width="1.4" fill="none"/></svg>`;
function ribbonEl(h, i, aw) {
  const a = AWARD_TYPES[aw.code];
  if (a.trophy) return `<button class="rib cup" data-h="${h}" data-i="${i}" aria-label="${esc(aw.title)}">${CUP_SVG}${aw.conf === 'reported' ? '<span class="rp"></span>' : ''}</button>`;
  return `<button class="rib" style="background:${ribbonBg(aw.code)}" data-h="${h}" data-i="${i}" aria-label="${esc(aw.title)}">${a.mark ? `<span class="mk2">${a.mark}</span>` : ''}${aw.conf === 'reported' ? '<span class="rp"></span>' : ''}</button>`;
}
function miniRack(h) {
  const aw = SHIPS[h].honors.filter(x => x.kind === 'award');
  return aw.slice(0, 5).map(x => AWARD_TYPES[x.code].trophy ? `<i style="background:linear-gradient(90deg,#b88a2b,#f1d27a)"></i>` : `<i style="background:${ribbonBg(x.code)}"></i>`).join('');
}

/* ---------------- header stats ---------------- */
function renderStats() {
  const dep = GROUPS.filter(g => g.status === 'deployed');
  const csg = dep.filter(g => g.kind === 'CSG').length, arg = dep.filter(g => g.kind === 'ARG').length;
  const ships = dep.reduce((s, g) => s + g.ships.length, 0);
  const cvnAvail = GROUPS.filter(g => SHIPS[g.flag].type === 'CVN');
  const cvAtSea = cvnAvail.filter(g => !isPort(g)).length;
  $('#stats').innerHTML = `
    <div class="stat csg"><div class="v">${csg}</div><div class="k">CSGs deployed</div></div>
    <div class="stat arg"><div class="v">${arg}</div><div class="k">ARGs deployed</div></div>
    <div class="stat"><div class="v">${ships}</div><div class="k">Ships in groups</div></div>
    <div class="stat"><div class="v">${cvAtSea}<span style="color:var(--dim);font-size:13px">/${cvnAvail.length}</span></div><div class="k">Carriers at sea</div></div>`;
  $('#snapdate').textContent = SNAPSHOT.label;
  $('#mapasof').textContent = `Snapshot ${SNAPSHOT.label} · `;
}

/* ---------------- rail ---------------- */
function matches(g) {
  if (!g) return state.filter === 'all';
  if (state.filter === 'CSG' && g.kind !== 'CSG') return false;
  if (state.filter === 'ARG' && g.kind !== 'ARG') return false;
  if (state.filter === 'CVN' && !g.ships.some(([h]) => SHIPS[h].type === 'CVN')) return false;
  return true;
}
// Chip filter applied to a single ship / person, so search results agree with the list and the map.
// Ships no longer assigned to any group (and their COs) have nowhere to open, so they never appear in results.
const inGroup = h => !!(SHIPS[h] && GBY[shipGroup[h]]);
const personInGroup = p => p.hull ? inGroup(p.hull) : !!GBY[p.group];
const shipOK = h => inGroup(h) && (state.filter === 'CVN' ? SHIPS[h].type === 'CVN' : matches(GBY[shipGroup[h]]));
const personOK = p => p.hull ? shipOK(p.hull) : !!GBY[p.group] && matches(GBY[p.group]);
const FILTER_LBL = { CSG: 'Strike groups', ARG: 'Amphibious', CVN: 'Carriers' };
// Match words in order, ignoring punctuation and spacing ("ddg 120", "ddg-120", "ddg120", "h.w. bush" all hit).
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
function search() {
  const nq = norm(state.q.trim()); if (!nq) return null;
  const hit = s => norm(s).includes(nq);
  const all = {
    gs: GROUPS.filter(g => hit(g.name + ' ' + g.short + ' ' + (g.desig || '') + ' ' + g.place + ' ' + (g.embarked || ''))),
    ss: Object.entries(SHIPS).filter(([h, s]) => inGroup(h) && [h, s.name, s.cls, s.nick || ''].some(hit)),
    ps: Object.entries(PEOPLE).filter(([, p]) => personInGroup(p) && hit(p.name + ' ' + p.billet)),
  };
  const r = { gs: all.gs.filter(matches), ss: all.ss.filter(([h]) => shipOK(h)), ps: all.ps.filter(([, p]) => personOK(p)) };
  r.hidden = all.gs.length + all.ss.length + all.ps.length - (r.gs.length + r.ss.length + r.ps.length);
  // Groups the map should keep lit: matched groups plus the groups of matched ships and people.
  r.ids = new Set([...r.gs.map(g => g.id), ...r.ss.map(([h]) => shipGroup[h]), ...r.ps.map(([, p]) => p.hull ? shipGroup[p.hull] : p.group).filter(Boolean)]);
  return r;
}
// What the map shows at full strength: groups passing the chip filter and, while searching, the search.
let searchHits = null;
const visibleOnMap = g => matches(g) && (!searchHits || searchHits.ids.has(g.id));
function itemHTML(g) {
  const age = daysOld(g.asOf);
  return `<div class="item ${state.sel === g.id ? 'sel' : ''} ${isPort(g) ? 'dim' : ''}" data-g="${g.id}">
    <span class="badge b-${g.kind}">${g.kind}</span>
    <div style="min-width:0"><div class="nm">${esc(g.name)}</div><div class="sub">${esc(g.place)}</div></div>
    <div class="meta">${g.ships.length > 1 ? g.ships.length + ' ships' : SHIPS[g.flag] ? g.flag : ''}<br>${age <= 0 ? 'current' : age + 'd old'}</div></div>`;
}
function renderList() {
  searchHits = search();
  const r = searchHits, fl = FILTER_LBL[state.filter];
  let html = '';
  if (r) {
    const { gs, ss, ps } = r;
    if (gs.length) html += `<div class="sec"><span>Groups</span><span>${gs.length}</span></div>` + gs.map(itemHTML).join('');
    if (ss.length) html += `<div class="sec"><span>Ships</span><span>${ss.length}</span></div>` + ss.map(([h, s]) =>
      `<div class="ship-hit" data-s="${h}"><span class="badge b-${GBY[shipGroup[h]].kind}" style="min-width:40px;text-align:center">${s.type}</span><div><div style="font-weight:600;font-size:13px">${esc(s.name)}</div><div class="h">${h} · ${esc(GBY[shipGroup[h]].short)}</div></div></div>`).join('');
    if (ps.length) html += `<div class="sec"><span>People</span><span>${ps.length}</span></div>` + ps.sort(byRole).map(([id, p]) =>
      `<div class="ship-hit" data-p="${id}">${avatar(p)}<div style="min-width:0"><div style="font-weight:600;font-size:13px">${esc(p.rank)} ${esc(p.name)}</div><div class="h" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.billet)}</div></div></div>`).join('');
    const more = r.hidden ? `<button class="linkbtn" data-act="allf">Show ${r.hidden} more in All</button>` : '';
    if (!html) html = `<div class="empty" style="margin:12px 6px">No ${fl ? esc(fl.toLowerCase()) + ' match' : 'group or ship matches'} “${esc(state.q)}”.${more ? '<br>' + more : ''}</div>`;
    else if (more) html += `<div class="fnote">${r.hidden} match${r.hidden > 1 ? 'es' : ''} hidden by the ${esc(fl)} filter · ${more}</div>`;
  } else {
    const secs = [['Deployed', g => g.status === 'deployed'], ['Underway', g => g.status === 'underway'], ['In port & maintenance', isPort]];
    secs.forEach(([t, fn]) => { const gs = GROUPS.filter(g => fn(g) && matches(g)); if (gs.length) html += `<div class="sec"><span>${t}</span><span>${gs.length}</span></div>` + gs.map(itemHTML).join(''); });
    if (!html) html = `<div class="empty" style="margin:12px 6px">No ${esc((fl || 'groups').toLowerCase())} in this snapshot.</div>`;
  }
  $('#list').innerHTML = html;
}
function renderTheater() {
  const dep = GROUPS.filter(g => g.status === 'deployed' || g.status === 'underway');
  const by = {}; dep.forEach(g => (by[g.fleet] = by[g.fleet] || []).push(g));
  const max = Math.max(...Object.values(by).map(a => a.length), 1);
  $('#theater').innerHTML = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([f, gs]) =>
    `<div class="trow"><span>${f}</span><div class="bar">${gs.map(g => `<span title="${esc(g.name)}" style="width:${100 / max}%;background:${KHEX[g.kind]};border-right:2px solid var(--panel)"></span>`).join('')}</div><span class="n">${gs.length}</span></div>`).join('');
}

/* ---------------- map ---------------- */
const svg = d3.select('#map');
const world = svg.append('g');
const overlay = svg.append('g');
// Coastline: at world view, the simple 110m outline, merged from the country shapes already loaded. Zoomed in past
// LAND_DETAIL_K, the detailed 50m one. Its file (data/geo/land-50m.js, 545 KB) loads the first time it's needed, and
// the swap happens when a zoom or pan ends, never mid-gesture. The 50m outline costs about twice the GPU time per frame.
const LAND_DETAIL_K = 1.6;
const land110 = topojson.merge(TOPO_COUNTRIES, TOPO_COUNTRIES.objects.countries.geometries);
let land50 = null, land50Loading = false;
const borders = topojson.mesh(TOPO_COUNTRIES, TOPO_COUNTRIES.objects.countries, (a, b) => a !== b);
const grat = d3.geoGraticule10();
let projection, path, W = 0, H = 0, transform = d3.zoomIdentity;
// Sizes read by the label placement and flyTo. Reading them inside the zoom handler made the browser redo layout
// mid-frame on every zoom and pan event, so readLayout() keeps them, whenever the map's box changes size: on resize,
// and on phones when the wrapping header grows as the web fonts load (no resize event fires then).
let INSP_W = 0, MAP_TOP = 0, ZOOM_BOX = null;
function readLayout() {
  const r = $('#mapwrap').getBoundingClientRect(); MAP_TOP = r.top;
  INSP_W = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--insp')) + 24;
  // the zoom buttons float over the map's top-left corner: labels treat them as an obstacle
  const zb = document.querySelector('.zoombtns')?.getBoundingClientRect();
  ZOOM_BOX = zb && zb.width ? { id: '_zoom', x: zb.left - r.left - 4, y: zb.top - r.top - 4, w: zb.width + 8, h: zb.height + 8 } : null;
}
new ResizeObserver(readLayout).observe($('#mapwrap'));
const SEAS = [['Pacific Ocean', [-150, 5]], ['Pacific Ocean', [170, 30]], ['Atlantic Ocean', [-35, 25]], ['Indian Ocean', [78, -18]], ['Arabian Sea', [63, 12]], ['South China Sea', [114, 14]], ['Philippine Sea', [132, 18]], ['Mediterranean', [18, 34]], ['Caribbean', [-75, 15]]];

const zoom = d3.zoom().scaleExtent([1, 14]).on('zoom', e => { transform = e.transform; world.attr('transform', transform); state.k = transform.k; placeOverlay(); hideTip(); })
  .on('end', () => showLandDetail());
svg.call(zoom).on('dblclick.zoom', null);
svg.on('click', e => { if (e.target === svg.node() || e.target.closest('.world-bg')) { /* background click */ } });

function setupProjection() {
  const r = $('#mapwrap').getBoundingClientRect(); W = r.width; H = r.height;
  readLayout();
  projection = d3.geoNaturalEarth1().rotate([-state.center, 0]).fitExtent([[24, 30], [W - 24, H - 30]], { type: 'Sphere' });
  path = d3.geoPath(projection);
  // Extra room on the right so flyTo can centre an edge group in the space left of the open inspector.
  zoom.translateExtent([[-W * 0.25, -H * 0.25], [W * 1.25 + INSP_W, H * 1.25]]).extent([[0, 0], [W, H]]);
}
function drawWorld() {
  world.selectAll('*').remove();
  const bg = world.append('g').attr('class', 'world-bg');
  bg.append('path').datum({ type: 'Sphere' }).attr('class', 'sphere').attr('d', path);
  bg.append('path').datum(grat).attr('class', 'grat').attr('d', path);
  bg.append('path').datum(land110).attr('class', 'land land110').attr('d', path);
  bg.append('path').datum(borders).attr('class', 'border').attr('d', path);
  if (land50) addLand50();
  const tg = world.append('g').attr('class', 'tracks').style('display', state.layers.tracks ? null : 'none');
  GROUPS.filter(g => g.track && g.track.length > 1).forEach(g => {
    tg.append('path').datum({ type: 'LineString', coordinates: g.track.map(t => [t[0], t[1]]) })
      .attr('class', 'track' + (state.sel === g.id ? ' hi' : '')).attr('data-g', g.id).attr('stroke', KHEX[g.kind]).attr('d', path);
  });
  world.attr('transform', transform);
  showLandDetail();
}
// The 50m path goes in under the borders, hidden, and is projected only when first shown (projecting it takes ~16 ms).
const addLand50 = () => world.select('.world-bg').insert('path', '.border').datum(land50).attr('class', 'land land50').style('display', 'none');
function showLandDetail() {
  const detailed = transform.k >= LAND_DETAIL_K;
  if (detailed && !land50) return loadLand50();
  const l50 = world.select('.land50');
  if (detailed && !l50.empty() && !l50.attr('d')) l50.attr('d', path);
  l50.style('display', detailed ? null : 'none');
  world.select('.land110').style('display', detailed && !l50.empty() ? 'none' : null);
}
function loadLand50() {
  if (land50Loading) return;
  land50Loading = true;
  const s = document.createElement('script');
  s.src = 'data/geo/land-50m.js';
  s.onload = () => { land50 = topojson.feature(TOPO_LAND, TOPO_LAND.objects.land); addLand50(); showLandDetail(); };
  s.onerror = () => { land50Loading = false; s.remove(); }; // keep the 110m outline; try again on the next zoom
  document.head.appendChild(s);
}
// Selecting a group only changes which route is bright: toggle the class rather than redraw the coastline.
const highlightTrack = () => world.selectAll('.track').classed('hi', function () { return this.dataset.g === state.sel; });
const P = ll => { const p = projection(ll); return p ? transform.apply(p) : null; };

function markerSymbol(g, sel) {
  const c = KHEX[g.kind];
  if (isPort(g)) return `<rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(45)" fill="#0c131b" stroke="${c}" stroke-width="1.5"/>`;
  if (g.kind === 'CSG') return `<path d="M0 -11 L11 0 L0 11 L-11 0Z" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="2"/><path d="M-4 0 H4" stroke="${sel ? '#06101a' : c}" stroke-width="2"/>`;
  if (g.kind === 'ARG') return `<path d="M0 -11 L11 8 L-11 8Z" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><circle cy="2" r="2.2" fill="${sel ? '#06101a' : c}"/>`;
  return `<circle r="8" fill="${sel ? c : '#0c131b'}" stroke="${c}" stroke-width="2"/><circle r="2.5" fill="${sel ? '#06101a' : c}"/>`;
}
function placeOverlay() {
  overlay.selectAll('*').remove();
  const k = transform.k;
  // fleet area labels
  if (state.layers.fleets) {
    const fl = overlay.append('g');
    FLEETS.forEach(f => { const p = P(f.p); if (p) fl.append('text').attr('class', 'fleetlbl').attr('x', p[0]).attr('y', p[1]).attr('text-anchor', 'middle').style('font-size', Math.min(12 + k * 1.5, 20) + 'px').text(f.n); });
  }
  if (k > 1.6) {
    const sl = overlay.append('g');
    SEAS.forEach(([n, ll]) => { const p = P(ll); if (p && p[0] > 0 && p[0] < W) sl.append('text').attr('class', 'sealbl').attr('x', p[0]).attr('y', p[1]).attr('text-anchor', 'middle').text(n); });
  }
  // track waypoints for selected
  const sg = state.sel && GBY[state.sel];
  if (sg && state.layers.tracks && sg.track.length > 1) {
    const wg = overlay.append('g');
    sg.track.forEach((t, i) => {
      if (i === sg.track.length - 1 || !t[3]) return;
      const p = P([t[0], t[1]]); if (!p) return;
      const w = wg.append('g').attr('class', 'wp').attr('transform', `translate(${p[0]},${p[1]})`);
      w.append('circle').attr('r', 3.5).attr('stroke', KHEX[sg.kind]);
      w.append('text').attr('x', 7).attr('y', -6).text(`${t[2]} · ${t[3]}`);
    });
  }
  // markers (offset co-located; cluster nearby at-sea groups)
  const shown = GROUPS.filter(g => (state.layers.home || !isPort(g) || state.sel === g.id));
  const slot = {};
  const mg = overlay.append('g');
  const clusters = [];
  const obst = [], labels = []; let selAt = null; // screen-space boxes labels must avoid; label jobs placed after every marker is down
  if (sg && state.layers.tracks) sg.track.forEach((t, i) => { if (i < sg.track.length - 1 && t[3]) { const p = P([t[0], t[1]]); if (p) obst.push({ x: p[0] - 4, y: p[1] - 16, w: 12 + 5.6 * (t[2] + ' · ' + t[3]).length, h: 20 }); } });
  shown.filter(g => !isPort(g)).forEach(g => {
    const p = P(g.pos); if (!p) return;
    const c = clusters.find(c => Math.hypot(c.x - p[0], c.y - p[1]) < 46);
    if (c) { c.m.push(g); c.x = (c.x * (c.m.length - 1) + p[0]) / c.m.length; c.y = (c.y * (c.m.length - 1) + p[1]) / c.m.length; }
    else clusters.push({ x: p[0], y: p[1], m: [g] });
  });
  const clustered = new Set();
  clusters.filter(c => c.m.length > 1 && !c.m.some(g => g.id === state.sel)).forEach((c, ci) => {
    c.m.forEach(g => clustered.add(g.id));
    const dim = !c.m.some(visibleOnMap);
    const cg = mg.append('g').attr('class', 'mk cluster' + (dim ? ' dimmed' : '')).attr('transform', `translate(${c.x},${c.y})`);
    cg.append('circle').attr('class', 'ring').attr('r', 23).attr('stroke', '#dbe5ef');
    cg.append('circle').attr('r', 24).attr('fill', 'transparent');
    cg.append('circle').attr('r', 15).attr('fill', '#0c131b').attr('stroke', '#dbe5ef').attr('stroke-width', 1.5);
    const kinds = c.m.map(g => g.kind);
    c.m.forEach((g, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / c.m.length; cg.append('circle').attr('cx', 15 * Math.cos(a)).attr('cy', 15 * Math.sin(a)).attr('r', 3.5).attr('fill', KHEX[g.kind]); });
    cg.append('text').attr('text-anchor', 'middle').attr('y', 4.5).attr('font-family', 'IBM Plex Mono').attr('font-weight', 600).attr('font-size', 13).attr('fill', '#dbe5ef').text(c.m.length);
    const id = 'c' + ci; obst.push({ id, x: c.x - 19, y: c.y - 19, w: 38, h: 38 });
    labels.push({ id, m: cg, x: c.x, y: c.y, r: 19, pri: dim ? 4 : 1, opt: dim,
      l1: c.m.map(g => g.short.replace(/ (CSG|ARG)$/, '')).join(' · '),
      l2: `${kinds.filter(k => k === 'CSG').length} CSG · ${kinds.filter(k => k === 'ARG').length} ARG · ${c.m[0].fleet} — tap to expand` });
    cg.on('pointerenter', e => { if (e.pointerType === 'mouse') showClusterTip(c.m, e); }).on('pointermove', e => { if (e.pointerType === 'mouse') moveTip(e); }).on('pointerleave', hideTip)
      .on('click', e => { e.stopPropagation(); hideTip(); const k = Math.min(14, transform.k * 3); const [px, py] = transform.invert([c.x, c.y]); svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W / 2 - k * px, H / 2 - k * py).scale(k)); });
  });
  shown.forEach(g => {
    if (clustered.has(g.id)) return;
    let p = P(g.pos); if (!p) return;
    const key = Math.round(g.pos[0] * 2) + ':' + Math.round(g.pos[1] * 2);
    const n = slot[key] = (slot[key] || 0) + 1;
    const dy = (n - 1) * 20;
    const sel = state.sel === g.id, port = isPort(g);
    const dim = !sel && (!visibleOnMap(g) || !!state.sel);
    const m = mg.append('g').attr('class', 'mk' + (dim ? ' dimmed' : '')).attr('data-g', g.id).attr('transform', `translate(${p[0]},${p[1] + dy})`);
    if (g.status === 'deployed') m.append('circle').attr('class', 'ring').attr('r', 19).attr('stroke', KHEX[g.kind]);
    m.append('circle').attr('r', 22).attr('fill', 'transparent');
    m.append('g').html(markerSymbol(g, sel));
    const r = port ? 7 : 12, y = p[1] + dy;
    obst.push({ id: g.id, x: p[0] - r, y: y - r, w: 2 * r, h: 2 * r });
    if (!port || k > 2.2 || sel)
      labels.push({ id: g.id, m, x: p[0], y, r: port ? 7 : 13, pri: sel ? 0 : (port ? 2 : 1) + (dim ? 3 : 0), opt: !sel && (port || dim),
        l1: g.short, l2: port ? null : `${g.ships.length} ship${g.ships.length > 1 ? 's' : ''} · ${g.fleet}` });
    if (sel) selAt = [g, [p[0], y]];
  });
  if (selAt) drawFormation(selAt[0], selAt[1], obst); // after all markers, so the ring can swing clear of them
  placeLabels(labels, obst);
  mg.selectAll('.mk:not(.cluster)').on('pointerenter', (e) => { if (e.pointerType === 'mouse') showTip(e.currentTarget.dataset.g, e); })
    .on('pointermove', e => { if (e.pointerType === 'mouse') moveTip(e); })
    .on('pointerleave', hideTip)
    .on('click', e => { e.stopPropagation(); selectGroup(e.currentTarget.dataset.g, true); });
  // bring selected to top
  mg.selectAll('.mk').filter(function () { return this.dataset.g === state.sel; }).raise();
  overlay.select('.formation').raise();
}
/* Label placement: greedy, highest priority first. Each label tries spots around its marker (right first, as before),
   then spots further out joined by a leader line, and takes the first one that hits no marker, formation node or
   label already placed. A low-priority label (in port / dimmed) with no clear spot is dropped (its tooltip remains);
   others take the least-overlapping spot, first trying without their second line. Re-run on every zoom/pan. */
const textWCache = {};
const textW = (el, cls, s) => textWCache[cls + '|' + s] ??= el.getComputedTextLength();
function labelBounds() {
  // Keep labels out from under the open inspector (side panel on desktop, bottom sheet on phones).
  if (!state.sel) return [2, 2, W - 2, H - 2];
  if (matchMedia('(max-width:820px)').matches) return [2, 2, W - 2, Math.max(80, innerHeight * (1 - SHEET) - 8 - MAP_TOP)];
  return [2, 2, W - INSP_W - 2, H - 2];
}
const overlapA = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function placeLabels(labels, obst) {
  const B = labelBounds(), placed = [];
  if (ZOOM_BOX) obst.push(ZOOM_BOX);
  labels.sort((a, b) => a.pri - b.pri).forEach(L => {
    const t1 = L.m.append('text').attr('class', 'lbl').text(L.l1);
    const t2 = L.l2 ? L.m.append('text').attr('class', 'lbl2').text(L.l2) : null;
    const w1 = textW(t1.node(), 'lbl', L.l1), w2 = t2 ? textW(t2.node(), 'lbl2', L.l2) : 0;
    const inB = L.x >= B[0] && L.x <= B[2] && L.y >= B[1] && L.y <= B[3];
    const cost = b => {
      let o = 0;
      for (const q of placed) o += overlapA(b, q);
      for (const q of obst) if (q.id !== L.id) o += overlapA(b, q);
      const ob = inB ? b.w * b.h - overlapA(b, { x: B[0], y: B[1], w: B[2] - B[0], h: B[3] - B[1] }) : 0;
      return o + ob * 0.6;
    };
    const tryLines = two => {
      const w = Math.max(w1, two ? w2 : 0) + 2, h = two ? 28 : 16, r = L.r, g = r + 3, tr = two ? -14 : -8, d = r * 0.7;
      // [box-left, box-top, text-anchor] relative to the marker; ring 0 hugs it, rings 1-2 need a leader line
      const ring = e => [[g + e, tr, 's'], [-g - e - w, tr, 'e'], [d + e * .7, -d - h - e * .7, 's'], [d + e * .7, d + e * .7, 's'],
        [-w / 2, -g - h - e, 'm'], [-w / 2, g + e, 'm'], [-d - w - e * .7, -d - h - e * .7, 'e'], [-d - w - e * .7, d + e * .7, 'e']];
      let best = null;
      [0, 22, 46].forEach((e, ri) => ring(e).forEach(([bx, by, an], ci) => {
        if (best && best.c === 0) return;
        const box = { x: L.x + bx, y: L.y + by, w, h }, c = cost(box);
        if (!best || c + (ri * 8 + ci) * 0.01 < best.c + best.pen) best = { c, pen: (ri * 8 + ci) * 0.01, bx, by, an, w, h, e, box };
      }));
      return best;
    };
    let best = tryLines(!!t2);
    if (best.c > 0 && t2) { const b1 = tryLines(false); if (b1.c < best.c * 0.5) { best = b1; t2.remove(); } }
    if (best.c > 0 && L.opt) { t1.remove(); if (t2) t2.remove(); return; }
    const { bx, by, an, w, h } = best;
    const tx = an === 's' ? bx + 1 : an === 'e' ? bx + w - 1 : bx + w / 2, anchor = { s: 'start', e: 'end', m: 'middle' }[an];
    t1.attr('x', tx).attr('y', by + 12).attr('text-anchor', anchor);
    if (t2 && t2.node().isConnected) t2.attr('x', tx).attr('y', by + 25).attr('text-anchor', anchor);
    if (best.e) {
      // leader from the marker's edge to the nearest point of the label box
      const nx = Math.max(bx, Math.min(0, bx + w)), ny = Math.max(by, Math.min(0, by + h)), len = Math.hypot(nx, ny) || 1;
      L.m.insert('line', 'text').attr('class', 'leader').attr('x1', nx / len * (L.r + 1)).attr('y1', ny / len * (L.r + 1)).attr('x2', nx).attr('y2', ny);
    }
    placed.push(best.box);
  });
}
function drawFormation(g, c, obst) {
  if (g.ships.length < 2) return;
  const esc_ = g.ships.filter(([h]) => h !== g.flag);
  const R = 84, fg = overlay.append('g').attr('class', 'formation');
  const n = esc_.length;
  const ang = (i, rot) => (rot + (n === 1 ? 180 : 70 + 230 * i / (n - 1))) * Math.PI / 180;
  // Schematic ring: keep the usual orientation unless an escort node would sit on another group's marker; then
  // rotate it to the nearest orientation with the least overlap.
  let rot = 0;
  if (obst) {
    const hitAt = r => esc_.reduce((s, _, i) => { const x = c[0] + R * Math.cos(ang(i, r)), y = c[1] + R * Math.sin(ang(i, r)); return s + obst.reduce((t, q) => q.id !== g.id ? t + overlapA({ x: x - 20, y: y - 20, w: 40, h: 54 }, q) : t, 0); }, 0);
    let best = Infinity;
    for (const r of [0, 20, -20, 40, -40, 60, -60, 90, -90, 120, -120, 180]) { const h = hitAt(r); if (h < best - 1) { best = h; rot = r; } if (!h) break; }
  }
  esc_.forEach(([h, conf], i) => {
    const a = ang(i, rot);
    const x = c[0] + R * Math.cos(a), y = c[1] + R * Math.sin(a);
    fg.append('line').attr('class', 'form-line').attr('x1', c[0]).attr('y1', c[1]).attr('x2', x).attr('y2', y);
    const s = SHIPS[h], col = KHEX[g.kind];
    if (obst) obst.push({ x: x - 20, y: y - 20, w: 40, h: 58 });
    const node = fg.append('g').attr('class', 'fnode').attr('transform', `translate(${x},${y})`).attr('data-s', h);
    node.append('circle').attr('class', 'bg').attr('r', 19).attr('stroke', col)
      .attr('stroke-dasharray', conf === 'reported' ? '4 3' : conf === 'unconfirmed' ? '1.5 3' : null).attr('stroke-opacity', conf === 'unconfirmed' ? .6 : 1);
    node.append('text').attr('text-anchor', 'middle').attr('y', 4).attr('font-family', 'IBM Plex Mono').attr('font-size', 10).attr('font-weight', 600).attr('fill', col).text(s.type);
    node.append('text').attr('text-anchor', 'middle').attr('y', 33).attr('class', 'lbl2').style('font-size', '10px').style('fill', '#b8c6d4').text(h);
    node.on('click', e => { e.stopPropagation(); openShip(h); })
      .on('pointerenter', e => { if (e.pointerType === 'mouse') showShipTip(h, e); })
      .on('pointermove', e => { if (e.pointerType === 'mouse') moveTip(e); }).on('pointerleave', hideTip);
  });
}

/* ---------------- tooltip ---------------- */
const tip = $('#tip');
function showTip(id, e) {
  const g = GBY[id];
  tip.innerHTML = `<div class="t1"><span class="badge b-${g.kind}">${g.kind}</span>${esc(g.name)}</div>
    <div class="t2">${esc(g.place)}</div>
    ${g.desig ? `<div class="t2" style="color:var(--dim)">${esc(g.desig)}</div>` : ''}
    <div class="hulls">${g.ships.map(([h]) => `<span>${h}</span>`).join('')}</div>
    <div class="t3"><span>${STATUS_LBL[g.status]}</span><span>as of ${g.asOf.slice(5).replace('-', '/')}</span></div>`;
  tip.classList.add('on'); moveTip(e);
}
function showClusterTip(m, e) {
  tip.innerHTML = `<div class="t1">${m.length} groups in proximity</div>` + m.map(g => `<div class="t2" style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="badge b-${g.kind}">${g.kind}</span><span style="color:var(--text)">${esc(g.name)}</span></div>`).join('') + `<div class="t3"><span>${m.reduce((s, g) => s + g.ships.length, 0)} ships total</span><span>click to expand</span></div>`;
  tip.classList.add('on'); moveTip(e);
}
function showShipTip(h, e) {
  const s = SHIPS[h];
  tip.innerHTML = `<div style="border-radius:7px;overflow:hidden;height:70px;margin:-2px -2px 8px">${photoHTML(h)}</div><div class="t1">${esc(s.name)}</div><div class="t2">${h} · ${esc(s.cls)}</div><div class="t3"><span>Comm. ${s.comm || '—'}</span><span>crew ~${s.crew.toLocaleString()}</span></div>`;
  tip.classList.add('on'); moveTip(e);
}
function moveTip(e) {
  const r = $('#mapwrap').getBoundingClientRect();
  let x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  if (x + tw > r.width - 10) x = e.clientX - r.left - tw - 16;
  if (y + th > r.height - 10) y = e.clientY - r.top - th - 16;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function hideTip() { tip.classList.remove('on'); }

/* ---------------- inspector ---------------- */
const insp = $('#insp');
function groupView(g) {
  const age = daysOld(g.asOf);
  const ll = `${Math.abs(g.pos[1]).toFixed(1)}°${g.pos[1] >= 0 ? 'N' : 'S'} ${Math.abs(g.pos[0]).toFixed(1)}°${g.pos[0] >= 0 ? 'E' : 'W'}`;
  return `
  <div class="ihead">
    <div style="flex:1;min-width:0">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span class="badge b-${g.kind}">${g.kind}</span><span class="status st-${g.status}"><i></i>${STATUS_LBL[g.status]}</span></div>
      <div class="ititle">${esc(g.name)}</div>
      ${g.desig ? `<div class="isub">${esc(g.desig)} · ${esc(g.fleet)}</div>` : `<div class="isub">${esc(g.fleet)}</div>`}
    </div>
    <button class="x" data-act="close" aria-label="Close">✕</button>
  </div>
  <div class="ibody">
    <div class="locbox"><div class="p">${esc(g.place)}</div><div class="a">${g.asOf.slice(5).replace('-', '/')}/${g.asOf.slice(2, 4)}</div><div class="c">${ll} (approx.)</div><div class="a">${age <= 0 ? 'snapshot' : age + ' days before snapshot'}</div></div>
    <p class="note">${esc(g.note)}</p>
    ${g.embarked ? `<div class="h5"><span>Embarked</span></div><dl class="kv"><dt>Units</dt><dd>${esc(g.embarked)}</dd>${g.personnel && g.personnel !== '—' ? `<dt>Personnel</dt><dd>${esc(g.personnel)}</dd>` : ''}</dl>` : ''}
    ${(() => { const wings = wingsFor('group', g.id); const wingIds = new Set(wings.map(w => w[0]));
      const ppl = Object.entries(FLAG_PEOPLE).filter(([, p]) => p.group === g.id && !(p.role === 'cvw' && wingIds.has(p.wing))).sort(byRole);
      return (ppl.length ? `<div class="h5"><span>Leadership</span><span>${ppl.length}</span></div>${ppl.map(([id, p]) => personCard(id, p)).join('')}` : '')
        + (wings.length ? `<div class="h5"><span>${wings.some(w => w[1].kind === 'ACE') ? 'Aviation' : 'Air wing'}</span><span>${(n => n ? n + ' sqns' : '')(wings.reduce((s, w) => s + (w[1].squadrons || []).length, 0))}</span></div>${wings.map(([id, w]) => wingHTML(id, w)).join('')}` : ''); })()}
    <div class="h5"><span>${g.ships.length > 1 ? 'Composition' : 'Unit'}</span><span>${g.ships.length} ship${g.ships.length > 1 ? 's' : ''}</span></div>
    ${g.ships.map(([h, conf]) => { const s = SHIPS[h]; const ra = miniRack(h);
      return `<div class="scard" data-s="${h}"><div class="thumb">${photoHTML(h, { thumb: true })}</div>
      <div style="min-width:0"><div class="n">${esc(s.name.replace('USS ', ''))}</div><div class="s">${h} · ${TYPES[s.type].label}</div></div>
      <div class="r"><span class="conf ${conf}">${conf}</span>${ra ? `<div class="minirack">${ra}</div>` : ''}</div></div>`; }).join('')}
    ${g.track.length > 1 ? `<div class="h5"><span>Movement log</span><span>${g.track.length} pts</span></div><div class="log">${g.track.filter(t => t[3]).map(t => `<div><span>${esc(t[2])}</span><span class="d">${esc(t[3])}</span></div>`).join('')}</div>` : ''}
    <div class="h5"><span>Sources</span></div>
    <div class="srcs">${g.sources.map(s => `<a href="${s.u}" target="_blank" rel="noopener">${esc(s.t)} ↗</a>`).join('')}</div>
  </div>`;
}
function shipView(h) {
  const s = SHIPS[h], g = GBY[state.sel] || GBY[shipGroup[h]];
  const conf = (g.ships.find(x => x[0] === h) || [])[1] || 'confirmed';
  const awards = s.honors.map((x, i) => [x, i]).filter(([x]) => x.kind === 'award');
  const acts = s.honors.map((x, i) => [x, i]).filter(([x]) => x.kind === 'action');
  const age = s.comm ? SNAPD.getUTCFullYear() - s.comm : null;
  const hasUser = !!userPhoto(h), sp = !hasUser && shipPhoto(h);
  const co = Object.entries(CO_PEOPLE).find(([, p]) => p.hull === h);
  const wings = wingsFor('hull', h);
  return `
  <div class="ihead">
    <button class="back" data-act="back"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M9 2L4 7l5 5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>${esc(g.short)}</button>
    <div style="flex:1"></div>
    <button class="x" data-act="close" aria-label="Close">✕</button>
  </div>
  <div class="ibody">
    <div class="photo" id="photo">${photoHTML(h)}
      <div class="pbar"><span>${hasUser ? 'Your photo' : sp ? '' : 'Class profile · illustrative'}</span><span style="display:flex;gap:6px">
        <a href="${s.wiki}" target="_blank" rel="noopener">Reference photo ↗</a>
        <label>${hasUser ? 'Replace' : 'Add photo'}<input type="file" accept="image/*" id="pfile" hidden></label>
        ${hasUser ? '<label data-act="rmphoto">Reset</label>' : ''}</span></div>
    </div>
    ${sp ? `<div class="pcred">${sp.caption ? esc(sp.caption) + ' · ' : ''}<a href="${esc(sp.source)}" target="_blank" rel="noopener">${esc(sp.credit)}</a></div>` : ''}
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
      <div><div class="ititle">${esc(s.name)}</div><div class="hullno" style="margin-top:4px">${h} · ${esc(s.cls)}${s.nick ? ' · ' + esc(s.nick) : ''}</div></div>
      <span class="conf ${conf}" style="margin-top:4px" title="Membership in ${esc(g.short)}">${conf}</span>
    </div>
    <div class="grid4">
      <div class="cell"><div class="k">Commissioned</div><div class="v">${s.comm || '—'}</div><div class="s">${esc(s.commDate)}</div></div>
      <div class="cell"><div class="k">Crew</div><div class="v">~${s.crew >= 1000 ? (s.crew / 1000).toFixed(1).replace('.0', '') + 'k' : s.crew}</div><div class="s">ship’s company</div></div>
      ${(() => { if (!s.embark) return `<div class="cell"><div class="k">Service</div><div class="v">${age != null ? age + ' yrs' : '—'}</div><div class="s">in commission</div></div>`;
        const m = s.embark.match(/^(.*?)\s*\((.*)\)$/); const num = m ? m[1] : s.embark, unit = m ? m[2] : '';
        const short = /^[~\d,+ ]+$/.test(num);
        return `<div class="cell"><div class="k">${esc(s.embarkLbl)}</div><div class="v" style="${short ? '' : 'font-size:14px;padding-top:4px'}">${esc(num)}</div><div class="s">${unit ? esc(unit) + ' embarked' : 'embarked'}</div></div>`; })()}
    </div>
    ${s.home ? `<dl class="kv" style="margin-top:12px"><dt>Homeport</dt><dd>${esc(s.home)}</dd>${s.embark && age != null ? `<dt>Service</dt><dd>${age} years in commission</dd>` : ''}</dl>` : ''}
    ${co ? `<div class="h5"><span>Commanding officer</span></div>${personCard(co[0], co[1])}` : ''}
    ${wings.length ? `<div class="h5"><span>${wings.some(w => w[1].kind === 'ACE') ? 'Embarked aviation' : 'Air wing'}</span></div>${wings.map(([id, w]) => wingHTML(id, w)).join('')}` : ''}
    <div class="h5"><span>Unit awards</span><span>${awards.length || ''}</span></div>
    ${awards.length ? `<div class="rack">${awards.map(([x, i]) => ribbonEl(h, i, x)).join('')}</div>
      <div class="racknote">Hover or tap a ribbon for when and why. <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1.5px dashed var(--warn);vertical-align:-1px"></span> = secondary source. Ribbons are stylized.</div>`
      : `<div class="empty">No unit awards in this curated ledger yet. Official records live in the Navy Department Awards Web Service (NDAWS).</div>`}
    <div class="h5"><span>Notable actions</span><span>${acts.length || ''}</span></div>
    ${acts.length ? `<div class="acts">${acts.map(([x, i]) => `<button class="act" data-h="${h}" data-i="${i}"><span class="y">${esc(x.date.match(/\d{4}/g)?.[0] || '')}</span><span class="tt">${esc(x.title)}</span></button>`).join('')}</div>` : `<div class="empty">Nothing logged yet for this hull.</div>`}
  </div>`;
}
function personView(id) {
  const p = PEOPLE[id];
  const backTo = state.ship ? SHIPS[state.ship].name.replace('USS ', '') : GBY[state.sel].short;
  return `
  <div class="ihead">
    <button class="back" data-act="back"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M9 2L4 7l5 5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>${esc(backTo)}</button>
    <div style="flex:1"></div>
    <button class="x" data-act="close" aria-label="Close">✕</button>
  </div>
  <div class="ibody">
    <div class="phead">${avatar(p)}<div style="min-width:0"><div class="ititle">${esc(p.rank)} ${esc(p.name)}</div><div class="isub">${esc(p.billet)}</div>
      <div style="margin-top:6px;display:flex;gap:8px;align-items:center"><span class="conf ${esc(p.conf)}">${esc(p.conf)}</span>${p.since ? `<span class="hullno">since ${esc(p.since)}</span>` : ''}</div></div></div>
    ${p.photo && PHOTO_SRC[p.photo] && p.photoCredit ? `<div class="pcred">Portrait: ${p.photoSrc ? `<a href="${esc(p.photoSrc)}" target="_blank" rel="noopener">${esc(p.photoCredit)}</a>` : esc(p.photoCredit)}</div>` : ''}
    ${p.bio ? `<p class="note">${esc(p.bio)}</p>` : ''}
    ${p.career && p.career.length ? `<div class="h5"><span>Career</span></div><ul class="career">${p.career.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    <div class="h5"><span>Sources</span></div>
    <div class="srcs">${srcLinks(p.src)}</div>
  </div>`;
}
function renderInspector() {
  if (!state.sel) { insp.classList.remove('open'); return; }
  insp.innerHTML = state.person && PEOPLE[state.person] ? personView(state.person) : state.ship ? shipView(state.ship) : groupView(GBY[state.sel]);
  insp.classList.add('open');
  insp.querySelector('.ibody').scrollTop = 0;
  const pf = insp.querySelector('#pfile'); if (pf) pf.addEventListener('change', e => e.target.files[0] && setPhoto(state.ship, e.target.files[0]));
  const ph = insp.querySelector('#photo');
  if (ph) {
    ph.addEventListener('dragover', e => { e.preventDefault(); ph.classList.add('drop'); });
    ph.addEventListener('dragleave', () => ph.classList.remove('drop'));
    ph.addEventListener('drop', e => { e.preventDefault(); ph.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) setPhoto(state.ship, f); });
  }
}
function setPhoto(h, file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const w = Math.min(900, img.width), c = document.createElement('canvas');
    c.width = w; c.height = Math.round(img.height * w / img.width);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', .82);
    try { localStorage.setItem('fw-photo-' + h, data); } catch (e) { insp.querySelector('#photo').insertAdjacentHTML('beforeend', '<div style="position:absolute;top:8px;left:8px;font-size:11px;background:#0c131b;padding:4px 8px;border-radius:6px">Shown for this session only — browser storage unavailable</div>'); insp.querySelector('#photo').firstElementChild.outerHTML = `<img src="${data}">`; return; }
    renderInspector(); URL.revokeObjectURL(url);
  };
  img.src = url;
}

/* ---------------- honors popover ---------------- */
const pop = $('#pop'); let popAnchor = null;
function openPop(el) {
  const h = el.dataset.h, x = SHIPS[h].honors[+el.dataset.i];
  const a = x.kind === 'award' ? AWARD_TYPES[x.code] : null;
  const sw = a ? (a.trophy ? `<div class="sw" style="width:22px;height:22px;border-radius:5px;background:linear-gradient(135deg,#b88a2b,#f1d27a 45%,#9c7420);display:flex;align-items:center;justify-content:center">${CUP_SVG}</div>` : `<div class="sw" style="background:${ribbonBg(x.code)}"></div>`) : `<div class="sw" style="width:22px;height:22px;border-radius:50%;border:1.5px solid var(--csg);display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:9px;color:var(--csg)">OP</div>`;
  pop.innerHTML = `<div class="pt">${sw}<h6>${esc(x.title)}</h6></div>
    <div class="pd">${esc(x.date)}</div>
    <p>${esc(x.why)}</p>
    ${a ? `<div class="pg">${esc(a.desc)}</div>` : ''}
    <div class="pf"><span class="conf ${x.conf}">${x.conf === 'documented' ? 'primary / reporting' : 'secondary source'}</span>${x.src ? `<a href="${x.src.u}" target="_blank" rel="noopener">${esc(x.src.t)} ↗</a>` : '<span style="font-size:11px;color:var(--dim)">General historical record</span>'}</div>`;
  document.querySelectorAll('.rib.act,.act.act2').forEach(n => n.classList.remove('act', 'act2'));
  el.classList.add(el.classList.contains('rib') ? 'act' : 'act2');
  const r = el.getBoundingClientRect(), pw = 310;
  pop.classList.add('on');
  const ph = pop.offsetHeight;
  let left = r.left - pw - 14, top = r.top + r.height / 2 - ph / 2;
  if (left < 8) left = Math.min(r.left, innerWidth - pw - 8), top = r.bottom + 10;
  top = Math.max(8, Math.min(top, innerHeight - ph - 8));
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
  popAnchor = el;
}
function closePop() { pop.classList.remove('on'); popAnchor = null; document.querySelectorAll('.rib.act,.act.act2').forEach(n => n.classList.remove('act', 'act2')); }
let popTimer;
insp.addEventListener('pointerover', e => { const el = e.target.closest('.rib,.act'); if (el && e.pointerType === 'mouse') { clearTimeout(popTimer); openPop(el); } });
insp.addEventListener('pointerout', e => { const el = e.target.closest('.rib,.act'); if (el && e.pointerType === 'mouse' && !el.contains(e.relatedTarget)) popTimer = setTimeout(() => { if (!pop.matches(':hover')) closePop(); }, 180); });
pop.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') popTimer = setTimeout(closePop, 150); });
pop.addEventListener('pointerenter', () => clearTimeout(popTimer));

/* ---------------- navigation ---------------- */
const SHEET = 0.62; // must match #insp height in the phone media query
function flyTo(g) {
  const p = projection(g.pos); if (!p) return;
  const k = isPort(g) ? 4 : g.ships.length > 1 ? 3.4 : 3;
  const vw = W - INSP_W;
  // On phones the inspector is a bottom sheet: centre in the strip of map still visible above it.
  let vh = H;
  if (matchMedia('(max-width:820px)').matches) vh = Math.max(80, Math.min(H, innerHeight * (1 - SHEET) - 8 - MAP_TOP));
  const t = d3.zoomIdentity.translate(vw / 2 - k * p[0], vh / 2 - k * p[1]).scale(k);
  svg.transition().duration(850).ease(d3.easeCubicInOut).call(zoom.transform, t);
}
function selectGroup(id, fly = true) {
  closePop(); state.sel = id; state.ship = null; state.person = null;
  if (id && state.layers.home === false && isPort(GBY[id])) {}
  renderList(); renderInspector(); highlightTrack(); placeOverlay();
  if (id && fly) flyTo(GBY[id]);
  setHash();
}
function openShip(h) {
  if (!SHIPS[h] || !GBY[shipGroup[h]]) return; // group-less hull: nothing to show it in
  closePop();
  if (!state.sel || !GBY[state.sel].ships.some(x => x[0] === h)) { state.sel = shipGroup[h]; renderList(); highlightTrack(); placeOverlay(); flyTo(GBY[state.sel]); }
  state.ship = h; state.person = null; renderInspector(); setHash();
}
function openPerson(id) {
  const p = PEOPLE[id]; if (!p) return;
  if (p.hull ? !GBY[shipGroup[p.hull]] : !GBY[p.group]) return; // unassigned hull / no group
  if (p.hull) openShip(p.hull); else if (p.group && p.group !== state.sel) selectGroup(p.group, true); else if (state.ship) { state.ship = null; }
  closePop(); state.person = id; renderInspector();
}
function closeAll() { state.sel = null; state.ship = null; state.person = null; closePop(); renderList(); renderInspector(); highlightTrack(); placeOverlay(); setHash(); }
function setHash() {
  const hsh = state.sel ? state.sel + (state.ship ? '-' + state.ship.toLowerCase() : '') : '';
  try { history.replaceState(null, '', hsh ? '#' + hsh : location.pathname + location.search); } catch (e) { location.hash = hsh; }
}
function fromHash() {
  const h = (location.hash || '').slice(1).replace(/^group-/, ''); if (!h) return; // '#group-gw' is accepted as an alias of '#gw'
  const [gid, ...rest] = h.split('-'); if (!GBY[gid]) return;
  state.sel = gid; const hull = rest.join('-').toUpperCase();
  state.ship = SHIPS[hull] && GBY[gid].ships.some(x => x[0] === hull) ? hull : null;
}

/* ---------------- events ---------------- */
function setFilter(f) { state.filter = f; document.querySelectorAll('#filters .chip').forEach(c => c.classList.toggle('on', c.dataset.f === f)); renderList(); placeOverlay(); }
$('#list').addEventListener('click', e => {
  if (e.target.closest('[data-act="allf"]')) return setFilter('all');
  const it = e.target.closest('[data-g]'); if (it) return selectGroup(it.dataset.g === state.sel && !state.ship ? null : it.dataset.g) ;
  const sh = e.target.closest('[data-s]'); if (sh) return openShip(sh.dataset.s);
  const pp = e.target.closest('[data-p]'); if (pp) openPerson(pp.dataset.p);
});
insp.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a) { const act = a.dataset.act;
    if (act === 'close') return closeAll();
    if (act === 'back') { closePop(); if (state.person) state.person = null; else state.ship = null; renderInspector(); return setHash(); }
    if (act === 'rmphoto') { e.preventDefault(); try { localStorage.removeItem('fw-photo-' + state.ship); } catch (x) {} return renderInspector(); }
  }
  const pc = e.target.closest('.pcard'); if (pc) { closePop(); state.person = pc.dataset.p; return renderInspector(); }
  const sc = e.target.closest('.scard'); if (sc) return openShip(sc.dataset.s);
  const hn = e.target.closest('.rib,.act'); if (hn) { e.stopPropagation(); if (popAnchor === hn && e.pointerType !== 'mouse') closePop(); else openPop(hn); }
});
document.addEventListener('pointerdown', e => { if (pop.classList.contains('on') && !e.target.closest('#pop,.rib,.act')) closePop(); });
insp.addEventListener('scroll', closePop, true);
$('#q').addEventListener('input', e => { state.q = e.target.value; renderList(); placeOverlay(); });
$('#filters').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) setFilter(b.dataset.f); });
$('#center').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.center = +b.dataset.c; savePrefs(); syncControls(); transform = d3.zoomIdentity; svg.call(zoom.transform, transform); setupProjection(); drawWorld(); placeOverlay(); if (state.sel) flyTo(GBY[state.sel]); });
document.querySelectorAll('.tg').forEach(b => b.addEventListener('click', () => { const l = b.dataset.l; state.layers[l] = !state.layers[l]; savePrefs(); syncControls();
  world.select('.tracks').style('display', state.layers.tracks ? null : 'none'); placeOverlay(); }));
$('#zin').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.6);
$('#zout').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
$('#zfit').onclick = () => svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity);
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
  else if (e.key === 'Escape') { if (pop.classList.contains('on')) closePop(); else if (document.activeElement === $('#q') && state.q) { $('#q').value = ''; state.q = ''; renderList(); placeOverlay(); } else if (state.person) { state.person = null; renderInspector(); } else if (state.ship) { state.ship = null; renderInspector(); setHash(); } else if (state.sel) closeAll(); }
});
svg.on('click.bg', e => { if (!e.target.closest('.mk,.fnode') && state.sel && !e.defaultPrevented) {/* keep selection on bg tap to avoid accidental loss while panning */} });
function syncControls() {
  document.querySelectorAll('#center button').forEach(b => b.classList.toggle('on', +b.dataset.c === state.center));
  document.querySelectorAll('.tg').forEach(b => b.classList.toggle('on', !!state.layers[b.dataset.l]));
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setupProjection(); drawWorld(); placeOverlay(); }, 120); });

/* ---------------- init ---------------- */
renderStats(); renderTheater(); syncControls(); fromHash(); if (location.hash) setHash(); // normalise aliases / stale hulls
setupProjection(); drawWorld(); renderList(); placeOverlay(); renderInspector();
if (state.sel) setTimeout(() => flyTo(GBY[state.sel]), 200);
addEventListener('hashchange', () => {
  const cur = state.sel ? state.sel + (state.ship ? '-' + state.ship.toLowerCase() : '') : '';
  if (location.hash.slice(1) === cur) return;
  state.sel = null; state.ship = null; fromHash(); setHash(); closePop();
  renderList(); highlightTrack(); placeOverlay(); renderInspector(); if (state.sel) flyTo(GBY[state.sel]);
});
})();
