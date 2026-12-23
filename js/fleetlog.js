/* Fleet log resolver. Answers "where was every ship on date D, as we believed on date R?" from the event log.
   Plain script: defines the global FleetLog in the browser, and module.exports in Node.
   Data model and rules: docs/data-model.md. */
(function (root) {
  'use strict';

  const TYPES = ['fix', 'via', 'status', 'member', 'home', 'retract'];
  const STATUSES = ['deployed', 'underway', 'inport', 'maint', 'inactive'];
  const BASES = ['reported', 'inferred', 'forecast'];
  const CONFS = ['confirmed', 'reported', 'unconfirmed'];

  // ---- dates: 'YYYY-MM-DD' or a window [earliest, latest]; compared as day numbers ----
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const dayOf = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  const isoOf = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const lo = at => dayOf(Array.isArray(at) ? at[0] : at);
  const hi = at => dayOf(Array.isArray(at) ? at[1] : at);
  const mid = at => (lo(at) + hi(at)) / 2;
  // A date-only "as of" includes everything recorded that day.
  const recKey = r => (DATE.test(r) ? r + 'T99' : r);

  // ---- points on the sphere, as unit vectors; arcs in radians ----
  const RAD = Math.PI / 180, EARTH_KM = 6371;
  const vec = ([lon, lat]) => {
    const c = Math.cos(lat * RAD);
    return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  };
  const toLL = ([x, y, z]) => [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
  const arc = (a, b) => Math.atan2(Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]),
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  // The point a fraction t of the way from a to b along the great circle; w = arc(a, b).
  function slerp(a, b, w, t) {
    if (w < 1e-12) return a;
    const s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s;
    return [p * a[0] + q * b[0], p * a[1] + q * b[1], p * a[2] + q * b[2]];
  }
  // Initial compass bearing from a to b, 0–360°.
  function bearing(a, b) {
    const p1 = a[1] * RAD, p2 = b[1] * RAD, dl = (b[0] - a[0]) * RAD;
    const th = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl));
    return (th / RAD + 360) % 360;
  }

  // ---- sea lanes: transits are drawn along these, never straight across land ----
  // Waypoints at straits, capes, harbour approaches and in open water, joined by great-circle lanes that
  // tools/check_routes.mjs has checked against the 1:50m coastline the map draws. A waypoint named after a sea
  // area in places.json sits at that area's point. One waypoint per line: id, lon, lat, then lanes to other
  // waypoints (each lane is listed once, at either end; ~ marks a canal or river, which crosses land on the map).
  // After moving or adding waypoints, rebuild the lanes with `node tools/check_routes.mjs --lanes`, then check.
  const WAYPOINTS = `
  # North America, Pacific coast
  point-loma            -117.32   32.6  socal
  socal                    -119   32.3  sb-channel conception
  san-pedro             -118.35   33.6  point-loma ne-pacific
  sb-channel             -119.3  34.08  san-pedro conception
  conception               -121   34.2  point-loma ne-pacific
  big-sur                -122.4   35.8  conception ne-pacific
  farallones             -123.3   37.4  big-sur ne-pacific
  mendocino                -125   40.3  farallones ne-pacific np-east
  cape-blanco              -125   42.8  mendocino ne-pacific np-east
  columbia-bar           -124.2  46.25  cape-blanco pac-northwest np-east
  astoria                -123.8  46.22  columbia-bar
  longview              -122.92   46.1  ~astoria
  st-helens             -122.79  45.85  ~longview
  pac-northwest          -125.5   47.5  cape-blanco cape-flattery np-east kaiwi-channel
  cape-flattery          -124.8   48.5  cape-blanco np-east np-central
  port-angeles           -123.3  48.25  cape-flattery
  admiralty-inlet        -122.7  48.12  port-angeles
  hood-canal            -122.62   47.9  admiralty-inlet
  bangor-reach          -122.73  47.77  hood-canal
  point-no-point         -122.5  47.92  admiralty-inlet
  possession-sound      -122.35  47.97  possession-point
  possession-point      -122.37  47.93  edmonds
  edmonds               -122.43  47.84  point-no-point elliott-bay
  elliott-bay           -122.42  47.62  point-no-point rich-passage
  rich-passage           -122.5  47.57  edmonds
  # North Pacific
  ne-pacific               -135     30  socal pac-northwest np-east np-central
  np-east                  -140     42  big-sur farallones np-central baja oahu-north
  np-central               -160     44  cape-blanco columbia-bar pac-northwest np-west oahu-north
  np-west                   170     46  cape-blanco pac-northwest cape-flattery tutuila-east central-pacific
  # Mexico, Central America, Panama
  off-central-america       -88     11  tehuantepec
  baja                   -115.6   27.3  point-loma socal ne-pacific tutuila-east
  cabo-san-lucas           -110   22.5  ne-pacific baja kaiwi-channel oahu-north
  corrientes               -106   19.8  cabo-san-lucas tutuila-east
  acapulco                 -100     16  corrientes nicoya tutuila-east
  tehuantepec               -95   15.3  acapulco off-ecuador off-piura
  nicoya                  -86.5    9.5  off-central-america off-ecuador
  burica                    -83    7.5  nicoya off-ecuador
  coiba                   -81.7   6.95  burica punta-mala
  punta-mala                -80      7  burica off-ecuador
  balboa                  -79.5    8.8  punta-mala
  colon                  -79.92   9.45  ~balboa
  # South America, round Cape Horn (carriers are too wide for the Panama Canal)
  off-ecuador               -82   -2.5  acapulco coiba off-piura oahu-north
  off-piura               -82.2   -6.5  off-central-america acapulco off-chiloe oahu-north
  off-peru                  -79    -13  ne-pacific off-piura off-central-chile
  off-atacama               -73    -25  off-peru off-central-chile
  off-central-chile         -75    -36  cabo-san-lucas acapulco off-chiloe
  off-chiloe              -76.5    -43  cabo-san-lucas acapulco
  off-taitao                -77  -47.5  corrientes off-chiloe
  off-desolacion            -76    -53  tehuantepec off-taitao
  west-of-cape-horn         -72    -56  off-desolacion cape-horn
  cape-horn               -67.3  -56.6  off-desolacion
  east-of-staten-island     -63  -55.6  cape-horn
  patagonia               -62.5    -48  east-of-staten-island south-atlantic
  off-valdes              -61.5  -42.5  patagonia rio-de-la-plata namibia
  rio-de-la-plata           -53  -36.5  patagonia cape-town-w namibia off-southern-africa
  cabo-frio                 -41    -24  rio-de-la-plata cape-town-w south-atlantic off-southern-africa
  # Hawaii, central Pacific
  mamala-bay            -157.97  21.22  hawaii kaiwi-channel kauai-west
  hawaii                 -158.5   20.5  np-central baja kaiwi-channel tutuila-east
  kaiwi-channel         -157.55  21.25  mendocino cape-blanco columbia-bar ne-pacific oahu-north
  kauai-west             -160.3   21.6  np-east np-central hawaii tutuila-east central-pacific
  oahu-north               -158   22.4  farallones mendocino cape-blanco ne-pacific central-pacific
  tutuila               -170.68 -14.36  tutuila-east
  tutuila-east          -170.45 -14.25  socal san-pedro ne-pacific cabo-san-lucas central-pacific
  central-pacific          -170     30  big-sur farallones ne-pacific np-east np-central wake
  wake                      165     18  np-central np-west kauai-west oahu-north tutuila-east iwo-to
  # Marianas, Japan, Korea, Taiwan
  saipan-w               145.55   15.2  np-central np-west kauai-west oahu-north central-pacific iwo-to
  okinawa-east            128.4   26.3  saipan-w kii japan-pacific philippine-sea
  apra                   144.55  13.45  saipan-w iwo-to japan-pacific philippine-sea
  iwo-to                  141.2   24.6  np-central np-west kauai-west oahu-north tutuila-east central-pacific
  tokyo-bay              139.75  35.32  uraga
  uraga                  139.77   35.2  sagami japan-pacific
  sagami                 139.75     35  nojima
  nojima                    140  34.75  wake iwo-to inubo japan-pacific phil-sea-north
  inubo                   141.3   35.6  np-west central-pacific wake saipan-w iwo-to
  tsugaru-east            141.6  41.45  np-west central-pacific wake
  tsugaru-west            139.8  41.35  tsushima
  kii                     135.7   33.2  wake iwo-to nojima japan-pacific phil-sea-north
  ashizuri                  133  32.45  okinawa-east iwo-to kii japan-pacific
  osumi                   130.6  30.75  ashizuri east-china-sea philippine-sea
  japan-pacific             134     30  central-pacific wake saipan-w iwo-to philippine-sea phil-sea-north
  off-sasebo              129.6  33.05  goto-nada
  goto-nada              129.35  32.85  okinawa-east east-china-sea miyako-strait
  tsushima                129.5  33.95  off-sasebo sea-of-japan-s east-china-sea
  korea-strait            128.9   34.5  goto-nada sea-of-japan-s east-china-sea philippine-sea
  sea-of-japan-s            132   37.5  tsugaru-west sea-of-japan
  sea-of-japan              134     40  tsugaru-west
  east-china-sea            126     29  saipan-w apra japan-pacific miyako-strait
  miyako-strait           126.5   25.3  okinawa-east osumi korea-strait philippine-sea phil-sea-north
  east-of-taiwan          122.6   23.5  sagami osumi east-china-sea philippine-sea phil-sea-north
  taiwan-strait           119.6   24.4  korea-strait east-china-sea
  luzon-strait            120.9   20.9  apra miyako-strait east-of-taiwan philippine-sea phil-sea-north
  philippine-sea            133     21  tutuila-east wake saipan-w iwo-to phil-sea-north
  phil-sea-north            135     25  np-west saipan-w okinawa-east apra iwo-to
  # South China Sea, Southeast Asia
  hainan-south              110   17.5  taiwan-strait luzon-strait cape-varella
  off-da-nang             108.4   16.2  hainan-south south-china-sea
  cape-varella              110   12.5  taiwan-strait luzon-strait south-china-sea
  south-china-sea           114     13  taiwan-strait luzon-strait hainan-south
  con-son                 106.5    7.5  cape-varella south-china-sea
  tioman                    105      3  south-china-sea con-son
  horsburgh              104.45    1.3  tioman
  singapore-strait          104   1.24  horsburgh
  singapore-west         103.55   1.15  singapore-strait
  malacca-south           102.8    1.6  singapore-west
  malacca                 100.7    3.2  malacca-south
  malacca-north            99.3    4.5  malacca off-phuket
  malacca-entrance         97.8    5.8  malacca-north off-phuket
  off-phuket              98.15   7.85  malacca andaman-sea
  andaman-sea              96.5     10  malacca-entrance great-channel
  great-channel            94.6    6.3  malacca-entrance off-phuket sri-lanka-east
  # Indian Ocean
  off-perth               115.2  -32.2  great-channel bay-of-bengal sri-lanka-east off-southern-africa
  bay-of-bengal              88     14  malacca-entrance off-phuket sri-lanka-east
  sri-lanka-east           82.5    7.5  off-phuket andaman-sea chagos
  dondra                   80.6    5.4  andaman-sea great-channel off-perth
  eight-degree               73    7.6  off-perth dondra indian-ocean chagos
  nine-degree                73    9.2  dondra eight-degree io-west
  indian-ocean               70      2  off-perth dondra chagos io-west
  chagos                   72.4     -7  great-channel off-perth dondra io-west
  io-west                    60     -5  great-channel off-perth eight-degree madagascar-south ras-hafun
  madagascar-south         45.5    -27  off-perth indian-ocean chagos
  mozambique-channel         41    -17  nine-degree indian-ocean masirah
  ras-hafun                52.3     10  eight-degree nine-degree indian-ocean chagos arabian-sea
  # Arabian Sea, Gulf of Aden, Red Sea, Suez
  arabian-sea                64     17  eight-degree nine-degree indian-ocean io-west socotra
  ras-al-hadd              60.2   22.8  arabian-sea masirah
  masirah                  59.6   20.3  indian-ocean io-west arabian-sea socotra
  socotra                  53.8   13.4  eight-degree nine-degree indian-ocean chagos
  guardafui                51.4   12.9  indian-ocean ras-hafun masirah socotra
  gulf-of-aden               48   12.5  guardafui
  off-aden                 44.8   12.3  gulf-of-aden
  bab-el-mandeb            43.3   12.6  off-aden
  red-sea-s                42.2   14.2  bab-el-mandeb
  red-sea                    38     20  red-sea-s
  red-sea-n                35.6   25.6  red-sea
  gubal                   33.85   27.7  red-sea-n
  gulf-of-suez            33.15   28.5  gubal
  suez                    32.55   29.8  gulf-of-suez
  bitter-lakes            32.38  30.35  ~suez
  port-said               32.33  31.45  ~bitter-lakes
  # Persian Gulf, Gulf of Oman
  off-bahrain             50.75  26.35  persian-gulf
  persian-gulf             51.5     27  gulf-central
  gulf-central             52.8   26.6  off-bahrain
  gulf-east                  55   26.1  gulf-central
  hormuz                  56.45   26.6  gulf-east
  hormuz-east              56.9   25.9  hormuz gulf-of-oman
  gulf-of-oman             58.5   24.5  ras-al-hadd
  # Mediterranean
  med                        18     36  crete-south
  saronic                 23.62   37.6  kasos-strait crete-west
  cyprus-south               33   34.2  port-said east-med
  east-med                   29     34  port-said kasos-strait
  kasos-strait             26.6  35.25  cyprus-south crete-north
  crete-south                25   34.6  port-said east-med
  off-souda               24.35  35.52  saronic crete-north
  crete-north              24.8   35.8  saronic crete-west
  crete-west               23.4   35.7  med ionian
  aegean                   25.3     38  east-med
  ionian                   18.5     37  med crete-south
  otranto                 18.95   40.1  ionian
  adriatic                 15.5     43  otranto
  messina-n               15.68   38.3  messina
  messina                  15.6  38.18  messina-s
  messina-s               15.52  37.98  med ionian
  malta                    14.5   36.4  med ionian
  sicily-channel           11.6  37.35  malta tyrrhenian
  tyrrhenian               12.5     40  messina-n sardinia-south
  off-gaeta                13.6  41.12  tyrrhenian sardinia-south
  sardinia-south            8.8   38.5  messina-n sicily-channel
  west-med                    5   38.5  sicily-channel sardinia-south
  cartagena                  -1   36.6  west-med
  alboran                  -3.8     36  cartagena
  gibraltar                -5.5  35.96  alboran
  gibraltar-w              -6.1  35.95  gibraltar
  off-rota                -6.45  36.55  gibraltar-w st-vincent
  # Europe, Atlantic side
  iroise                   -4.9  48.25  finisterre
  st-vincent               -9.4   36.8  gibraltar-w eastern-atlantic
  finisterre                -10   43.2  st-vincent ushant
  ushant                   -5.6   48.7  iroise north-atlantic eastern-atlantic
  channel                  -1.5   50.2  ushant
  dover                    1.45  50.98  channel
  north-sea-s                 3   52.8  dover north-sea
  north-sea                   3     56  dover fair-isle
  shetland-north            1.5     61  north-sea newfoundland
  fair-isle                -2.3   59.6  north-sea-s norwegian-sea
  hebrides                 -8.5     58  fair-isle ireland-west faroes
  ireland-west            -11.5   52.5  finisterre faroes north-atlantic azores-north
  skagerrak                 9.5     58  north-sea-s north-sea
  skagen                   10.8  57.85  north-sea skagerrak
  kattegat                 11.6     57  skagen
  great-belt-n            10.85  55.85  kattegat
  great-belt              10.97   55.4  great-belt-n
  langeland               10.97  54.75  great-belt
  fehmarn                  11.3   54.6  langeland
  arkona                   13.4  54.85  fehmarn
  bornholm-south             15   54.7  arkona
  baltic                     18     57  bornholm-south
  norwegian-sea               3     67  shetland-north hebrides faroes
  faroes                    -10     63  shetland-north fair-isle north-atlantic azores-north
  # North Atlantic
  north-atlantic            -35     50  st-vincent finisterre hebrides eastern-atlantic
  eastern-atlantic          -20     38  iroise finisterre ireland-west azores-north canaries
  azores-north              -28   40.6  finisterre ushant hebrides north-atlantic azores-south
  azores-south              -27   36.3  iroise ushant ireland-west eastern-atlantic newfoundland
  newfoundland              -50     45  finisterre faroes north-atlantic azores-north anegada
  nova-scotia               -63   42.5  azores-south newfoundland western-atlantic mona anegada
  cape-cod                  -69     41  nova-scotia bermuda western-atlantic vacapes canaries equatorial-atl
  bermuda                 -64.8   31.8  ushant azores-north azores-south newfoundland mona canaries
  western-atlantic          -70     34  azores-north azores-south newfoundland bermuda mona anegada
  # North America, Atlantic coast
  off-north-carolina      -76.5     34  cape-cod bermuda western-atlantic hatteras mona anegada
  off-portsmouth-nh      -70.62     43  nova-scotia cape-cod
  block-island            -71.8  41.15  cape-cod bermuda western-atlantic vacapes
  the-race               -72.05  41.24  nova-scotia block-island
  ambrose                 -73.5   40.2  cape-cod bermuda western-atlantic delaware vacapes
  delaware                -74.6   38.7  cape-cod bermuda western-atlantic vacapes cape-verde
  vacapes                 -74.3   36.8  azores-north azores-south nova-scotia western-atlantic cape-henry anegada
  hampton-roads          -76.33  36.98  thimble-shoal
  thimble-shoal           -76.1     37  cape-henry
  cape-henry             -75.95     37  cape-cod western-atlantic block-island delaware hatteras
  hatteras                  -75   34.9  azores-north nova-scotia western-atlantic delaware vacapes mona canaries
  cape-fear               -77.8   33.5  off-north-carolina charleston canaveral palm-beach bahamas-east anegada
  charleston              -79.5   32.5  bermuda western-atlantic st-marys canaveral bahamas-east anegada
  cumberland-sound       -81.48  30.75  st-marys st-johns
  st-marys               -81.25   30.7  bermuda western-atlantic st-johns
  st-johns               -81.25   30.4  off-north-carolina charleston canaveral bahamas-east
  canaveral               -80.2   28.4  bermuda western-atlantic off-north-carolina palm-beach anegada equatorial-atl
  palm-beach             -79.75   26.3  western-atlantic off-north-carolina hatteras
  miami                  -79.95     25  palm-beach florida-straits canaries
  florida-straits           -81  24.25  nova-scotia yucatan
  yucatan                 -85.9   21.8  colon gulf-of-mexico
  gulf-of-mexico          -89.5   26.5  florida-straits off-pascagoula
  off-pascagoula          -88.5     30  florida-straits yucatan
  # Caribbean
  bahamas-east            -73.8   24.5  bermuda western-atlantic off-north-carolina block-island hatteras mona anegada
  windward               -73.85  19.95  colon azores-north azores-south bermuda bahamas-east canaries
  off-guantanamo         -75.15   19.8  colon windward
  jamaica-south             -77   17.2  colon yucatan windward
  caribbean                 -75     15  colon off-guantanamo jamaica-south mona anegada equatorial-atl
  mona                      -68  18.45  ireland-west azores-north azores-south newfoundland vacapes canaries
  anegada                 -63.9   18.3  colon ushant north-atlantic azores-south bermuda hatteras canaries
  # South Atlantic, Africa
  gulf-of-guinea              3      2  equatorial-atl brazil-bulge south-atlantic namibia
  cape-town-w              18.1  -33.9  cape-horn off-valdes south-atlantic namibia
  canaries                  -19     28  st-vincent finisterre ireland-west north-atlantic azores-south vacapes bahamas-east cape-verde
  cape-verde              -19.5   14.5  east-of-staten-island azores-south newfoundland nova-scotia cape-cod bermuda bahamas-east equatorial-atl
  equatorial-atl            -30      5  north-atlantic eastern-atlantic azores-south newfoundland nova-scotia bermuda bahamas-east canaries
  brazil-bulge            -33.8   -6.5  cabo-frio off-rota newfoundland nova-scotia bermuda anegada cape-verde equatorial-atl
  south-atlantic            -15    -15  east-of-staten-island rio-de-la-plata cape-verde equatorial-atl brazil-bulge namibia
  namibia                    13    -25  east-of-staten-island patagonia cabo-frio cape-verde equatorial-atl
  good-hope                18.3  -34.9  cape-town-w agulhas off-southern-africa
  agulhas                    20  -35.4  off-perth madagascar-south off-southern-africa
  off-southern-africa        18    -37  east-of-staten-island patagonia off-valdes south-atlantic namibia
`;
  // Places whose nearest waypoint is not the way out to sea (the check finds them): the waypoints they join
  // instead, e.g. 'some-port': 'its-approach'.
  const PLACE_LINKS = {
    civitavecchia: 'tyrrhenian', // the nearest, off-gaeta, is across the Lazio coast
  };
  // Canals some ships are too big for: the waypoints along each (its lanes run between them), and the NVR types
  // that can't use it. Carriers are too wide for the Panama Canal and go round Cape Horn. A ship sailing with a
  // group keeps to what every member of the group can use.
  const CANALS = {
    panama: { along: 'colon balboa', closedTo: ['CVN'] },
  };
  // The canals closed to any of these ship types, as a cache key: '' when all are open.
  const closedFor = types => Object.keys(CANALS).filter(c => types.some(t => CANALS[c].closedTo.includes(t))).join(' ');

  let SEA = null;
  function sea() {
    if (SEA) return SEA;
    const ids = [], ll = [], v = [], adj = [], lanes = [], at = {};
    const rows = WAYPOINTS.split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#').map(l => l.split(/\s+/));
    for (const [id, lon, lat] of rows) {
      at[id] = ids.length;
      ids.push(id); ll.push(Object.freeze([+lon, +lat])); v.push(vec([+lon, +lat])); adj.push([]);
    }
    for (const [c, { along }] of Object.entries(CANALS))
      for (const t of along.split(' ')) if (!(t in at)) throw new Error(`fleetlog: canal ${c} along unknown waypoint ${t}`);
    const canalOf = (a, b) => Object.keys(CANALS).find(c => [a, b].every(x => CANALS[c].along.split(' ').includes(x))) || null;
    for (const [id, , , ...to] of rows)
      for (const t of to) {
        const i = at[id], j = at[t.replace('~', '')];
        if (j === undefined) throw new Error(`fleetlog: lane from ${id} to unknown waypoint ${t}`);
        const w = arc(v[i], v[j]), canal = canalOf(id, ids[j]);
        adj[i].push(j, w, canal); adj[j].push(i, w, canal);
        lanes.push([i, j, t[0] === '~', canal]);
      }
    for (const [p, to] of Object.entries(PLACE_LINKS))
      for (const t of to.split(' ')) if (!(t in at)) throw new Error(`fleetlog: ${p} links to unknown waypoint ${t}`);
    return (SEA = { ids, ll, v, adj, lanes, at });
  }

  // Shortest path through the lanes from any of `src` to any of `dst` ([waypoint, arc to it] pairs), avoiding
  // the canals in `closed` (a closedFor key). Plain O(n²) Dijkstra: a few hundred waypoints, every route cached.
  function shortest(src, dst, closed) {
    const S = sea(), n = S.ids.length, shut = new Set(closed.split(' '));
    const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    const goal = new Float64Array(n).fill(Infinity);
    for (const [i, w] of src) dist[i] = Math.min(dist[i], w);
    for (const [i, w] of dst) goal[i] = Math.min(goal[i], w);
    let best = Infinity, end = -1;
    for (;;) {
      let u = -1, du = Infinity;
      for (let k = 0; k < n; k++) if (!done[k] && dist[k] < du) { du = dist[k]; u = k; }
      if (u < 0 || du >= best) break;
      done[u] = 1;
      if (du + goal[u] < best) { best = du + goal[u]; end = u; }
      const a = S.adj[u];
      for (let k = 0; k < a.length; k += 3)
        if (du + a[k + 1] < dist[a[k]] && !shut.has(a[k + 2])) { dist[a[k]] = du + a[k + 1]; prev[a[k]] = u; }
    }
    const path = [];
    for (let u = end; u >= 0; u = prev[u]) path.push(u);
    return end < 0 ? null : path.reverse();
  }

  // The waypoints a place or via point joins, as [waypoint, arc] pairs. A port joins its nearest waypoint (the
  // harbour approach). Open water joins the nearest waypoint in each of six directions, out to its radius `r` or
  // twice the nearest distance, whichever is further; a point on a waypoint joins just that one.
  function linksFor(ll, kind, rKm, named) {
    const S = sea(), p = vec(ll);
    if (named) return named.split(' ').map(id => [S.at[id], arc(p, S.v[S.at[id]])]);
    const d = S.v.map((q, i) => [i, arc(p, q)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    if (kind === 'port' || d[0][1] * EARTH_KM < 1) return [d[0]];
    const reach = Math.max((rKm || 0) / EARTH_KM, 2 * d[0][1]), best = [];
    for (const [i, w] of d) {
      if (w > reach) break;
      const s = Math.floor(bearing(ll, S.ll[i]) / 60);
      if (!best[s]) best[s] = [i, w];
    }
    return best.filter(Boolean);
  }

  function create(data) {
    const ships = data.ships.ships || data.ships;
    const places = data.places.places || data.places;
    const groups = data.groups.groups || data.groups;
    const events = data.events;
    const nvrPlace = {};
    for (const [id, p] of Object.entries(places)) for (const n of p.nvr || []) nvrPlace[n] = id;

    // ---- which events we believed as of R ----
    function beliefs(asOf) {
      const R = asOf ? recKey(asOf) : null;
      const kept = R ? events.filter(e => e.rec <= R) : events.slice();
      const dropped = new Set(kept.flatMap(e => e.replaces || []));
      return kept.filter(e => !dropped.has(e.id) && e.type !== 'retract');
    }

    function index(evs) {
      const by = { ship: {}, group: {} };
      for (const e of evs) {
        if (e.basis === 'forecast') continue;
        const k = e.ship ? 'ship' : 'group', s = e.ship || e.group;
        ((by[k][s] = by[k][s] || {})[e.type] = by[k][s][e.type] || []).push(e);
      }
      for (const k of ['ship', 'group'])
        for (const s of Object.values(by[k])) for (const t of Object.values(s)) t.sort((a, b) => mid(a.at) - mid(b.at));
      return by;
    }

    // The index as of R, built once: the log doesn't change after create(), and every R between two recordings
    // believes the same events, so it is kept by the last recording included (a few entries at most).
    const recs = [...new Set(events.map(e => e.rec))].sort(), indexes = new Map();
    function indexAt(asOf) {
      const R = asOf ? recKey(asOf) : null;
      const key = R === null ? recs[recs.length - 1] : recs.filter(r => r <= R).pop() || '';
      let ix = indexes.get(key);
      if (!ix) indexes.set(key, (ix = index(beliefs(asOf))));
      return ix;
    }

    // Latest event in list whose date (window midpoint) is on or before day D.
    function latest(list, D) {
      let found = null;
      for (const e of list || []) if (mid(e.at) <= D) found = e;
      return found;
    }

    function membershipAt(ix, hull, D) {
      const e = latest(ix.ship[hull]?.member, D);
      return e ? { group: e.in, ev: e, uncertain: D >= lo(e.at) && D <= hi(e.at) } : { group: null, ev: null, uncertain: false };
    }

    function homeAt(ix, hull, D) {
      const e = latest(ix.ship[hull]?.home, D);
      if (e) return { port: e.port, ev: e };
      const nvr = ships[hull] && nvrPlace[ships[hull].homeport];
      return nvr ? { port: nvr, ev: null, fromNvr: true } : { port: null, ev: null };
    }

    function statusAt(ix, hull, group, D) {
      const own = latest(ix.ship[hull]?.status, D);
      const grp = group ? latest(ix.group[group]?.status, D) : null;
      const e = !grp ? own : !own ? grp : mid(own.at) >= mid(grp.at) ? own : grp;
      return e ? { status: e.status, detail: e.detail || null, ev: e } : { status: null, ev: null };
    }

    // The ship's own fixes, plus its groups' fixes for the days it sailed with them.
    function fixesFor(ix, hull) {
      const own = (ix.ship[hull]?.fix || []).concat(ix.ship[hull]?.via || []);
      const fromGroups = [];
      const gids = new Set((ix.ship[hull]?.member || []).map(m => m.in).filter(Boolean));
      for (const g of gids)
        for (const f of (ix.group[g]?.fix || []).concat(ix.group[g]?.via || []))
          if (membershipAt(ix, hull, Math.floor(mid(f.at))).group === g) fromGroups.push(f);
      return own.concat(fromGroups).map(f => ({ f, t0: mid(f.at), t1: f.until ? mid(f.until) : mid(f.at) }))
        .sort((a, b) => a.t0 - b.t0 || a.t1 - b.t1);
    }

    const llOf = f => (f.type === 'via' ? f.ll : places[f.place].ll);

    // ---- routes by sea, cached: a leg joins two ends (places or via points); a track chains legs ----
    const ends = new Map(), legs = new Map(), tracks = new Map();
    function endOf(f) {
      const key = f.type === 'via' ? '@' + f.id : f.place;
      let e = ends.get(key);
      if (!e) {
        const p = f.type === 'via' ? { ll: f.ll, kind: 'via' } : places[f.place];
        e = { key, ll: Object.freeze([p.ll[0], p.ll[1]]), links: linksFor(p.ll, p.kind, p.r, f.type === 'via' ? null : PLACE_LINKS[f.place]) };
        ends.set(key, e);
      }
      return e;
    }
    // Points from a to b, avoiding the canals in `closed`; the same leg backwards is the same points reversed.
    function leg(a, b, closed) {
      const key = closed + '|' + a.key + '>' + b.key;
      let r = legs.get(key);
      if (r) return r;
      if (a === b) r = [a.ll];
      else if (a.key > b.key) r = leg(b, a, closed).slice().reverse();
      else {
        const S = sea(), path = shortest(a.links, b.links, closed) || [];
        r = [a.ll];
        for (const p of path.map(i => S.ll[i]).concat([b.ll]))
          if (arc(vec(r[r.length - 1]), vec(p)) > 1e-7) r.push(p);
        if (r.length === 1) r.push(b.ll);
      }
      legs.set(key, Object.freeze(r));
      return r;
    }
    // A leg per pair of anchors, chained; the cumulative arc to each point, and to each anchor.
    function track(anchors, closed) {
      const key = closed + '|' + anchors.map(e => e.key).join('>');
      let t = tracks.get(key);
      if (t) return t;
      let pts = leg(anchors[0], anchors[1], closed);
      const at = [0, pts.length - 1];
      if (anchors.length > 2) {
        pts = pts.slice();
        for (let i = 2; i < anchors.length; i++) { pts.push(...leg(anchors[i - 1], anchors[i], closed).slice(1)); at.push(pts.length - 1); }
        Object.freeze(pts);
      }
      const v = pts.map(vec), cum = [0];
      for (let i = 1; i < v.length; i++) cum.push(cum[i - 1] + arc(v[i - 1], v[i]));
      t = { pts, v, cum, at: at.map(i => cum[i]) };
      tracks.set(key, t);
      return t;
    }
    // The point an arc s along a track.
    function along(t, s) {
      const { v, cum } = t;
      let a = 0, b = cum.length - 1;
      if (!b) return t.pts[0].slice();
      while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= s) a = m; else b = m; }
      const w = cum[b] - cum[a];
      return toLL(slerp(v[a], v[b], w, w ? Math.min(1, Math.max(0, (s - cum[a]) / w)) : 0));
    }
    // The route from one place to another for a ship of NVR type `type` (e.g. 'CVN'); without one, all canals open.
    function routeBetween(from, to, { type } = {}) {
      if (!places[from] || !places[to]) return null;
      return leg(endOf({ place: from }), endOf({ place: to }), closedFor([type]));
    }

    // groupTypes(g): the NVR types of group g's members on day D.
    function positionAt(ix, hull, D, status, home, groupTypes) {
      const all = fixesFor(ix, hull);
      const fixes = all.filter(x => x.f.type === 'fix');
      const inside = fixes.filter(x => x.t0 <= D && D <= x.t1).pop();
      if (inside) return { kind: 'at', place: inside.f.place, ll: llOf(inside.f), ev: [inside.f] };
      // Last seen = the fix that ended most recently (a long stay can start before a short fix and end after it).
      const prev = fixes.filter(x => x.t1 < D).reduce((p, x) => (!p || x.t1 >= p.t1 ? x : p), null);
      const next = fixes.find(x => x.t0 > D);
      if (prev && next) {
        if (prev.f.place === next.f.place && prev.f.activity !== 'departed')
          return { kind: 'at', place: prev.f.place, ll: llOf(prev.f), inferred: true, ev: [prev.f, next.f] };
        // In transit: along the sea route prev → via points → next. Via points are time anchors; between two
        // anchors the ship moves at a constant speed. Where the route comes from a group's fixes, the ship sails
        // the group's route: one any member can take, so the escorts don't go through Panama without the carrier.
        const pts = [prev].concat(all.filter(x => x.f.type === 'via' && x.t0 > prev.t1 && x.t0 < next.t0), [next]);
        const T = [prev.t1].concat(pts.slice(1, -1).map(x => x.t0), [next.t0]);
        let i = 0;
        while (i < T.length - 2 && D > T[i + 1]) i++;
        const k = Math.min(1, Math.max(0, (D - T[i]) / ((T[i + 1] - T[i]) || 1)));
        const types = [ships[hull].type];
        for (const g of new Set(pts.map(x => x.f.group).filter(Boolean))) types.push(...groupTypes(g));
        const t = track(pts.map(x => endOf(x.f)), closedFor(types)), total = t.cum[t.cum.length - 1];
        const s = t.at[i] + k * (t.at[i + 1] - t.at[i]);
        return { kind: 'transit', from: prev.f.place, to: next.f.place, ll: along(t, s), route: t.pts,
          progress: total ? s / total : (D - T[0]) / ((T[T.length - 1] - T[0]) || 1), ev: [prev.f, next.f] };
      }
      if (prev) return { kind: 'stale', place: prev.f.place, ll: llOf(prev.f), age: Math.round(D - prev.t1),
        departed: prev.f.activity === 'departed', ev: [prev.f] };
      if (home.port && status.status !== 'deployed' && status.status !== 'underway')
        return { kind: 'assumed', place: home.port, ll: places[home.port].ll, ev: [] };
      return { kind: 'unknown', ev: [] };
    }

    // ---- state of the fleet on date `date`, as believed on `asOf` (default: everything recorded) ----
    function stateAt(date, opts = {}) {
      const D = dayOf(date);
      const ix = indexAt(opts.asOf);
      const out = { date, asOf: opts.asOf || null, ships: {}, groups: {} };
      // Membership first: a group's route depends on who is in it that day.
      const member = {};
      for (const hull of Object.keys(ships)) {
        const m = (member[hull] = membershipAt(ix, hull, D));
        if (m.group) (out.groups[m.group] = out.groups[m.group] || { members: [] }).members.push(hull);
      }
      const groupTypes = g => (out.groups[g] ? out.groups[g].members.map(h => ships[h].type) : []);
      for (const hull of Object.keys(ships)) {
        const m = member[hull];
        const home = homeAt(ix, hull, D);
        const st = statusAt(ix, hull, m.group, D);
        const pos = positionAt(ix, hull, D, st, home, groupTypes);
        out.ships[hull] = { group: m.group, groupUncertain: m.uncertain, groupConf: m.ev ? m.ev.conf : null,
          status: st.status, statusDetail: st.detail,
          home: home.port, homeFromNvr: !!home.fromNvr, pos };
      }
      for (const [g, s] of Object.entries(out.groups)) {
        const flag = groups[g]?.flag;
        s.flag = s.members.includes(flag) ? flag : s.members[0];
        s.pos = out.ships[s.flag].pos;
      }
      return out;
    }

    // Forecasts we held as of R (plans, kept apart from what happened).
    function forecasts(asOf) {
      return beliefs(asOf).filter(e => e.basis === 'forecast');
    }

    // Recording dates in the log, oldest first.
    function recordings() {
      return recs.slice();
    }

    // ---- schema check: returns a list of problems (empty = valid) ----
    function validate(sources) {
      const errs = [], seen = new Set();
      let prevRec = '';
      const srcs = sources ? sources.sources || sources : null;
      // A real calendar date: Date.UTC would quietly turn 2026-13-01 into 2027-01-01.
      const real = s => typeof s === 'string' && DATE.test(s) && isoOf(dayOf(s)) === s;
      const okDate = at => (Array.isArray(at) ? at.length === 2 && real(at[0]) && real(at[1]) && at[0] <= at[1] : real(at));
      for (const e of events) {
        const p = m => errs.push(`${e.id || '(no id)'}: ${m}`);
        if (!e.id || seen.has(e.id)) p('missing or duplicate id');
        seen.add(e.id);
        if (!e.rec || e.rec < prevRec) p('rec missing or earlier than the line before'); else prevRec = e.rec;
        if (!TYPES.includes(e.type)) p(`unknown type ${e.type}`);
        if (e.basis && !BASES.includes(e.basis)) p(`unknown basis ${e.basis}`);
        if (e.conf && !CONFS.includes(e.conf)) p(`unknown conf ${e.conf}`);
        for (const r of e.replaces || []) if (!seen.has(r) || r === e.id) p(`replaces ${r}, which is not an earlier event`);
        for (const s of e.src || []) if (srcs && !srcs[s]) p(`unknown source ${s}`);
        if (e.type === 'retract') { if (!(e.replaces || []).length) p('retract without replaces'); continue; }
        if (!e.ship === !e.group) p('needs exactly one of ship, group');
        if (e.ship && !ships[e.ship]) p(`ship ${e.ship} not in roster`);
        if (e.group && !groups[e.group]) p(`group ${e.group} not in groups.json`);
        if (!okDate(e.at)) p(`bad at ${JSON.stringify(e.at)}`);
        if (e.until && (!okDate(e.until) || hi(e.until) < lo(e.at))) p(`bad until ${JSON.stringify(e.until)}`);
        if (e.type === 'fix' && !places[e.place]) p(`unknown place ${e.place}`);
        if (e.type === 'via' && !(Array.isArray(e.ll) && e.ll.length === 2)) p('via needs ll');
        if (e.type === 'status' && !STATUSES.includes(e.status)) p(`unknown status ${e.status}`);
        if (e.type === 'member' && (e.group || (e.in !== null && !groups[e.in]))) p(`member needs a ship and a known group in (or null)`);
        if (e.type === 'home' && !places[e.port]) p(`unknown port ${e.port}`);
      }
      return errs;
    }

    return { beliefs, stateAt, forecasts, recordings, validate, routeBetween, places, ships, groups, events, dayOf, isoOf, mid, lo, hi };
  }

  // The lane graph, for tools/check_routes.mjs: waypoints, lanes [i, j, inland, canal or null], place overrides
  // and canals.
  function lanes() {
    const S = sea();
    return { waypoints: S.ids.map((id, i) => ({ id, ll: S.ll[i] })), lanes: S.lanes, placeLinks: PLACE_LINKS, canals: CANALS };
  }

  const api = { create, dayOf, isoOf, STATUSES, lanes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FleetLog = api;
})(typeof window !== 'undefined' ? window : globalThis);
