// ===== FLEET DATA — open-source snapshot =====
// Positions: approximate, from USNI News Fleet & Marine Tracker, TWZ carrier tracker and Navy releases.
const SNAPSHOT = { date: '2026-11-06', label: '6 Nov 2026' };

const SRC = {
  usniTRsg: { t: 'USNI News — TR CSG pulls into Singapore (6 Nov 2026)', u: 'https://news.usni.org/?p=126450' },
  twzSG:    { t: 'TWZ — Roosevelt arrives in Singapore; carrier fleet status (Nov 2026)', u: 'https://www.twz.com/sea/uss-theodore-roosevelt-arrives-in-singapore-last-stop-before-third-strike-group-reaches-the-middle-east' },
  twzOct17: { t: 'TWZ — Where Are The Aircraft Carriers? (17 Oct 2026)', u: 'https://www.twz.com/sea/where-are-the-aircraft-carriers-october-17-2026' },
  arTR:     { t: 'Army Recognition — TR CSG escorts', u: 'https://www.armyrecognition.com/news/navy-news/2026/u-s-prepares-deployment-of-three-aircraft-carriers-to-middle-east-as-washington-weighs-new-iran-action' },
  usniGW:   { t: 'USNI News — Carrier USS George Washington now in the Middle East (20 Aug 2026)', u: 'https://news.usni.org/2026/08/20/carrier-uss-george-washington-now-in-the-middle-east' },
  cpfGuam:  { t: 'CPF — George Washington CSG arrives in Guam (16 Jun 2026)', u: 'https://www.cpf.navy.mil/Newsroom/News/Article/4519052/george-washington-carrier-strike-group-arrives-in-guam/' },
  usniOct5: { t: 'USNI News Fleet & Marine Tracker (5 Oct 2026)', u: 'https://news.usni.org/?p=125702' },
  usniOct13:{ t: 'USNI News Fleet & Marine Tracker (13 Oct 2026)', u: 'https://news.usni.org/?p=125893' },
  usniNov2: { t: 'USNI News Fleet & Marine Tracker (2 Nov 2026)', u: 'https://news.usni.org/?p=126296' },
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
};

// Ribbon definitions (stylized renderings, not regulation-exact)
const AWARD_TYPES = {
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
      { kind: 'action', date: 'Jan–Feb 1991', title: 'Operation Desert Storm', why: 'Launched strikes against Iraqi forces during the Gulf War air campaign.', conf: 'documented' },
      { kind: 'action', date: 'Oct 2001 – Mar 2002', title: 'Operation Enduring Freedom', why: 'Among the first carriers to strike Afghanistan after 9/11; set a then-record 159 consecutive days at sea without a port call.', conf: 'documented' },
      { kind: 'action', date: 'Oct 2026', title: 'First visiting carrier at Yokosuka in 4 years', why: 'Port call ahead of exercise Keen Sword 27 — first by a carrier not based in Japan since 2022.', conf: 'documented', src: SRC.twzOct17 },
    ] },
  'CG-65': { name: 'USS Chosin', type: 'CG', cls: 'Ticonderoga class', comm: 1991, commDate: '12 Jan 1991', crew: 330, wiki: W('USS_Chosin'), honors: [] },
  'DDG-60': { name: 'USS Paul Hamilton', type: 'DDG', cls: 'Arleigh Burke class (Flight I)', comm: 1995, commDate: '27 May 1995', crew: 300, wiki: W('USS_Paul_Hamilton_(DDG-60)'), honors: [] },
  'DDG-73': { name: 'USS Decatur', type: 'DDG', cls: 'Arleigh Burke class (Flight II)', comm: 1998, commDate: '29 Aug 1998', crew: 300, wiki: W('USS_Decatur_(DDG-73)'),
    honors: [ { kind: 'action', date: '30 Sep 2018', title: 'Unsafe intercept by PLAN destroyer Lanzhou', why: 'During a freedom-of-navigation transit near Gaven Reef in the Spratlys, a Chinese destroyer closed to roughly 45 yards, forcing Decatur to maneuver.', conf: 'documented' } ] },
  'DDG-120': { name: 'USS Carl M. Levin', type: 'DDG', cls: 'Arleigh Burke class (Flight IIA)', comm: null, commDate: 'c. 2024 (unverified)', crew: 320, wiki: W('USS_Carl_M._Levin'), honors: [] },

  'CVN-73': { name: 'USS George Washington', type: 'CVN', cls: 'Nimitz class', comm: 1992, commDate: '4 Jul 1992', crew: 3000, embarkLbl: 'Air wing', embark: '~2,000 (CVW-5)', home: 'Yokosuka, Japan (forward-deployed)', wiki: W('USS_George_Washington_(CVN-73)'),
    honors: [
      { kind: 'award', code: 'MUC', date: 'Jan–Dec 2015 · awarded 3 Jan 2017', title: 'Meritorious Unit Commendation', why: 'Presented by CNO Adm. John Richardson. Recognized the GW crew’s mission versatility through the 2015 three-carrier hull swap with Theodore Roosevelt and Ronald Reagan.', conf: 'documented', src: SRC.dvidsMUC },
      { kind: 'action', date: 'Mar 2011', title: 'Operation Tomodachi', why: 'Supported relief operations after the Tōhoku earthquake and tsunami while forward-deployed in Japan.', conf: 'documented' },
      { kind: 'action', date: 'Nov 2013', title: 'Operation Damayan', why: 'Diverted from Hong Kong to the Philippines after Super Typhoon Haiyan; the strike group’s helicopters flew relief supplies and evacuated injured civilians around Leyte Gulf.', conf: 'documented', src: SRC.cpfDamayan },
      { kind: 'action', date: 'Aug 2026 – present', title: 'Middle East deployment', why: 'Left Yokosuka in May for a Western Pacific patrol; redirected to CENTCOM, arriving 19 Aug 2026 to relieve Abraham Lincoln.', conf: 'documented', src: SRC.usniGW },
    ] },
  'CG-62': { name: 'USS Robert Smalls', type: 'CG', cls: 'Ticonderoga class', comm: 1989, commDate: '4 Nov 1989 (as USS Chancellorsville)', crew: 330, home: 'Yokosuka, Japan', wiki: W('USS_Robert_Smalls'),
    honors: [ { kind: 'action', date: '2023', title: 'Renamed Robert Smalls', why: 'Renamed from Chancellorsville to honor Robert Smalls, who escaped slavery in 1862 by commandeering a Confederate ship and later served in Congress.', conf: 'documented' } ] },
  'DDG-86': { name: 'USS Shoup', type: 'DDG', cls: 'Arleigh Burke class (Flight IIA)', comm: 2002, commDate: '22 Jun 2002', crew: 320, home: 'Yokosuka, Japan', wiki: W('USS_Shoup'), honors: [] },
  'DDG-65': { name: 'USS Benfold', type: 'DDG', cls: 'Arleigh Burke class (Flight I)', comm: 1996, commDate: '30 Mar 1996', crew: 300, home: 'Yokosuka, Japan', wiki: W('USS_Benfold'), honors: [] },

  'CVN-77': { name: 'USS George H.W. Bush', type: 'CVN', cls: 'Nimitz class (10th & final)', comm: 2009, commDate: '10 Jan 2009', crew: 3000, embarkLbl: 'Air wing', embark: '~2,000 (CVW-7)', home: 'Norfolk, Va.', wiki: W('USS_George_H.W._Bush'),
    honors: [
      { kind: 'award', code: 'NUC', date: '18 Mar – 27 Oct 2014 · approved 30 Jun 2015', title: 'Navy Unit Commendation (strike group)', why: 'Approved by SECNAV Ray Mabus. The strike group flew 1,800+ sorties, expended 200+ bombs and launched 47 land-attack missiles in Operations Enduring Freedom and Inherent Resolve.', conf: 'documented', src: SRC.navyNUC },
      { kind: 'action', date: 'Aug 2014', title: 'First carrier in Operation Inherent Resolve', why: 'The strike group’s units were the first U.S. naval forces to strike ISIS in Iraq, launching from the Persian Gulf.', conf: 'documented', src: SRC.airlantGHWB },
      { kind: 'action', date: 'Mar 2026 – present', title: 'Operation Epic Fury deployment', why: 'Departed Norfolk 31 Mar 2026, sailed around Africa and entered CENTCOM in April; ~220 days deployed as of early Nov. Unit awards for this deployment not yet published.', conf: 'documented', src: SRC.stripesBush },
    ] },
  'DDG-71': { name: 'USS Ross', type: 'DDG', cls: 'Arleigh Burke class (Flight I)', comm: 1997, commDate: '28 Jun 1997', crew: 300, wiki: W('USS_Ross_(DDG-71)'),
    honors: [ { kind: 'action', date: '7 Apr 2017', title: 'Shayrat airbase strike', why: 'With USS Porter, fired 59 Tomahawks at Syria’s Shayrat airbase in response to the Khan Shaykhun chemical attack.', conf: 'documented' } ] },
  'DDG-75': { name: 'USS Donald Cook', type: 'DDG', cls: 'Arleigh Burke class (Flight II)', comm: 1998, commDate: '4 Dec 1998', crew: 300, wiki: W('USS_Donald_Cook'),
    honors: [ { kind: 'action', date: 'Apr 2016', title: 'Su-24 low passes in the Baltic', why: 'Russian Su-24 jets made repeated simulated-attack passes within tens of feet of the ship in international waters.', conf: 'documented' } ] },
  'DDG-87': { name: 'USS Mason', type: 'DDG', cls: 'Arleigh Burke class (Flight IIA)', comm: 2003, commDate: '12 Apr 2003', crew: 320, home: 'Norfolk, Va.', wiki: W('USS_Mason_(DDG-87)'),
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
      { kind: 'action', date: '2009', title: 'First hybrid-electric warship', why: 'First U.S. Navy ship with gas-turbine plus auxiliary electric propulsion for low-speed efficiency.', conf: 'documented' },
      { kind: 'action', date: 'Oct 2026', title: 'Transit past Iwo Jima', why: 'Marines of the 13th MEU observed Iwo Jima from the deck en route west, 24 Oct 2026.', conf: 'documented', src: SRC.usniNov2 },
    ] },
  'LPD-23': { name: 'USS Anchorage', type: 'LPD', cls: 'San Antonio class', comm: 2013, commDate: '4 May 2013', crew: 380, embarkLbl: 'Marines', embark: '~700', home: 'San Diego, Calif.', wiki: W('USS_Anchorage_(LPD-23)'),
    honors: [ { kind: 'action', date: 'Dec 2014', title: 'Orion EFT-1 capsule recovery', why: 'Recovered NASA’s Orion crew capsule from the Pacific after its first uncrewed test flight.', conf: 'documented' } ] },
  'LPD-26': { name: 'USS John P. Murtha', type: 'LPD', cls: 'San Antonio class', comm: 2016, commDate: '15 Oct 2016', crew: 380, embarkLbl: 'Marines', embark: '~700', home: 'San Diego, Calif.', wiki: W('USS_John_P._Murtha'), honors: [] },

  'LHD-4': { name: 'USS Boxer', type: 'LHD', cls: 'Wasp class', comm: 1995, commDate: '11 Feb 1995', crew: 1100, embarkLbl: 'Marines', embark: '~1,700 (11th MEU)', home: 'San Diego, Calif.', wiki: W('USS_Boxer_(LHD-4)'),
    honors: [ { kind: 'action', date: '18 Jul 2019', title: 'Iranian drone downed, Strait of Hormuz', why: 'An embarked Marine LMADIS counter-drone system jammed an Iranian UAV that closed on the ship.', conf: 'documented' } ] },
  'LSD-45': { name: 'USS Comstock', type: 'LSD', cls: 'Whidbey Island class', comm: 1990, commDate: '3 Feb 1990', crew: 330, embarkLbl: 'Marines', embark: '~400', wiki: W('USS_Comstock_(LSD-45)'), honors: [] },
  'LPD-27': { name: 'USS Portland', type: 'LPD', cls: 'San Antonio class', comm: 2017, commDate: '14 Dec 2017', crew: 380, embarkLbl: 'Marines', embark: '~700', wiki: W('USS_Portland_(LPD-27)'),
    honors: [ { kind: 'action', date: 'May 2020', title: 'Laser weapon disables drone', why: 'Its Laser Weapon System Demonstrator disabled an unmanned aerial vehicle in a Pacific test — a high-energy laser milestone.', conf: 'documented' } ] },

  'CVN-68': { name: 'USS Nimitz', type: 'CVN', cls: 'Nimitz class (lead ship)', comm: 1975, commDate: '3 May 1975', crew: 3000, embarkLbl: 'Air wing', embark: 'CVW-1 (training det.)', wiki: W('USS_Nimitz'),
    honors: [
      { kind: 'action', date: 'Apr 1980', title: 'Operation Eagle Claw', why: 'Launched the RH-53D helicopters for the failed attempt to rescue U.S. hostages in Tehran.', conf: 'documented' },
      { kind: 'action', date: '19 Aug 1981', title: 'Gulf of Sidra incident', why: 'Two F-14s from VF-41 shot down two Libyan Su-22s that fired on them.', conf: 'documented' },
      { kind: 'action', date: 'Spring 2027 (planned)', title: 'Deactivation', why: 'Oldest carrier in the fleet; expected to begin deactivation in spring 2027.', conf: 'documented', src: SRC.twzSG },
    ] },
  'CVN-72': { name: 'USS Abraham Lincoln', type: 'CVN', cls: 'Nimitz class', comm: 1989, commDate: '11 Nov 1989', crew: 3000, home: 'San Diego → Bremerton (by end 2026)', wiki: W('USS_Abraham_Lincoln_(CVN-72)'),
    honors: [ { kind: 'action', date: 'Nov 2025 – 10 Oct 2026', title: '10-month Epic Fury deployment', why: 'Extended Middle East deployment of 300+ days supporting operations against Iran, relieved by George Washington.', conf: 'documented', src: SRC.twzOct17L } ] },
  'CVN-70': { name: 'USS Carl Vinson', type: 'CVN', cls: 'Nimitz class', comm: 1982, commDate: '13 Mar 1982', crew: 3000, home: 'San Diego, Calif.', wiki: W('USS_Carl_Vinson'), honors: [] },
  'CVN-76': { name: 'USS Ronald Reagan', type: 'CVN', cls: 'Nimitz class', comm: 2003, commDate: '12 Jul 2003', crew: 3000, home: 'Bremerton, Wash.', wiki: W('USS_Ronald_Reagan'), honors: [] },
  'CVN-69': { name: 'USS Dwight D. Eisenhower', type: 'CVN', cls: 'Nimitz class', comm: 1977, commDate: '18 Oct 1977', crew: 3000, home: 'Norfolk, Va.', wiki: W('USS_Dwight_D._Eisenhower'), honors: [] },
  'CVN-78': { name: 'USS Gerald R. Ford', type: 'CVN', cls: 'Ford class (lead ship)', comm: 2017, commDate: '22 Jul 2017', crew: 2600, home: 'Norfolk, Va.', wiki: W('USS_Gerald_R._Ford'),
    honors: [ { kind: 'action', date: 'Jun 2025 – May 2026', title: 'Record-long deployment', why: 'Redirected to the Caribbean in Nov 2025 ahead of Operation Absolute Resolve, then to the Middle East; logged a modern-era record deployment before returning home in May 2026.', conf: 'documented', src: SRC.twzMay17 } ] },
  'CVN-75': { name: 'USS Harry S. Truman', type: 'CVN', cls: 'Nimitz class', comm: 1998, commDate: '25 Jul 1998', crew: 3000, wiki: W('USS_Harry_S._Truman'), honors: [] },
  'CVN-74': { name: 'USS John C. Stennis', type: 'CVN', cls: 'Nimitz class', comm: 1995, commDate: '9 Dec 1995', crew: 3000, wiki: W('USS_John_C._Stennis'), honors: [] },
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
    note: 'Port visit after Keen Sword 27; next transits the Strait of Malacca toward CENTCOM, arrival expected mid-to-late November. Deployed with Leidos’ Seahawk medium USV — the first large unmanned vessel to deploy with a carrier strike group.',
    embarked: 'Carrier Air Wing 11 · Destroyer Squadron 23', personnel: '~5,000',
    ships: [ ['CVN-71','confirmed'], ['CG-65','confirmed'], ['DDG-60','confirmed'], ['DDG-73','confirmed'], ['DDG-120','reported'] ],
    track: [ [-117.2, 32.7, 'San Diego', '27 Sep'], [-150, 28, 'Pacific transit', ''], [139.67, 35.29, 'Yokosuka', '16–19 Oct'], [134, 30, 'Keen Sword 27', '19–29 Oct'], [113, 12, 'South China Sea', 'early Nov'], [104.0, 1.33, 'Singapore', '5 Nov'] ],
    sources: [SRC.usniTRsg, SRC.twzSG, SRC.twzOct17, SRC.arTR] },

  { id: 'gw', name: 'George Washington CSG', short: 'GW CSG', kind: 'CSG', desig: 'Carrier Strike Group 5', status: 'deployed', fleet: '5th Fleet', flag: 'CVN-73',
    pos: [62.0, 22.0], asOf: '2026-11-06', place: 'Arabian Sea (approx.)',
    note: 'Japan’s forward-deployed carrier, 167 days out of Yokosuka. Enforcing the blockade of Iranian ports; due to be relieved by Theodore Roosevelt.',
    embarked: 'Carrier Air Wing 5 · Destroyer Squadron 15', personnel: '—',
    ships: [ ['CVN-73','confirmed'], ['CG-62','confirmed'], ['DDG-86','confirmed'], ['DDG-65','unconfirmed'] ],
    track: [ [139.67, 35.29, 'Yokosuka', '23 May'], [144.65, 13.44, 'Guam', '16 Jun'], [108.22, 16.07, 'Da Nang', '30 Jul–5 Aug'], [101.0, 2.8, 'Strait of Malacca', '13 Aug'], [62.0, 22.0, 'Arabian Sea', '19 Aug →'] ],
    sources: [SRC.usniGW, SRC.cpfGuam, SRC.twzSG] },

  { id: 'ghwb', name: 'George H.W. Bush CSG', short: 'GHWB CSG', kind: 'CSG', desig: 'Carrier Strike Group 10', status: 'deployed', fleet: '5th Fleet', flag: 'CVN-77',
    pos: [66.0, 16.5], asOf: '2026-11-06', place: 'Arabian Sea (approx.)',
    note: '~220 days deployed. Left the Middle East for a Phuket port call in early October, then returned to the Arabian Sea.',
    embarked: 'Carrier Air Wing 7 · Destroyer Squadron 22', personnel: '—',
    ships: [ ['CVN-77','confirmed'], ['DDG-71','confirmed'], ['DDG-75','confirmed'], ['DDG-87','reported'] ],
    track: [ [-76.33, 36.95, 'Norfolk', '31 Mar'], [-20, 0, 'South Atlantic', ''], [18, -37, 'Off southern Africa', '13 Apr'], [65, -5, 'Indian Ocean', '23 Apr'], [61, 20, 'Arabian Sea', 'Apr–Sep'], [98.3, 7.88, 'Phuket', '4 Oct'], [66.0, 16.5, 'Arabian Sea', 'mid-Oct →'] ],
    sources: [SRC.stripesBush, SRC.arBush, SRC.usniOct5, SRC.twzSG] },

  { id: 'boxer', name: 'Boxer ARG', short: 'Boxer ARG', kind: 'ARG', desig: 'w/ 11th Marine Expeditionary Unit', status: 'deployed', fleet: '5th Fleet', flag: 'LHD-4',
    pos: [57.5, 13.0], asOf: '2026-10-13', place: 'Arabian Sea (last reported)',
    note: 'Approaching eight months deployed and due for relief — Makin Island ARG is reportedly inbound to take over.',
    embarked: '11th MEU · VMM-163 (Rein)', personnel: '—',
    ships: [ ['LHD-4','confirmed'], ['LSD-45','confirmed'], ['LPD-27','confirmed'] ],
    track: [],
    sources: [SRC.usniOct13, SRC.stripesMI, SRC.twzSG] },

  { id: 'makin', name: 'Makin Island ARG', short: 'Makin Island ARG', kind: 'ARG', desig: 'w/ 13th Marine Expeditionary Unit', status: 'deployed', fleet: '7th Fleet', flag: 'LHD-8',
    pos: [139.67, 35.29], asOf: '2026-11-06', place: 'Yokosuka, Japan (elements)',
    note: 'Deployed from San Diego 28 Sep with 2,200+ Marines. Reportedly bound for the Middle East to relieve the Boxer ARG.',
    embarked: '13th MEU · VMFA-122 F-35B det.', personnel: '2,200+ Marines',
    ships: [ ['LHD-8','confirmed'], ['LPD-23','confirmed'], ['LPD-26','confirmed'] ],
    track: [ [-117.2, 32.7, 'San Diego', '28 Sep'], [-157.95, 21.35, 'Pearl Harbor', '~8–12 Oct'], [141.32, 24.78, 'Iwo Jima', '24 Oct'], [139.67, 35.29, 'Yokosuka', 'early Nov'] ],
    sources: [SRC.stripesMI, SRC.usniOct13, SRC.usniNov2, SRC.twzSG] },

  { id: 'nimitz', name: 'Nimitz', short: 'Nimitz', kind: 'CVN', desig: 'Carrier qualifications', status: 'underway', fleet: '2nd Fleet', flag: 'CVN-68',
    pos: [-72.5, 35.2], asOf: '2026-11-06', place: 'Western Atlantic (undisclosed)',
    note: 'Underway since 27 Oct conducting training and carrier qualifications with CVW-1. Not deployed as a strike group; escorts not reported.',
    embarked: 'Carrier Air Wing 1 (CQ)', personnel: '—', ships: [ ['CVN-68','confirmed'] ], track: [], sources: [SRC.twzSG] },

  { id: 'lincoln', name: 'Abraham Lincoln', short: 'Lincoln', kind: 'CVN', status: 'inport', fleet: '3rd Fleet', flag: 'CVN-72', pos: [-117.2, 32.7], asOf: '2026-11-06', place: 'NAS North Island, San Diego', note: 'Home since 10 Oct after a 300+ day deployment. Shifting homeport to Bremerton by year’s end ahead of drydocking.', ships: [['CVN-72','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'vinson', name: 'Carl Vinson', short: 'Vinson', kind: 'CVN', status: 'inport', fleet: '3rd Fleet', flag: 'CVN-70', pos: [-117.2, 32.7], asOf: '2026-11-06', place: 'San Diego', note: 'Pierside; has not been to sea since September.', ships: [['CVN-70','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'reagan', name: 'Ronald Reagan', short: 'Reagan', kind: 'CVN', status: 'inport', fleet: '3rd Fleet', flag: 'CVN-76', pos: [-122.63, 47.56], asOf: '2026-11-03', place: 'Bremerton, Wash.', note: 'Returned 3 Nov; completing certifications after maintenance.', ships: [['CVN-76','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'ike', name: 'Dwight D. Eisenhower', short: 'Ike', kind: 'CVN', status: 'inport', fleet: '2nd Fleet', flag: 'CVN-69', pos: [-76.33, 36.95], asOf: '2026-11-05', place: 'Naval Station Norfolk', note: 'Returned 5 Nov after a one-day underway.', ships: [['CVN-69','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'ford', name: 'Gerald R. Ford', short: 'Ford', kind: 'CVN', status: 'maint', fleet: '2nd Fleet', flag: 'CVN-78', pos: [-76.33, 36.95], asOf: '2026-11-06', place: 'Norfolk', note: 'Post-deployment maintenance since July; expected to finish by March 2027.', ships: [['CVN-78','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'truman', name: 'Harry S. Truman', short: 'Truman', kind: 'CVN', status: 'maint', fleet: '2nd Fleet', flag: 'CVN-75', pos: [-76.43, 36.98], asOf: '2026-11-06', place: 'Newport News, Va.', note: 'Just began Refueling and Complex Overhaul (RCOH).', ships: [['CVN-75','confirmed']], track: [], sources: [SRC.twzSG] },
  { id: 'stennis', name: 'John C. Stennis', short: 'Stennis', kind: 'CVN', status: 'maint', fleet: '2nd Fleet', flag: 'CVN-74', pos: [-76.43, 36.98], asOf: '2026-11-06', place: 'Newport News, Va.', note: 'Tail end of its Refueling and Complex Overhaul (RCOH).', ships: [['CVN-74','confirmed']], track: [], sources: [SRC.twzSG] },
];
