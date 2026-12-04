// ===== FLEET DATA — open-source snapshot =====
// Positions: approximate, from USNI News Fleet & Marine Tracker, TWZ carrier tracker and Navy releases.
const SNAPSHOT = { date: '2026-11-06', label: '6 Nov 2026' };

const SRC = {
  mtFordPUC: { t: 'Military Times — Ford Carrier Strike Group receives Presidential Unit Citation (18 May 2026)', u: 'https://www.militarytimes.com/news/your-navy/2026/05/18/ford-carrier-strike-group-receives-presidential-unit-citation-after-historic-deployment/' },
  mtLincolnPUC: { t: 'Military Times — USS Abraham Lincoln strike group receives Presidential Unit Citation (8 Oct 2026)', u: 'https://www.militarytimes.com/news/your-navy/2026/10/08/uss-abraham-lincoln-strike-group-receives-presidential-unit-citation/' },
  usniTRsg: { t: 'USNI News — TR CSG pulls into Singapore (6 Nov 2026)', u: 'https://news.usni.org/?p=126450' },
  twzSG:    { t: 'TWZ — Roosevelt arrives in Singapore; carrier fleet status (Nov 2026)', u: 'https://www.twz.com/sea/uss-theodore-roosevelt-arrives-in-singapore-last-stop-before-third-strike-group-reaches-the-middle-east' },
  twzOct17: { t: 'TWZ — Where Are The Aircraft Carriers? (17 Oct 2026)', u: 'https://www.twz.com/sea/where-are-the-aircraft-carriers-october-17-2026' },
  arTR:     { t: 'Army Recognition — TR CSG escorts', u: 'https://www.armyrecognition.com/news/navy-news/2026/u-s-prepares-deployment-of-three-aircraft-carriers-to-middle-east-as-washington-weighs-new-iran-action' },
  usniGW:   { t: 'USNI News — Carrier USS George Washington now in the Middle East (20 Aug 2026)', u: 'https://news.usni.org/2026/08/20/carrier-uss-george-washington-now-in-the-middle-east' },
  cpfGuam:  { t: 'CPF — George Washington CSG arrives in Guam (16 Jun 2026)', u: 'https://www.cpf.navy.mil/Newsroom/News/Article/4519052/george-washington-carrier-strike-group-arrives-in-guam/' },
  usniOct5: { t: 'USNI News Fleet & Marine Tracker (5 Oct 2026)', u: 'https://news.usni.org/?p=125702' },
  usniOct13:{ t: 'USNI News Fleet & Marine Tracker (13 Oct 2026)', u: 'https://news.usni.org/?p=125893' },
  usniNov2: { t: 'USNI News Fleet & Marine Tracker (2 Nov 2026)', u: 'https://news.usni.org/?p=126296' },
  kpbsLincoln:{ t: 'KPBS — Shelter Island crowd welcomes home USS Abraham Lincoln (9 Oct 2026)', u: 'https://www.kpbs.org/news/military/2026/10/09/shelter-island-crowd-welcomes-home-uss-abraham-lincoln-some-protest-ship-conditions-and-iran-war' },
  usniNov9: { t: 'USNI News Fleet & Marine Tracker (9 Nov 2026)', u: 'https://news.usni.org/2026/11/09/usni-news-fleet-and-marine-tracker-nov-9-2026' },
  usniWPP6: { t: 'USNI News — Western Pacific Pulse (6 Nov 2026)', u: 'https://news.usni.org/2026/11/06/usni-news-western-pacific-pulse-nov-6-2026' },
  usniGW13: { t: 'USNI News — USS George Washington heading west, Lincoln deployment nears 9 months (13 Aug 2026)', u: 'https://news.usni.org/2026/08/13/uss-george-washington-heading-west-lincoln-deployment-nears-9-months' },
  usniGWscs:{ t: 'USNI News — George Washington CSG in the South China Sea after Philippine-Chinese clashes (27 Jul 2026)', u: 'https://news.usni.org/2026/07/27/george-washington-csg-in-the-south-china-sea-after-philippine-chinese-clashes' },
  usniAug24:{ t: 'USNI News Fleet & Marine Tracker (24 Aug 2026)', u: 'https://news.usni.org/2026/08/24/usni-news-fleet-and-marine-tracker-aug-24-2026' },
  usniTRdep:{ t: 'USNI News — USS Theodore Roosevelt deploys from San Diego, USS Abraham Lincoln near Hawaii (28 Sep 2026)', u: 'https://news.usni.org/2026/09/28/uss-theodore-roosevelt-deploys-from-san-diego-uss-abraham-lincoln-near-hawaii' },
  usniNimitzNor:{ t: 'USNI News — USS Nimitz arrives in Norfolk for homeport shift (9 Jul 2026)', u: 'https://news.usni.org/2026/07/09/uss-nimitz-arrives-in-norfolk-for-homeport-shift' },
  dvidsBenfoldHome:{ t: 'DVIDS — USS Benfold (DDG 65) arrives at new homeport (25 Nov 2025)', u: 'https://www.dvidshub.net/news/552414/uss-benfold-ddg-65-arrives-new-homeport' },
  stripesBenfold:{ t: 'Stars and Stripes — USS Benfold returns home after Pacific deployment (17 Oct 2026)', u: 'https://www.stripes.com/branches/navy/2026-10-17/ben-fold-returns-everett-23181392.html' },
  stripesSmalls:{ t: 'Stars and Stripes — Last Japan-based cruiser departs Yokosuka as Navy phases out Ticonderoga class (5 Oct 2026)', u: 'https://www.stripes.com/theaters/asia_pacific/2026-10-05/uss-robert-smalls-cruiser-yokosuka-japan-23059177.html' },
  stripesBush:{ t: 'Stars and Stripes — Bush CSG in Indian Ocean (24 Apr 2026)', u: 'https://www.stripes.com/branches/navy/2026-04-24/bush-aircraft-carrier-middle-east-indian-ocean-21471610.html' },
  arBush:   { t: 'Army Recognition — two CSGs in Arabian Sea (Oct 2026)', u: 'https://www.armyrecognition.com/news/navy-news/2026/u-s-navy-deploys-two-carrier-strike-groups-near-iran-to-expand-air-power-across-the-arabian-sea' },
  stripesMI:{ t: 'Stars and Stripes — Makin Island ARG deploys (2 Oct 2026)', u: 'https://stripes.com/branches/navy/2026-10-02/makin-island-middle-east-iran-strikes-november-23032862.html' },
  navyNUC:  { t: 'Navy.mil — GHWB CSG awarded Navy Unit Commendation (20 Jul 2015)', u: 'https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/2262844/ghwb-csg-awarded-navy-unit-commendation/' },
  dvidsMUC: { t: 'DVIDS — GW earns Meritorious Unit Commendation (2017)', u: 'https://www.dvidshub.net/news/printable/260953' },
  cpfDamayan:{ t: 'CPF — Operation Damayan 7th Fleet update (Nov 2013)', u: 'https://www.cpf.navy.mil/Newsroom/News/Article/2750750/operation-damayan-7th-fleet-update' },
  wikiMason:{ t: 'Wikipedia — USS Mason (DDG-87), citing ship command history', u: 'https://en.wikipedia.org/wiki/USS_Mason_(DDG-87)' },
  ntCAR:    { t: 'Navy Times — Four ship crews receive Combat Action Ribbon (Nov 2017)', u: 'https://www.navytimes.com/news/your-navy/2017/11/03/four-ship-crews-receive-combat-action-ribbon/' },
  usniBatt: { t: 'USNI News — Mason recognized as best Atlantic Fleet ship (Oct 2017)', u: 'https://news.usni.org/2017/10/18/destroyer-protected-u-s-ships-houthi-cruise-missiles-recognized-best-atlantic-fleet-ship' },
  airlantGHWB:{ t: 'AIRLANT — USS George H.W. Bush command history', u: 'https://www.airlant.usff.navy.mil/Organization/Aircraft-Carriers/USS-George-HW-Bush-CVN-77/Command-History/' },
  twzMay17: { t: 'TWZ — Ford is finally home (17 May 2026)', u: 'https://www.twz.com/sea/where-are-the-carriers-as-of-may-17-2026-ford-is-finally-home' },
  twzOct17L:{ t: 'TWZ — Lincoln returns to San Diego (Oct 2026)', u: 'https://www.twz.com/sea/where-are-the-aircraft-carriers-october-17-2026' },
  pacomMI:  { t: 'CPF photo — Makin Island ARG in transit (Aug 2026)', u: 'https://www.cpf.navy.mil/Photo-Gallery/igphoto/2003986408/' },
  // Unit-award sources
  wikiTR:     { t: 'Wikipedia — USS Theodore Roosevelt (CVN-71), “Ship awards” and history', u: 'https://en.wikipedia.org/wiki/USS_Theodore_Roosevelt_(CVN-71)' },
  wikiChosin: { t: 'Wikipedia — USS Chosin (CG-65), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Chosin' },
  wikiSmalls: { t: 'Wikipedia — USS Robert Smalls (CG-62), “Awards and decorations”', u: 'https://en.wikipedia.org/wiki/USS_Robert_Smalls' },
  wikiBenfold:{ t: 'Wikipedia — USS Benfold (DDG-65), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Benfold' },
  wikiRoss:   { t: 'Wikipedia — USS Ross (DDG-71), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Ross_(DDG-71)' },
  wikiDecatur:{ t: 'Wikipedia — USS Decatur (DDG-73), ship history', u: 'https://en.wikipedia.org/wiki/USS_Decatur_(DDG-73)' },
  wikiCook:   { t: 'Wikipedia — USS Donald Cook (DDG-75), ship history', u: 'https://en.wikipedia.org/wiki/USS_Donald_Cook' },
  wikiMakin:  { t: 'Wikipedia — USS Makin Island (LHD-8), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Makin_Island_(LHD-8)' },
  wikiBoxer:  { t: 'Wikipedia — USS Boxer (LHD-4), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Boxer_(LHD-4)' },
  navsComstock:{ t: 'NavSource — USS Comstock (LSD-45), awards, citations and campaign ribbons', u: 'https://www.navsource.net/archives/10/12/1245.htm' },
  wikiNimitz: { t: 'Wikipedia — USS Nimitz (CVN-68), “Awards and decorations” and history', u: 'https://en.wikipedia.org/wiki/USS_Nimitz' },
  wikiLincoln:{ t: 'Wikipedia — USS Abraham Lincoln (CVN-72), ship history', u: 'https://en.wikipedia.org/wiki/USS_Abraham_Lincoln_(CVN-72)' },
  wikiVinson: { t: 'Wikipedia — USS Carl Vinson (CVN-70), “Awards” and history', u: 'https://en.wikipedia.org/wiki/USS_Carl_Vinson' },
  wikiReagan: { t: 'Wikipedia — USS Ronald Reagan (CVN-76), ship history', u: 'https://en.wikipedia.org/wiki/USS_Ronald_Reagan' },
  wikiIke:    { t: 'Wikipedia — USS Dwight D. Eisenhower (CVN-69), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Dwight_D._Eisenhower' },
  wikiTruman: { t: 'Wikipedia — USS Harry S. Truman (CVN-75), “Awards”', u: 'https://en.wikipedia.org/wiki/USS_Harry_S._Truman' },
  dvidsBattleE19:{ t: 'DVIDS — COMNAVSURFOR announces 2019 Battle “E” winners (Mar 2020)', u: 'https://www.dvidshub.net/news/printable/367554' },
  dvidsBoxerE16: { t: 'DVIDS — Boxer receives 6th consecutive Battle “E” (Mar 2017)', u: 'https://www.dvidshub.net/news/printable/227228' },
  dvidsBoxer24:  { t: 'DVIDS — USS Boxer earns combat readiness, excellence awards (Mar 2024)', u: 'https://www.dvidshub.net/news/printable/466708' },
  dvidsStennisE: { t: 'DVIDS — John C. Stennis earns Battle Effectiveness Award (Feb 2020)', u: 'https://www.dvidshub.net/news/printable/369305' },
  dvidsFordBSF:  { t: 'DVIDS — Gerald R. Ford wins Battleship Fund Award for U.S. Fleet Forces (Jun 2025)', u: 'https://www.dvidshub.net/news/printable/501771' },
  dvidsVinsonE:  { t: 'DVIDS — USS Carl Vinson earns 2025 Battle “E” award (Jun 2026)', u: 'https://www.dvidshub.net/news/printable/566623' },
  mtIkeCAR:      { t: 'Military Times — Ike CSG crew receives Combat Action Ribbon for Red Sea fight (5 Jul 2024)', u: 'https://www.militarytimes.com/news/your-navy/2024/07/05/ike-csg-crew-receives-combat-action-ribbon-for-red-sea-fight/' },
  whroTrumanCAR: { t: 'WHRO — After a delay, Truman strike group sailors will receive Combat Action Ribbon (19 Sep 2025)', u: 'https://www.whro.org/military-veterans/2025-09-19/after-a-delay-sailors-from-the-uss-truman-strike-group-will-receive-a-coveted-combat-award' },
};

// Ribbon definitions (stylized renderings, not regulation-exact)
const AWARD_TYPES = {
  // JMUA: golden yellow 3/16", bluebird 1/4", white 3/16", scarlet 1/8", white, bluebird, golden yellow (in 1/16" units)
  PUC: { name: 'Presidential Unit Citation', stripes: ['#13254d','#e2b23c','#c8102e'], horizontal: true, desc: 'The highest unit award, for extraordinary heroism in action against an armed enemy — the unit equivalent of the Navy Cross.' },
  JMUA: { name: 'Joint Meritorious Unit Award', stripes: ['#e2b23c','#e2b23c','#e2b23c','#5f9ad6','#5f9ad6','#5f9ad6','#5f9ad6','#fff','#fff','#fff','#c8102e','#c8102e','#fff','#fff','#fff','#5f9ad6','#5f9ad6','#5f9ad6','#5f9ad6','#e2b23c','#e2b23c','#e2b23c'], desc: 'Joint (DoD) unit award for meritorious achievement or service in a joint activity; ranks ahead of service unit commendations.' },
  CAR: { name: 'Combat Action Ribbon', stripes: ['#1d3c8f','#fff','#c8102e','#e2b23c','#e2b23c','#e2b23c','#e2b23c','#e2b23c','#e2b23c','#c8102e','#fff','#1d3c8f'], desc: 'Awarded to personnel who performed satisfactorily under enemy fire while actively participating in a ground or surface engagement.' },
  NUC: { name: 'Navy Unit Commendation', stripes: ['#1f6b3a','#1f6b3a','#1f6b3a','#1f6b3a','#1d3c8f','#e2b23c','#c8102e','#1f6b3a','#1f6b3a','#1f6b3a','#1f6b3a'], desc: 'Unit award for outstanding heroism in action, or extremely meritorious service, beyond that normally expected.' },
  MUC: { name: 'Meritorious Unit Commendation', stripes: ['#1f6b3a','#1f6b3a','#1f6b3a','#e2b23c','#1d3c8f','#e2b23c','#c8102e','#e2b23c','#1f6b3a','#1f6b3a','#1f6b3a'], desc: 'Unit award for valorous or meritorious achievement that sets a unit apart from others performing similar service.' },
  E:   { name: 'Navy “E” Ribbon (Battle Efficiency)', stripes: ['#fff','#13254d','#13254d','#13254d','#13254d','#13254d','#13254d','#13254d','#13254d','#13254d','#fff'], mark: 'E', desc: 'Battle Effectiveness award — the top-performing ship in its squadron/class for a competitive cycle.' },
  NEM: { name: 'Navy Expeditionary Medal', stripes: ['#13254d','#13254d','#13254d','#e2b23c','#e2b23c','#13254d','#13254d','#13254d'], desc: 'For landings on foreign territory or operations against hostile forces where no campaign medal is authorized.' },
  CUP: { name: 'Battenberg Cup', trophy: true, desc: 'Annual trophy for the best all-around ship or submarine in the Atlantic Fleet.' },
};

// Hull-type metadata
const TYPES = {
  CVN: { label: 'Aircraft carrier', short: 'CVN' },
  LHD: { label: 'Amphibious assault ship', short: 'LHD' },
  LPD: { label: 'Amphibious transport dock', short: 'LPD' },
  LSD: { label: 'Dock landing ship', short: 'LSD' },
  CG:  { label: 'Guided-missile cruiser', short: 'CG' },
  DDG: { label: 'Guided-missile destroyer', short: 'DDG' },
};

const W = n => 'https://en.wikipedia.org/wiki/' + n;

// honors: kind 'award' (ribbon) | 'action' (notable operation). conf: documented | reported
const SHIPS = {
  'CVN-71': { name: 'USS Theodore Roosevelt', type: 'CVN', cls: 'Nimitz class', comm: 1986, commDate: '25 Oct 1986', crew: 3000, embarkLbl: 'Air wing', embark: '~2,000 (CVW-11)', home: 'San Diego, Calif.', nick: '“Big Stick”', wiki: W('USS_Theodore_Roosevelt_(CVN-71)'),
    honors: [
      { kind: 'award', code: 'JMUA', date: 'date not listed', title: 'Joint Meritorious Unit Award', why: 'Listed in the ship’s awards; period and citation not given in the cited source.', conf: 'reported', src: SRC.wikiTR },
      { kind: 'award', code: 'NUC', date: '1991 · 1995 · 2001', title: 'Navy Unit Commendation (×3)', why: 'Periods match Desert Storm, the 1995 Bosnia operations (battle group award) and the 2001–02 Enduring Freedom deployment. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiTR },
      { kind: 'award', code: 'MUC', date: '1993 · 2008', title: 'Meritorious Unit Commendation (×2)', why: '1993 award followed a 184-day Southern Watch deployment. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiTR },
      { kind: 'award', code: 'E', date: '1989 · 1991 · 1993 · 2001 · 2021', title: 'Battle Efficiency “E” (×5)', why: 'Years as given in the ship-history narrative; the article’s summary list instead gives 1989, 1991, 1993, 2000. The 2021 award, its fifth, was for best West Coast carrier (CNAP).', conf: 'reported', src: SRC.wikiTR },
      { kind: 'award', code: 'CUP', date: '1991 · 1993 · 2001', title: 'Battenberg Cup (×3)', why: 'Best all-around ship in the Atlantic Fleet.', conf: 'reported', src: SRC.wikiTR },
      { kind: 'action', date: 'Jan–Feb 1991', title: 'Operation Desert Storm', why: 'Launched strikes against Iraqi forces during the Gulf War air campaign.', conf: 'documented' },
      { kind: 'action', date: 'Oct 2001 – Mar 2002', title: 'Operation Enduring Freedom', why: 'Among the first carriers to strike Afghanistan after 9/11; set a then-record 159 consecutive days at sea without a port call.', conf: 'documented' },
      
    ] },
  'CG-65': { name: 'USS Chosin', type: 'CG', cls: 'Ticonderoga class', comm: 1991, commDate: '12 Jan 1991', crew: 330, wiki: W('USS_Chosin'), honors: [
      { kind: 'award', code: 'E', date: 'years not listed', title: 'Battle Efficiency “E” (×5)', why: 'Five awards listed; years not given in the cited source.', conf: 'reported', src: SRC.wikiChosin }
    ] },
  'DDG-60': { name: 'USS Paul Hamilton', type: 'DDG', cls: 'Arleigh Burke class (Flight I)', comm: 1995, commDate: '27 May 1995', crew: 300, wiki: W('USS_Paul_Hamilton_(DDG-60)'), honors: [] },
  'DDG-73': { name: 'USS Decatur', type: 'DDG', cls: 'Arleigh Burke class (Flight II)', comm: 1998, commDate: '29 Aug 1998', crew: 300, wiki: W('USS_Decatur_(DDG-73)'),
    honors: [
      { kind: 'award', code: 'E', date: '2006 · awarded 16 Feb 2007', title: 'Battle Efficiency “E”', why: 'Squadron Battle “E” for 2006.', conf: 'reported', src: SRC.wikiDecatur }, { kind: 'action', date: '30 Sep 2018', title: 'Unsafe intercept by PLAN destroyer Lanzhou', why: 'During a freedom-of-navigation transit near Gaven Reef in the Spratlys, a Chinese destroyer closed to roughly 45 yards, forcing Decatur to maneuver.', conf: 'documented' } ] },
  'DDG-120': { name: 'USS Carl M. Levin', type: 'DDG', cls: 'Arleigh Burke class (Flight IIA)', comm: null, commDate: 'c. 2024 (unverified)', crew: 320, wiki: W('USS_Carl_M._Levin'), honors: [] },

  'CVN-73': { name: 'USS George Washington', type: 'CVN', cls: 'Nimitz class', comm: 1992, commDate: '4 Jul 1992', crew: 3000, embarkLbl: 'Air wing', embark: '~2,000 (CVW-5)', home: 'Yokosuka, Japan (forward-deployed)', wiki: W('USS_George_Washington_(CVN-73)'),
    honors: [
      { kind: 'award', code: 'MUC', date: 'Jan–Dec 2015 · awarded 3 Jan 2017', title: 'Meritorious Unit Commendation', why: 'Presented by CNO Adm. John Richardson. Recognized the GW crew’s mission versatility through the 2015 three-carrier hull swap with Theodore Roosevelt and Ronald Reagan.', conf: 'documented', src: SRC.dvidsMUC },
      
      
      { kind: 'action', date: 'Aug 2026 – present', title: 'Middle East deployment', why: 'Left Yokosuka in May for a Western Pacific patrol; redirected to CENTCOM, arriving 19 Aug 2026 to relieve Abraham Lincoln.', conf: 'documented', src: SRC.usniGW },
    ] },
  'CG-62': { name: 'USS Robert Smalls', type: 'CG', cls: 'Ticonderoga class', comm: 1989, commDate: '4 Nov 1989 (as USS Chancellorsville)', crew: 330, home: 'San Diego, Calif. (from Yokosuka, Oct 2026)', wiki: W('USS_Robert_Smalls'),
    honors: [
      { kind: 'award', code: 'JMUA', date: 'date not listed', title: 'Joint Meritorious Unit Award', why: 'Earned as USS Chancellorsville. Period and citation not given in the cited source.', conf: 'reported', src: SRC.wikiSmalls },
      { kind: 'award', code: 'NUC', date: 'date not listed', title: 'Navy Unit Commendation', why: 'Earned as USS Chancellorsville. Period and citation not given in the cited source.', conf: 'reported', src: SRC.wikiSmalls },
      { kind: 'award', code: 'MUC', date: 'dates not listed', title: 'Meritorious Unit Commendation (×4)', why: 'Earned as USS Chancellorsville. Periods and citations not given in the cited source.', conf: 'reported', src: SRC.wikiSmalls },
      { kind: 'award', code: 'E', date: '1994 · 1995 · 1999 · 2000 · 2001 · 2002 · 2003', title: 'Battle Efficiency “E” (×7)', why: 'Earned as USS Chancellorsville, including five consecutive years 1999–2003 (gold “E”).', conf: 'reported', src: SRC.wikiSmalls }, ] },
  'DDG-86': { name: 'USS Shoup', type: 'DDG', cls: 'Arleigh Burke class (Flight IIA)', comm: 2002, commDate: '22 Jun 2002', crew: 320, home: 'Yokosuka, Japan', wiki: W('USS_Shoup'), honors: [] },
  'DDG-65': { name: 'USS Benfold', type: 'DDG', cls: 'Arleigh Burke class (Flight I)', comm: 1996, commDate: '30 Mar 1996', crew: 300, home: 'Everett, Wash. (from Yokosuka, Nov 2025)', wiki: W('USS_Benfold'), honors: [
      { kind: 'award', code: 'NUC', date: 'Oct 1997 – Apr 1998', title: 'Navy Unit Commendation', why: 'Period listed in ship history. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiBenfold },
      { kind: 'award', code: 'MUC', date: 'Jan 1999 – Sep 2001', title: 'Meritorious Unit Commendation', why: 'As part of the Constellation battle group. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiBenfold },
      { kind: 'award', code: 'E', date: '1997 · 1999 · 2001 · 2003 · 2004 · 2005 · 2007 · 2009 · 2018 · 2021 · 2022', title: 'Battle Efficiency “E” (×11)', why: 'The 2003 award is listed under Higgins (DDG-76) on the Navy awards site because of the Benfold/Higgins Sea Swap crew exchange.', conf: 'reported', src: SRC.wikiBenfold }
    ] },

  'CVN-77': { name: 'USS George H.W. Bush', type: 'CVN', cls: 'Nimitz class (10th & final)', comm: 2009, commDate: '10 Jan 2009', crew: 3000, embarkLbl: 'Air wing', embark: '~2,000 (CVW-7)', home: 'Norfolk, Va.', wiki: W('USS_George_H.W._Bush'),
    honors: [
      { kind: 'award', code: 'NUC', date: '18 Mar – 27 Oct 2014 · approved 30 Jun 2015', title: 'Navy Unit Commendation (strike group)', why: 'Approved by SECNAV Ray Mabus. The strike group flew 1,800+ sorties, expended 200+ bombs and launched 47 land-attack missiles in Operations Enduring Freedom and Inherent Resolve.', conf: 'documented', src: SRC.navyNUC },
      { kind: 'action', date: 'Aug 2014', title: 'First carrier in Operation Inherent Resolve', why: 'The strike group’s units were the first U.S. naval forces to strike ISIS in Iraq, launching from the Persian Gulf.', conf: 'documented', src: SRC.airlantGHWB },
      { kind: 'action', date: 'Mar 2026 – present', title: 'Operation Epic Fury deployment', why: 'Departed Norfolk 31 Mar 2026, sailed around Africa and entered CENTCOM in April; ~220 days deployed as of early Nov. Unit awards for this deployment not yet published.', conf: 'documented', src: SRC.stripesBush },
    ] },
  'DDG-71': { name: 'USS Ross', type: 'DDG', cls: 'Arleigh Burke class (Flight I)', comm: 1997, commDate: '28 Jun 1997', crew: 300, wiki: W('USS_Ross_(DDG-71)'),
    honors: [
      { kind: 'award', code: 'NUC', date: 'Oct 2001 – Apr 2002 · 7 Apr 2017', title: 'Navy Unit Commendation (×2)', why: 'Periods match the post-9/11 Enduring Freedom deployment and the Shayrat Tomahawk strike. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiRoss },
      { kind: 'award', code: 'MUC', date: '11–19 Sep 2002', title: 'Meritorious Unit Commendation', why: 'Period listed in ship history. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiRoss },
      { kind: 'award', code: 'E', date: '1999 · 2004', title: 'Battle Efficiency “E” (×2)', why: 'Years listed in ship history.', conf: 'reported', src: SRC.wikiRoss },
      { kind: 'award', code: 'E', date: '2019 · announced Mar 2020', title: 'Battle Efficiency “E”', why: 'Named by Commander, Naval Surface Force as the Rota, Spain–based winner for 2019.', conf: 'documented', src: SRC.dvidsBattleE19 }, { kind: 'action', date: '7 Apr 2017', title: 'Shayrat airbase strike', why: 'With USS Porter, fired 59 Tomahawks at Syria’s Shayrat airbase in response to the Khan Shaykhun chemical attack.', conf: 'documented' } ] },
  'DDG-75': { name: 'USS Donald Cook', type: 'DDG', cls: 'Arleigh Burke class (Flight II)', comm: 1998, commDate: '4 Dec 1998', crew: 300, wiki: W('USS_Donald_Cook'),
    honors: [
      { kind: 'award', code: 'E', date: '2011 · awarded 24 Feb 2012', title: 'Battle Efficiency “E”', why: 'Squadron Battle “E” for 2011.', conf: 'reported', src: SRC.wikiCook }, { kind: 'action', date: 'Apr 2016', title: 'Su-24 low passes in the Baltic', why: 'Russian Su-24 jets made repeated simulated-attack passes within tens of feet of the ship in international waters.', conf: 'documented' } ] },
  'DDG-87': { name: 'USS Mason', type: 'DDG', cls: 'Arleigh Burke class (Flight IIA)', comm: 2003, commDate: '12 Apr 2003', crew: 320, home: 'Mayport, Fla.', wiki: W('USS_Mason_(DDG-87)'),
    honors: [
      { kind: 'award', code: 'CAR', date: '9–15 Oct 2016 · awarded 2017', title: 'Combat Action Ribbon', why: 'Targeted by Houthi coastal anti-ship cruise missiles near Bab el-Mandeb; fired two SM-2s and an ESSM in defense. First ship CAR for ops in international waters since 1991.', conf: 'documented', src: SRC.ntCAR },
      { kind: 'award', code: 'CUP', date: '2016 · announced May 2017', title: 'Battenberg Cup', why: 'Best all-around ship in the Atlantic Fleet — from a January 2016 INSURV through a deployment in which Mason defended itself, Ponce and Nitze from cruise missile attack.', conf: 'documented', src: SRC.usniBatt },
      { kind: 'award', code: 'NUC', date: 'Oct 2006 – May 2007', title: 'Navy Unit Commendation', why: 'Deployment period. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiMason },
      { kind: 'award', code: 'NUC', date: 'Sep 2008 – Apr 2009', title: 'Navy Unit Commendation', why: 'Deployment with the Theodore Roosevelt strike group. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiMason },
      { kind: 'award', code: 'MUC', date: 'Jan 2011 – Nov 2012', title: 'Meritorious Unit Commendation', why: 'Period includes the April 2011 interception of a pirate mother-ship in the Arabian Sea. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiMason },
      { kind: 'award', code: 'E', date: '2004 · 2005 · 2016', title: 'Battle Efficiency “E” (×3)', why: 'Top-performing ship in squadron competition; 2016 award from Destroyer Squadron 26.', conf: 'reported', src: SRC.wikiMason },
      { kind: 'award', code: 'NEM', date: 'Sep – Nov 2013', title: 'Navy Expeditionary Medal', why: 'Period listed in ship history. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiMason },
      { kind: 'action', date: '12 Jan 2024', title: 'Tomahawk strikes on Houthi targets', why: 'With Philippine Sea and Gravely, fired Tomahawks at Houthi sites in Yemen alongside Eisenhower’s air wing.', conf: 'documented', src: SRC.wikiMason },
    ] },

  'LHD-8': { name: 'USS Makin Island', type: 'LHD', cls: 'Wasp class (modified)', comm: 2009, commDate: '24 Oct 2009', crew: 1100, embarkLbl: 'Marines', embark: '~1,700 (13th MEU)', home: 'San Diego, Calif.', wiki: W('USS_Makin_Island'),
    honors: [
      { kind: 'award', code: 'E', date: '2012 · 2016 · 2023', title: 'Battle Efficiency “E” (×3)', why: 'Years listed in ship’s awards.', conf: 'reported', src: SRC.wikiMakin },
      
      
    ] },
  'LPD-23': { name: 'USS Anchorage', type: 'LPD', cls: 'San Antonio class', comm: 2013, commDate: '4 May 2013', crew: 380, embarkLbl: 'Marines', embark: '~700', home: 'San Diego, Calif.', wiki: W('USS_Anchorage_(LPD-23)'),
    honors: [ ] },
  'LPD-26': { name: 'USS John P. Murtha', type: 'LPD', cls: 'San Antonio class', comm: 2016, commDate: '15 Oct 2016', crew: 380, embarkLbl: 'Marines', embark: '~700', home: 'San Diego, Calif.', wiki: W('USS_John_P._Murtha'), honors: [
      { kind: 'award', code: 'E', date: '2019 · announced Mar 2020', title: 'Battle Efficiency “E”', why: 'Named by Commander, Naval Surface Force among the San Diego–based winners for 2019.', conf: 'documented', src: SRC.dvidsBattleE19 }
    ] },

  'LHD-4': { name: 'USS Boxer', type: 'LHD', cls: 'Wasp class', comm: 1995, commDate: '11 Feb 1995', crew: 1100, embarkLbl: 'Marines', embark: '~1,700 (11th MEU)', home: 'San Diego, Calif.', wiki: W('USS_Boxer_(LHD-4)'),
    honors: [
      { kind: 'award', code: 'E', date: '1995 · 1998 · 1999 · 2001 · 2003 · 2007 · 2011–2017', title: 'Battle Efficiency “E” (×13)', why: 'Calendar years listed in ship’s awards. A Navy release confirms the 2016 award was the sixth consecutive and 12th overall.', conf: 'reported', src: SRC.wikiBoxer },
      { kind: 'award', code: 'E', date: 'announced Mar 2024', title: 'Battle Effectiveness Award', why: 'One of seven Navy-wide awards announced in March 2024; the release does not state the competition year (likely 2023).', conf: 'documented', src: SRC.dvidsBoxer24 }, { kind: 'action', date: '18 Jul 2019', title: 'Iranian drone downed, Strait of Hormuz', why: 'An embarked Marine LMADIS counter-drone system jammed an Iranian UAV that closed on the ship.', conf: 'documented' } ] },
  'LSD-45': { name: 'USS Comstock', type: 'LSD', cls: 'Whidbey Island class', comm: 1990, commDate: '3 Feb 1990', crew: 330, embarkLbl: 'Marines', embark: '~400', wiki: W('USS_Comstock_(LSD-45)'), honors: [
      { kind: 'award', code: 'JMUA', date: 'dates not listed', title: 'Joint Meritorious Unit Award (×2)', why: 'Listed on the ship’s ribbon board. Periods and citations not given in the cited source.', conf: 'reported', src: SRC.navsComstock },
      { kind: 'award', code: 'NUC', date: 'dates not listed', title: 'Navy Unit Commendation (×2)', why: 'Listed on the ship’s ribbon board. Periods and citations not given in the cited source.', conf: 'reported', src: SRC.navsComstock },
      { kind: 'award', code: 'MUC', date: 'date not listed', title: 'Meritorious Unit Commendation', why: 'Listed on the ship’s ribbon board. Period and citation not given in the cited source.', conf: 'reported', src: SRC.navsComstock },
      { kind: 'award', code: 'E', date: 'years not listed', title: 'Battle Efficiency “E” (×5)', why: 'Five awards listed; years not given in the cited source.', conf: 'reported', src: SRC.navsComstock }
    ] },
  'LPD-27': { name: 'USS Portland', type: 'LPD', cls: 'San Antonio class', comm: 2017, commDate: '14 Dec 2017', crew: 380, embarkLbl: 'Marines', embark: '~700', wiki: W('USS_Portland_(LPD-27)'),
    honors: [ ] },

  'CVN-68': { name: 'USS Nimitz', type: 'CVN', cls: 'Nimitz class (lead ship)', comm: 1975, commDate: '3 May 1975', crew: 3000, embarkLbl: 'Air wing', embark: 'CVW-1 (training det.)', home: 'Norfolk, Va. (from Bremerton, Jul 2026)', wiki: W('USS_Nimitz'),
    honors: [
      { kind: 'award', code: 'NUC', date: 'dates not listed', title: 'Navy Unit Commendation (×3)', why: 'Ribbon with two service stars. Periods and citations not given in the cited source.', conf: 'reported', src: SRC.wikiNimitz },
      { kind: 'award', code: 'MUC', date: '2007–2008 · awarded Jan 2010', title: 'Meritorious Unit Commendation', why: 'For back-to-back deployments supporting the wars in Iraq and Afghanistan.', conf: 'reported', src: SRC.wikiNimitz },
      { kind: 'award', code: 'E', date: '1976 · 2003 · 2005 · 2007', title: 'Battle Efficiency “E” (×4)', why: 'Years mentioned in ship history; the 2003 award was shared with CVW-11.', conf: 'reported', src: SRC.wikiNimitz },
      { kind: 'award', code: 'NEM', date: 'dates not listed', title: 'Navy Expeditionary Medal (×7)', why: 'Ribbon with six service stars. Periods not given in the cited source.', conf: 'reported', src: SRC.wikiNimitz },
      { kind: 'action', date: 'Apr 1980', title: 'Operation Eagle Claw', why: 'Launched the RH-53D helicopters for the failed attempt to rescue U.S. hostages in Tehran.', conf: 'documented' },
      { kind: 'action', date: '19 Aug 1981', title: 'Gulf of Sidra incident', why: 'Two F-14s from VF-41 shot down two Libyan Su-22s that fired on them.', conf: 'documented' },
      
    ] },
  'CVN-72': { name: 'USS Abraham Lincoln', type: 'CVN', cls: 'Nimitz class', comm: 1989, commDate: '11 Nov 1989', crew: 3000, home: 'San Diego → Bremerton (by end 2026)', wiki: W('USS_Abraham_Lincoln_(CVN-72)'),
    honors: [
      { kind: 'award', code: 'PUC', date: 'Nov 2025 – Oct 2026 · presented 7 Oct 2026', title: 'Presidential Unit Citation (strike group)', why: '“For extraordinary heroism against enemy forces” in Operation Epic Fury. Presented at sea by Defense Secretary Hegseth the day before the carrier returned to San Diego after a 321-day deployment.', conf: 'documented', src: SRC.mtLincolnPUC },
      { kind: 'award', code: 'MUC', date: '1998 · 2000', title: 'Meritorious Unit Commendation (×2, battle group)', why: 'Awarded to the carrier battle group for the 1998 and 2000 Southern Watch deployments to the Persian Gulf. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiLincoln },
      { kind: 'award', code: 'E', date: '2010 · awarded 3 Feb 2011', title: 'Battle Efficiency “E”', why: 'For high standards of excellence and combat readiness.', conf: 'reported', src: SRC.wikiLincoln }, { kind: 'action', date: 'Nov 2025 – 10 Oct 2026', title: '10-month Epic Fury deployment', why: 'Extended Middle East deployment of 300+ days supporting operations against Iran, relieved by George Washington.', conf: 'documented', src: SRC.twzOct17L } ] },
  'CVN-70': { name: 'USS Carl Vinson', type: 'CVN', cls: 'Nimitz class', comm: 1982, commDate: '13 Mar 1982', crew: 3000, home: 'San Diego, Calif.', wiki: W('USS_Carl_Vinson'), honors: [
      { kind: 'award', code: 'CAR', date: '2025', title: 'Combat Action Ribbon', why: 'For combat support against the Houthis in the Red Sea during the 2024–25 deployment. No Navy announcement found; listed in the cited source only.', conf: 'reported', src: SRC.wikiVinson },
      { kind: 'award', code: 'E', date: '2025 · announced 1 May 2026', title: 'Battle Efficiency “E”', why: 'Aircraft carrier Battle “E” for 2025 from Commander, Naval Air Forces; 11 departments also earned distinction.', conf: 'documented', src: SRC.dvidsVinsonE },
      { kind: 'award', code: 'E', date: '1990 · 1996 · 1998 · 2001 · 2004 · 2011 · 2015 · 2018 · 2024', title: 'Battle Efficiency “E” (×9)', why: 'Years listed in ship’s awards; 1990 was its first COMNAVAIRPAC Battle “E”.', conf: 'reported', src: SRC.wikiVinson },
      { kind: 'award', code: 'NUC', date: '1998 · 2001', title: 'Navy Unit Commendation (×2)', why: 'Years listed in ship’s awards. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiVinson },
      { kind: 'award', code: 'MUC', date: '1985 · 1995 · 1996 · 1999 · 2012', title: 'Meritorious Unit Commendation (×5)', why: 'First award for operations Nov 1984 – May 1985. Citation text not in the cited source.', conf: 'reported', src: SRC.wikiVinson }
    ] },
  'CVN-76': { name: 'USS Ronald Reagan', type: 'CVN', cls: 'Nimitz class', comm: 2003, commDate: '12 Jul 2003', crew: 3000, home: 'Bremerton, Wash.', wiki: W('USS_Ronald_Reagan'), honors: [
      { kind: 'award', code: 'E', date: '2006 · 2008 · 2009', title: 'Battle Efficiency “E” (×3)', why: 'The 2006 award was the ship’s first (West Coast carrier, CNAP); 2009 made three in four years.', conf: 'reported', src: SRC.wikiReagan }
    ] },
  'CVN-69': { name: 'USS Dwight D. Eisenhower', type: 'CVN', cls: 'Nimitz class', comm: 1977, commDate: '18 Oct 1977', crew: 3000, home: 'Norfolk, Va.', wiki: W('USS_Dwight_D._Eisenhower'), honors: [
      { kind: 'award', code: 'CAR', date: 'Oct 2023 – Apr 2024 · approved 2024', title: 'Combat Action Ribbon (strike group)', why: 'Approved by SECNAV Carlos Del Toro and NAVCENT for the strike group’s Red Sea engagements against Houthi missiles and drones.', conf: 'documented', src: SRC.mtIkeCAR },
      { kind: 'award', code: 'NUC', date: '1980 · others not listed', title: 'Navy Unit Commendation (×3)', why: 'The 1980 award was for the extended Indian Ocean cruise during the Iran hostage crisis. Other periods not given in the cited source.', conf: 'reported', src: SRC.wikiIke },
      { kind: 'award', code: 'MUC', date: 'dates not listed', title: 'Meritorious Unit Commendation (×8)', why: 'Ribbon with one silver and two bronze stars. Periods not given in the cited source.', conf: 'reported', src: SRC.wikiIke },
      { kind: 'award', code: 'E', date: '1979 · 1980 · 1981 · 1985 · 1990 · 1998 · 1999 · 2006 · 2012 · 2022', title: 'Battle Efficiency “E” (×10)', why: 'Most battle-efficient carrier in the Atlantic Fleet in each listed year.', conf: 'reported', src: SRC.wikiIke },
      { kind: 'award', code: 'NEM', date: 'dates not listed', title: 'Navy Expeditionary Medal (×3)', why: 'Ribbon with two bronze stars. Periods not given in the cited source.', conf: 'reported', src: SRC.wikiIke }
    ] },
  'CVN-78': { name: 'USS Gerald R. Ford', type: 'CVN', cls: 'Ford class (lead ship)', comm: 2017, commDate: '22 Jul 2017', crew: 2600, home: 'Norfolk, Va.', wiki: W('USS_Gerald_R._Ford'),
    honors: [
      { kind: 'award', code: 'PUC', date: 'Jun 2025 – May 2026 · presented 16 May 2026', title: 'Presidential Unit Citation (strike group)', why: 'For combat in Operation Epic Fury against Iran during an 11-month deployment that also covered the Red Sea, Mediterranean and Caribbean. Presented by Defense Secretary Hegseth at Norfolk on homecoming day; the first PUC of the Iran war.', conf: 'documented', src: SRC.mtFordPUC },
      { kind: 'award', code: 'CUP', date: '2023', title: 'Battenberg Cup', why: 'Best all-around ship in the Fleet; cited in the Navy release on the ship’s 2024 Battleship Fund Award.', conf: 'documented', src: SRC.dvidsFordBSF },
      { kind: 'award', code: 'E', date: 'c. 2023–2025 (years not stated)', title: 'Battle Efficiency “E” (×2)', why: 'A June 2025 Navy release says the ship earned two Battle “E” awards in the past two years without naming the years.', conf: 'documented', src: SRC.dvidsFordBSF }, { kind: 'action', date: 'Jun 2025 – May 2026', title: 'Absolute Resolve & Middle East deployment', why: 'Redirected to the Caribbean in Nov 2025 ahead of Operation Absolute Resolve, then to the Middle East; logged a modern-era record deployment before returning home in May 2026.', conf: 'documented', src: SRC.twzMay17 } ] },
  'CVN-75': { name: 'USS Harry S. Truman', type: 'CVN', cls: 'Nimitz class', comm: 1998, commDate: '25 Jul 1998', crew: 3000, wiki: W('USS_Harry_S._Truman'), honors: [
      { kind: 'award', code: 'CAR', date: 'Dec 2024 – May 2025 · approved 1 Jun 2025', title: 'Combat Action Ribbon (strike group)', why: 'For Red Sea combat against the Houthis; hostile-fire dates were not verified until 11 Aug 2025, delaying the award to individual sailors.', conf: 'documented', src: SRC.whroTrumanCAR },
      { kind: 'award', code: 'CUP', date: '2003', title: 'Battenberg Cup', why: 'Best all-around ship in the Atlantic Fleet.', conf: 'reported', src: SRC.wikiTruman },
      { kind: 'award', code: 'E', date: '2003 · 2004 · 2005 · 2008 · 2009 · 2010 · 2014', title: 'Battle Efficiency “E” (×7)', why: 'East Coast aircraft carrier Battle “E”.', conf: 'reported', src: SRC.wikiTruman }
    ] },
  'CVN-74': { name: 'USS John C. Stennis', type: 'CVN', cls: 'Nimitz class', comm: 1995, commDate: '9 Dec 1995', crew: 3000, wiki: W('USS_John_C._Stennis'), honors: [
      { kind: 'award', code: 'E', date: '2019 · awarded 5 Mar 2020', title: 'Battle Efficiency “E”', why: 'For sustained performance through 2019, competing against other Nimitz-class carriers.', conf: 'documented', src: SRC.dvidsStennisE }
    ] },
};

// Fleet areas — label anchors
const FLEETS = [
  { n: '2nd Fleet', p: [-52, 38] }, { n: '3rd Fleet', p: [-140, 22] }, { n: '4th Fleet', p: [-30, -12] },
  { n: '5th Fleet', p: [54, 8] }, { n: '6th Fleet', p: [15, 40] }, { n: '7th Fleet', p: [140, 10] },
];

// status: deployed | underway | inport | maint
const GROUPS = [
  { id: 'tr', name: 'Theodore Roosevelt CSG', short: 'TR CSG', kind: 'CSG', desig: 'Carrier Strike Group 9', status: 'deployed', fleet: '7th Fleet', flag: 'CVN-71',
    pos: [104.0, 1.33], asOf: '2026-11-06', place: 'Changi Naval Base, Singapore',
    note: 'Port visit after Keen Sword 27 (Decatur berthed at Sembawang). Next transits the Strait of Malacca toward CENTCOM, arrival expected no earlier than mid-November; expected to relieve the George Washington CSG. Deployed with Leidos’ Seahawk medium USV — the first large unmanned vessel to deploy with a carrier strike group.',
    embarked: 'Carrier Air Wing 11 · Destroyer Squadron 23', personnel: '~5,000',
    ships: [ ['CVN-71','confirmed'], ['CG-65','confirmed'], ['DDG-60','confirmed'], ['DDG-73','confirmed'] ],
    track: [ [-117.2, 32.7, 'San Diego', '27 Sep'], [-150, 28, 'Pacific transit', ''], [139.67, 35.29, 'Yokosuka', '16–19 Oct'], [134, 30, 'Keen Sword 27', '19–29 Oct'], [113, 12, 'South China Sea', 'early Nov'], [104.0, 1.33, 'Singapore', '6 Nov'] ],
    sources: [SRC.usniTRsg, SRC.usniWPP6, SRC.usniNov2, SRC.usniTRdep, SRC.twzSG, SRC.twzOct17] },

  { id: 'gw', name: 'George Washington CSG', short: 'GW CSG', kind: 'CSG', desig: 'Carrier Strike Group 5', status: 'deployed', fleet: '5th Fleet', flag: 'CVN-73',
    pos: [62.0, 22.0], asOf: '2026-11-06', place: 'Arabian Sea (approx.)',
    note: 'Japan’s forward-deployed carrier, 167 days out of Yokosuka and in the Arabian Sea since relieving Abraham Lincoln on 19 Aug, supporting U.S. operations in the Middle East. Theodore Roosevelt is expected to relieve it. Robert Smalls detached in late August and Benfold did not follow it west; Ross joined from the Bush group by 2 Nov.',
    embarked: 'Carrier Air Wing 5 · Destroyer Squadron 15', personnel: '—',
    ships: [ ['CVN-73','confirmed'], ['DDG-86','confirmed'], ['DDG-71','confirmed'] ],
    track: [ [139.67, 35.29, 'Yokosuka', '23 May'], [144.65, 13.44, 'Guam', '16 Jun'], [114, 13, 'South China Sea', 'late Jul–Aug'], [101.0, 2.8, 'Strait of Malacca', '13 Aug'], [62.0, 22.0, 'Arabian Sea', '19 Aug →'] ],
    sources: [SRC.usniNov2, SRC.usniNov9, SRC.usniGW, SRC.usniGW13, SRC.usniGWscs, SRC.usniAug24, SRC.cpfGuam, SRC.twzSG] },

  { id: 'ghwb', name: 'George H.W. Bush CSG', short: 'GHWB CSG', kind: 'CSG', desig: 'Carrier Strike Group 10', status: 'deployed', fleet: '5th Fleet', flag: 'CVN-77',
    pos: [66.0, 16.5], asOf: '2026-11-06', place: 'Arabian Sea (approx.)',
    note: '~220 days deployed. Left the Middle East for a Phuket port call 4–9 Oct, then returned to the Arabian Sea. Ross moved to the George Washington group by 2 Nov; Mason now operates independently in the region.',
    embarked: 'Carrier Air Wing 7 · Destroyer Squadron 22', personnel: '—',
    ships: [ ['CVN-77','confirmed'], ['DDG-75','confirmed'] ],
    track: [ [-76.33, 36.95, 'Norfolk', '31 Mar'], [-20, 0, 'South Atlantic', ''], [18, -37, 'Off southern Africa', '13 Apr'], [65, -5, 'Indian Ocean', '23 Apr'], [61, 20, 'Arabian Sea', 'Apr–Sep'], [98.3, 7.88, 'Phuket', '4–9 Oct'], [66.0, 16.5, 'Arabian Sea', 'mid-Oct →'] ],
    sources: [SRC.usniNov2, SRC.usniNov9, SRC.usniOct13, SRC.usniOct5, SRC.stripesBush, SRC.twzSG] },

  { id: 'boxer', name: 'Boxer ARG', short: 'Boxer ARG', kind: 'ARG', desig: 'w/ 11th Marine Expeditionary Unit', status: 'deployed', fleet: '5th Fleet', flag: 'LHD-4',
    pos: [68.0, 8.0], asOf: '2026-11-02', place: 'Indian Ocean (last reported)',
    note: 'Nearly eight months deployed and due for relief; Makin Island ARG is reportedly inbound to take over. Moved from the Arabian Sea into the Indian Ocean by 2 Nov; no source yet says it is heading home.',
    embarked: '11th MEU · VMM-163 (Rein) · VMFA-122 F-35B', personnel: '—',
    ships: [ ['LHD-4','confirmed'], ['LSD-45','confirmed'], ['LPD-27','confirmed'] ],
    track: [],
    sources: [SRC.usniNov2, SRC.usniOct13, SRC.stripesMI, SRC.twzSG] },

  { id: 'makin', name: 'Makin Island ARG', short: 'Makin Island ARG', kind: 'ARG', desig: 'w/ 13th Marine Expeditionary Unit', status: 'deployed', fleet: '7th Fleet', flag: 'LHD-8',
    pos: [139.67, 35.29], asOf: '2026-11-06', place: 'Yokosuka, Japan',
    note: 'Deployed from San Diego 28 Sep with 2,200+ Marines; the whole ARG has been in Yokosuka since 26 Oct. Anchorage and John P. Murtha joined the shore phase of Exercise Malabar 2026 there from 5 Nov. Reportedly bound for the Middle East to relieve the Boxer ARG (destination not officially confirmed).',
    embarked: '13th MEU · VMM-364 (Rein) · VMFA-211 F-35B', personnel: '2,200+ Marines',
    ships: [ ['LHD-8','confirmed'], ['LPD-23','confirmed'], ['LPD-26','confirmed'] ],
    track: [ [-117.2, 32.7, 'San Diego', '28 Sep'], [-157.95, 21.35, 'Pearl Harbor', '8–12 Oct'], [141.32, 24.78, 'Iwo Jima', '24 Oct'], [139.67, 35.29, 'Yokosuka', '26 Oct →'] ],
    sources: [SRC.usniWPP6, SRC.usniNov2, SRC.usniOct13, SRC.stripesMI, SRC.twzSG] },

  { id: 'nimitz', name: 'Nimitz', short: 'Nimitz', kind: 'CVN', desig: 'Carrier qualifications', status: 'underway', fleet: '2nd Fleet', flag: 'CVN-68',
    pos: [-72.5, 35.2], asOf: '2026-11-06', place: 'Western Atlantic (undisclosed)',
    note: 'Underway since 27 Oct as a training carrier: carrier qualifications for CVW-1 and fleet replacement pilots, and student naval aviators in T-45s from Training Air Wing 1 (5 Nov). Homeported in Norfolk since July; deactivation planned for March 2027. Not deployed as a strike group.',
    embarked: 'No air wing — carrier qualifications for CVW-1, VFA-106 and training air wings', personnel: '—', ships: [ ['CVN-68','confirmed'] ], track: [], sources: [SRC.twzSG, SRC.usniNimitzNor] },

  { id: 'lincoln', name: 'Abraham Lincoln', short: 'Lincoln', kind: 'CVN', status: 'inport', fleet: '3rd Fleet', flag: 'CVN-72', pos: [-117.2, 32.7], asOf: '2026-11-06', place: 'NAS North Island, San Diego', note: 'Home since 8 Oct after a 300+ day deployment. Shifting homeport to Bremerton by year’s end ahead of drydocking.', ships: [['CVN-72','confirmed']], track: [], sources: [SRC.twzSG, SRC.kpbsLincoln, SRC.usniOct13] },
  { id: 'vinson', name: 'Carl Vinson', short: 'Vinson', kind: 'CVN', status: 'inport', fleet: '3rd Fleet', flag: 'CVN-70', pos: [-117.2, 32.7], asOf: '2026-11-06', place: 'San Diego', note: 'Pierside; has not been to sea since September.', ships: [['CVN-70','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'reagan', name: 'Ronald Reagan', short: 'Reagan', kind: 'CVN', status: 'inport', fleet: '3rd Fleet', flag: 'CVN-76', pos: [-122.63, 47.56], asOf: '2026-11-03', place: 'Bremerton, Wash.', note: 'Returned 3 Nov; completing certifications after maintenance.', ships: [['CVN-76','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'ike', name: 'Dwight D. Eisenhower', short: 'Ike', kind: 'CVN', status: 'inport', fleet: '2nd Fleet', flag: 'CVN-69', pos: [-76.33, 36.95], asOf: '2026-11-05', place: 'Naval Station Norfolk', note: 'Returned 5 Nov after a one-day underway.', ships: [['CVN-69','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'ford', name: 'Gerald R. Ford', short: 'Ford', kind: 'CVN', status: 'maint', fleet: '2nd Fleet', flag: 'CVN-78', pos: [-76.33, 36.95], asOf: '2026-11-06', place: 'Norfolk', note: 'Post-deployment maintenance since July; expected to finish by March 2027.', ships: [['CVN-78','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'truman', name: 'Harry S. Truman', short: 'Truman', kind: 'CVN', status: 'maint', fleet: '2nd Fleet', flag: 'CVN-75', pos: [-76.43, 36.98], asOf: '2026-11-06', place: 'Newport News, Va.', note: 'Just began Refueling and Complex Overhaul (RCOH).', ships: [['CVN-75','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'stennis', name: 'John C. Stennis', short: 'Stennis', kind: 'CVN', status: 'maint', fleet: '2nd Fleet', flag: 'CVN-74', pos: [-76.43, 36.98], asOf: '2026-11-06', place: 'Newport News, Va.', note: 'Tail end of its Refueling and Complex Overhaul (RCOH).', ships: [['CVN-74','confirmed']], track: [], sources: [SRC.twzSG] },
];
