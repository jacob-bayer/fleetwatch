// Air wings and aviation combat elements — as of 6 Nov 2026 snapshot
// kind: 'CVW' carrier air wing | 'ACE' Marine aviation combat element
// status: 'embarked' (deployed/at sea with ship) | 'ashore' (ship in port/maint, wing at home field)
// Skipped: Ronald Reagan (no current wing assignment found), Harry S. Truman and John C. Stennis (RCOH).

const AIR_WINGS = (() => {
const SRC_USNI_NOV2 = { t: 'USNI News — Fleet and Marine Tracker: Nov. 2, 2026 (2 Nov 2026; read via Wayback Machine capture)', u: 'https://news.usni.org/2026/11/02/usni-news-fleet-and-marine-tracker-nov-2-2026' };
const SRC_USNI_SEP21 = { t: 'USNI News — Fleet and Marine Tracker: Sept. 21, 2026 (21 Sep 2026; read via Wayback Machine capture)', u: 'https://news.usni.org/2026/09/21/usni-news-fleet-and-marine-tracker-sept-21-2026' };
const SRC_USNI_SEP28 = { t: 'USNI News — Fleet and Marine Tracker: Sept. 28, 2026 (28 Sep 2026; read via Wayback Machine capture)', u: 'https://news.usni.org/2026/09/28/usni-news-fleet-and-marine-tracker-sept-28-2026' };
const SRC_TWZ_SEP30 = { t: 'The War Zone — Where Are The Aircraft Carriers?: September 30, 2026 (30 Sep 2026)', u: 'https://www.twz.com/sea/where-are-the-aircraft-carriers-september-30-2026' };
const SRC_TWZ_OCT27 = { t: 'The War Zone — Where Are The Aircraft Carriers?: October 27, 2026 (27 Oct 2026)', u: 'https://www.twz.com/sea/where-are-the-aircraft-carriers-october-27-2026' };

return {
  'CVW-11': {
    name: 'Carrier Air Wing 11', kind: 'CVW',
    tail: 'NH', home: 'NAS Lemoore, Calif.',
    group: 'tr', hull: 'CVN-71',
    status: 'embarked',
    note: 'Deployed with Theodore Roosevelt from San Diego on 27 Sep 2026; after Keen Sword 27 and a Singapore port call (from 5–6 Nov) the group is expected to head to CENTCOM to relieve George Washington. Mixes one F-35C squadron (VFA-86) with three Super Hornet squadrons.',
    squadrons: [
      { id: 'VFA-154', nick: 'Black Knights', aircraft: 'F/A-18F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-211', nick: 'Checkmates', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-25', nick: 'Fist of the Fleet', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-86', nick: 'Sidewinders', aircraft: 'F-35C Lightning II', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VAQ-137', nick: 'Rooks', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-115', nick: 'Liberty Bells', aircraft: 'E-2D Advanced Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-8', nick: 'Eightballers', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-75', nick: 'Wolf Pack', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'confirmed' },
      { id: 'VRM-30 det.', nick: 'Titans', aircraft: 'CMV-22B Osprey', role: 'Carrier onboard delivery', conf: 'confirmed' },
    ],
    conf: 'confirmed',
    src: [
      SRC_USNI_NOV2,
      SRC_USNI_SEP28,
      { t: 'Army Recognition — U.S. Aircraft Carrier USS Theodore Roosevelt Heads to Middle East as Navy Sustains Iran Operations (30 Sep 2026)', u: 'https://www.armyrecognition.com/news/navy-news/2026/u-s-aircraft-carrier-uss-theodore-roosevelt-heads-to-middle-east-as-navy-sustains-iran-operations' },
      SRC_TWZ_SEP30,
    ],
  },

  'CVW-5': {
    name: 'Carrier Air Wing 5', kind: 'CVW',
    tail: 'NF', home: 'MCAS Iwakuni, Japan (helicopters at NAF Atsugi)',
    group: 'gw', hull: 'CVN-73',
    status: 'embarked',
    note: 'The Navy\'s only forward-deployed air wing. Left Yokosuka with George Washington on 23 May 2026 for what was expected to be a routine Western Pacific patrol; it has since been sent to the Arabian Sea for operations against Iran, and TR is expected to relieve it. VFA-147 flies the F-35C.',
    squadrons: [
      { id: 'VFA-27', nick: 'Royal Maces', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-102', nick: 'Diamondbacks', aircraft: 'F/A-18F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-147', nick: 'Argonauts', aircraft: 'F-35C Lightning II', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-195', nick: 'Dambusters', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VAQ-141', nick: 'Shadowhawks', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-125', nick: 'Tigertails', aircraft: 'E-2D Advanced Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-12', nick: 'Golden Falcons', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-77', nick: 'Saberhawks', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'confirmed' },
      { id: 'VRM-30 Det. 5', nick: 'Titans', aircraft: 'CMV-22B Osprey', role: 'Carrier onboard delivery', conf: 'confirmed' },
    ],
    conf: 'confirmed',
    src: [
      SRC_USNI_NOV2,
      SRC_USNI_SEP21,
      { t: 'Stars and Stripes — USS George Washington leaves Yokosuka for Indo-Pacific patrol (23 May 2026)', u: 'https://www.stripes.com/branches/navy/2026-05-23/uss-george-washington-indo-pacific-patrol-21756101.html' },
    ],
  },

  'CVW-7': {
    name: 'Carrier Air Wing 7', kind: 'CVW',
    tail: 'AG', home: 'NAS Oceana, Va.',
    group: 'ghwb', hull: 'CVN-77',
    status: 'embarked',
    note: 'Deployed with George H.W. Bush from Norfolk on 31 Mar 2026; in the Arabian Sea supporting operations against Iran, over 200 days into the deployment. An all-Super Hornet strike group, with no F-35C squadron. USNI lists VAW-116 with the E-2C.',
    squadrons: [
      { id: 'VFA-103', nick: 'Jolly Rogers', aircraft: 'F/A-18E/F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-83', nick: 'Rampagers', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-105', nick: 'Gunslingers', aircraft: 'F/A-18E/F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-131', nick: 'Wildcats', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VAQ-140', nick: 'Patriots', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-116', nick: 'Sun Kings', aircraft: 'E-2C Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-5', nick: 'Nightdippers', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-46', nick: 'Grandmasters', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'confirmed' },
      { id: 'VRM-40', nick: 'Mighty Bison', aircraft: 'CMV-22B Osprey', role: 'Carrier onboard delivery', conf: 'confirmed' },
    ],
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — George H. W. Bush Carrier Strike Group Departs for Deployment (31 Mar 2026)', u: 'https://www.dvidshub.net/news/printable/561634' },
      SRC_USNI_NOV2,
      SRC_TWZ_OCT27,
    ],
  },

  'CVW-1': {
    name: 'Carrier Air Wing 1', kind: 'CVW',
    tail: 'AB', home: 'NAS Oceana, Va.',
    group: 'nimitz', hull: 'CVN-68',
    status: 'ashore',
    note: 'The wing is not embarked as a unit. Nimitz left Norfolk on 27 Oct 2026 and returned 9 Nov, flying carrier qualifications for CVW-1 pilots, the VFA-106 "Gladiators" fleet replacement squadron and Training Air Wings 1 and 2 (T-45C). A VFA-37 (CVW-8) Super Hornet also flew aboard for the carrier\'s air traffic control certification. CVW-1\'s normal ship, Truman, has entered RCOH; no 2026 source lists its squadrons.',
    squadrons: [],
    conf: 'reported',
    src: [
      { t: 'Defence Industry EU — USS Nimitz completes first East Coast training period with 442 arrested landings (9 Nov 2026)', u: 'https://defence-industry.eu/u-s-navy-aircraft-carrier-uss-nimitz-completes-first-east-coast-training-period-with-442-arrested-landings/' },
      SRC_USNI_NOV2,
      SRC_TWZ_OCT27,
    ],
  },

  'CVW-9': {
    name: 'Carrier Air Wing 9', kind: 'CVW',
    tail: 'NG', home: 'NAS Lemoore, Calif.',
    group: 'lincoln', hull: 'CVN-72',
    status: 'ashore',
    note: 'Returned with Abraham Lincoln on 8 Oct 2026 after a deployment of about 321 days that began in Nov 2025. Lincoln will shift homeport to Bremerton for an overhaul. Includes the Marine Corps F-35C squadron VMFA-314.',
    squadrons: [
      { id: 'VFA-14', nick: 'Tophatters', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-41', nick: 'Black Aces', aircraft: 'F/A-18F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-151', nick: 'Vigilantes', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VMFA-314', nick: 'Black Knights', aircraft: 'F-35C Lightning II', role: 'Strike fighter (USMC)', conf: 'confirmed' },
      { id: 'VAQ-133', nick: 'Wizards', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-117', nick: 'Wallbangers', aircraft: 'E-2D Advanced Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-14', nick: 'Chargers', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-71', nick: 'Raptors', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'confirmed' },
      { id: 'VRM-30 det.', nick: 'Titans', aircraft: 'CMV-22B Osprey', role: 'Carrier onboard delivery', conf: 'confirmed' },
    ],
    conf: 'confirmed',
    src: [SRC_USNI_SEP28, SRC_USNI_SEP21, SRC_TWZ_OCT27],
  },

  'CVW-8': {
    name: 'Carrier Air Wing 8', kind: 'CVW',
    tail: 'AJ', home: 'NAS Oceana, Va.',
    group: 'ford', hull: 'CVN-78',
    status: 'ashore',
    note: 'Returned with Gerald R. Ford in May 2026 from a record 11-month (326-day) deployment that began 24 Jun 2025. Squadrons are those of that deployment. A VFA-37 jet flew aboard Nimitz in late Oct 2026 for Nimitz\'s air traffic control certification.',
    squadrons: [
      { id: 'VFA-37', nick: 'Ragin\' Bulls', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-213', nick: 'Blacklions', aircraft: 'F/A-18F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-31', nick: 'Tomcatters', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-87', nick: 'Golden Warriors', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VAQ-142', nick: 'Gray Wolves', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-124', nick: 'Bear Aces', aircraft: 'E-2D Advanced Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-9', nick: 'Tridents', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-70', nick: 'Spartans', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'confirmed' },
      { id: 'VRC-40 det.', nick: 'Rawhides', aircraft: 'C-2A Greyhound', role: 'Carrier onboard delivery', conf: 'confirmed' },
    ],
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — The World\'s Largest Aircraft Carrier and Strike Group Return from Historic 11-Month Deployment (16 May 2026)', u: 'https://www.dvidshub.net/news/printable/565462' },
      SRC_USNI_NOV2,
    ],
  },

  // CVW-3: was VAQ-130 only. Adds VFA-32, VFA-143, VAW-123 (E-2D), HSC-7 and HSM-74.
  // VFA-83, VFA-105 and VFA-131 were 2024 CVW-3 squadrons, but they moved to CVW-7 in late 2024 and are already
  // listed under CVW-7 (Bush). Nothing found places VFA-34 or VFA-136 in CVW-3, and nothing found names a
  // logistics det., so the record lists 6 of the 9 squadrons.
  'CVW-3': {
    name: 'Carrier Air Wing 3', kind: 'CVW',
    tail: 'AC', home: 'NAS Oceana, Va.',
    group: 'ike', hull: 'CVN-69',
    status: 'ashore',
    note: 'Assigned to Eisenhower and CSG-2 (nine squadrons, per CSG-2 in Jun 2026). Ike finished a 15-month maintenance period in Apr 2026 and is working up for a 2027 deployment. On 28 Sep 2026, during TSTA/FEP, a VAQ-130 EA-18G crew ejected in a landing mishap and HSC-7 rescued them. Ike sailed again on 24 Oct and was back in Norfolk by 30 Oct. Six of the nine squadrons are identified. VFA-32 and VFA-143 come from their own AIRLANT pages (Jun 2026), which say they report to CVW-3. A Sep 2025 DVIDS caption puts VFA-143 in CVW-7 even though the CVW-3 commander presided at its change of command, and CVW-7\'s 2026 deployment did not include it. VAW-123 brought E-2Ds to Ike\'s May 2026 flight deck certification. The only evidence for HSM-74 is its 2024 CVW-3 deployment, plus Sep 2026 photos at Norfolk. VFA-83, VFA-105 and VFA-131 moved to CVW-7 in 2024. Wikipedia lists VFA-34 and VFA-136, but VFA-34\'s own AIRLANT page names CVW-11 and VFA-136 does not appear in AIRLANT\'s 2026 strike fighter list, so neither is included.',
    squadrons: [
      { id: 'VFA-32', nick: 'Fighting Swordsmen', aircraft: 'F/A-18F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-143', nick: 'Pukin\' Dogs', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VAQ-130', nick: 'Zappers', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-123', nick: 'Screwtops', aircraft: 'E-2D Advanced Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-7', nick: 'Dusty Dogs', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-74', nick: 'Swamp Foxes', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'reported' },
    ],
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — CSG-2 Hosts Change of Command (15 Jun 2026)', u: 'https://www.dvidshub.net/news/printable/567821' },
      { t: 'AIRLANT — Strike Fighter Squadron (VFA) 32 homepage ("report operationally to Commander, Carrier Air Wing THREE"; Wayback capture 17 Jun 2026)', u: 'https://web.archive.org/web/20260617135031/https://www.airlant.usff.navy.mil/vfa32/' },
      { t: 'AIRLANT — Strike Fighter Squadron (VFA) 143 homepage ("report operationally to Carrier Air Wing (CVW) 3 … CSG 2"; Wayback capture 17 Jun 2026)', u: 'https://web.archive.org/web/20260617131052/https://www.airlant.usff.navy.mil/vfa143/' },
      { t: 'AIRLANT — Helicopter Sea Combat Squadron (HSC) 7 homepage ("part of Carrier Air Wing (CVW) 3"; Wayback capture 16 Jun 2026)', u: 'https://web.archive.org/web/20260616033814/https://www.airlant.usff.navy.mil/hsc7/' },
      { t: 'DVIDS — Ike conducts flight deck certification in the Atlantic Ocean (VFA-32 F/A-18F photo, 6 May 2026)', u: 'https://www.dvidshub.net/image/9667254/ike-conducts-flight-deck-certification-atlantic-ocean' },
      { t: 'DVIDS — Ike conducts flight deck certification in Atlantic Ocean (VAW-123 E-2D photo, 10 May 2026)', u: 'https://www.dvidshub.net/image/9702641/ike-conducts-flight-deck-certification-atlantic-ocean' },
      { t: 'DVIDS — VFA-143 Change of Command (photo, 10 Sep 2025)', u: 'https://www.dvidshub.net/image/9304396/vfa-143-change-command' },
      { t: 'The War Zone — Navy Identifies EA-18G Growler As Type Involved In Mishap Aboard USS Dwight D. Eisenhower Last Night (29 Sep 2026)', u: 'https://www.twz.com/sea/navy-identifies-ea-18g-growler-as-type-involved-in-mishap-aboard-uss-dwight-d-eisenhower-last-night' },
      { t: 'Stars and Stripes — 2 naval aviators eject, 4 sailors injured in USS Dwight D. Eisenhower mishap (29 Sep 2026)', u: 'https://www.stripes.com/theaters/us/2026-09-29/eisenhower-aircraft-carrier-mishap-eject-22999117.html' },
      { t: 'Seaforces Online — CVW-3 Carrier Air Wing 3 (2023–24 deployment roster, page updated 07/24)', u: 'https://www.seaforces.org/usnair/CVW/Carrier-Air-Wing-3.htm' },
      { t: 'Wikipedia — VFA-105 (moved with VFA-83 from CVW-3 to CVW-7, Oct 2024)', u: 'https://en.wikipedia.org/wiki/VFA-105' },
      SRC_TWZ_OCT27,
      SRC_USNI_NOV2,
    ],
  },

  // CVW-2: everything was 'reported' (from Wikipedia). Now 'confirmed', with no squadron added or dropped.
  // The official AIRPAC CVW-2 page (Apr 2026) lists all nine squadrons, and 2026 DVIDS photos show VFA-2,
  // VFA-113, VAQ-136, HSC-4 and HSM-78 aboard Vinson in Jul–Aug 2026. VRM-30 det. stays 'reported' (see the note).
  // Status and the Wikipedia source are updated. Nicknames are unchanged (DVIDS confirms Bounty Hunters,
  // Stingers, Gauntlets, Black Knights and Blue Hawks).
  'CVW-2': {
    name: 'Carrier Air Wing 2', kind: 'CVW',
    tail: 'NE', home: 'NAS Lemoore, Calif.',
    group: 'vinson', hull: 'CVN-70',
    status: 'ashore',
    note: 'Assigned to Vinson and CSG-1, according to the official AIRPAC CVW-2 page (nine squadrons). After Vinson\'s nine-month maintenance period, the wing flew flight deck certification and carrier qualifications with it from 25 Jun to 1 Jul 2026. 2026 Navy photos show the wing aboard in 3rd Fleet in Jul–Aug, and Vinson returned to San Diego on 4 Sep after a 25-day TSTA/FEP. Vinson was in port in San Diego on 27 Oct. The FRS squadrons VFA-122 and VAQ-129 also flew aboard in Jul 2026 but are not part of CVW-2. AIRPAC\'s squadron menu labels the logistics unit "VRC-30", but the page describes the wing as flying CMV-22s, so VRM-30 det. stays "reported".',
    squadrons: [
      { id: 'VFA-2', nick: 'Bounty Hunters', aircraft: 'F/A-18F Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-97', nick: 'Warhawks', aircraft: 'F-35C Lightning II', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-113', nick: 'Stingers', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VFA-192', nick: 'Golden Dragons', aircraft: 'F/A-18E Super Hornet', role: 'Strike fighter', conf: 'confirmed' },
      { id: 'VAQ-136', nick: 'Gauntlets', aircraft: 'EA-18G Growler', role: 'Electronic attack', conf: 'confirmed' },
      { id: 'VAW-113', nick: 'Black Eagles', aircraft: 'E-2D Advanced Hawkeye', role: 'Airborne early warning / command and control', conf: 'confirmed' },
      { id: 'HSC-4', nick: 'Black Knights', aircraft: 'MH-60S Knighthawk', role: 'Helicopter sea combat', conf: 'confirmed' },
      { id: 'HSM-78', nick: 'Blue Hawks', aircraft: 'MH-60R Seahawk', role: 'Helicopter maritime strike', conf: 'confirmed' },
      { id: 'VRM-30 det.', nick: 'Titans', aircraft: 'CMV-22B Osprey', role: 'Carrier onboard delivery', conf: 'reported' },
    ],
    conf: 'confirmed',
    src: [
      { t: 'AIRPAC — Carrier Air Wing (CVW) 2: About Us (squadron list and CSG-1/Carl Vinson assignment; Wayback capture 30 Apr 2026)', u: 'https://web.archive.org/web/20260430014313/https://www.airpac.navy.mil/Organization/Carrier-Air-Wing-CVW-2/About-Us/' },
      { t: 'DVIDS — USS Carl Vinson (CVN 70) conducts flight operations (VFA-2 photo, 16 Jul 2026)', u: 'https://www.dvidshub.net/image/9880550/uss-carl-vinson-cvn-70-conducts-flight-operations' },
      { t: 'DVIDS — USS Carl Vinson (CVN 70) conducts flight operations (HSC-4 photo, 13 Jul 2026)', u: 'https://www.dvidshub.net/image/9880495/x' },
      { t: 'DVIDS — USS Carl Vinson (CVN 70) conducts flight operations (VFA-113 photo, 14 Aug 2026)', u: 'https://www.dvidshub.net/image/9883846/uss-carl-vinson-cvn-70-conducts-flight-operations' },
      { t: 'DVIDS — USS Carl Vinson (CVN 70) conducts flight operations (VAQ-136 photo, 14 Aug 2026)', u: 'https://www.dvidshub.net/image/9883845/x' },
      { t: 'DVIDS — USS Carl Vinson (CVN 70) conducts flight operations (HSM-78 photo, 15 Aug 2026)', u: 'https://www.dvidshub.net/image/9883860/x' },
      { t: 'The War Zone — Where Are The Aircraft Carriers: July 7, 2026 (7 Jul 2026)', u: 'https://www.twz.com/sea/where-are-the-aircraft-carriers-july-7-2026' },
      { t: 'DVIDS — Carl Vinson Carrier Strike Group returns from 9-month deployment (13 Aug 2025)', u: 'https://www.dvidshub.net/news/printable/545615' },
      SRC_TWZ_OCT27,
    ],
  },

  '11th MEU ACE': {
    name: 'VMM-163 (Reinforced), 11th MEU', kind: 'ACE',
    tail: '', home: 'Camp Pendleton, Calif. (MEU)',
    group: 'boxer', hull: 'LHD-4',
    status: 'embarked',
    note: 'Aboard Boxer since the ARG left San Diego in Mar 2026; it moved through the South China Sea and Indian Ocean to the Middle East and was in the Indian Ocean on 2 Nov. The F-35B squadron is VMFA-122, not a Makin Island unit. 2026 Navy photos show CH-53Es with VMM-163 (Rein) aboard Boxer, but that page could not be opened.',
    squadrons: [
      { id: 'VMM-163 (Rein)', nick: '', aircraft: 'MV-22B Osprey', role: 'Medium tiltrotor (ACE core)', conf: 'confirmed' },
      { id: 'VMFA-122', nick: '', aircraft: 'F-35B Lightning II', role: 'Strike fighter (det.)', conf: 'confirmed' },
      { id: 'VMM-163 (Rein) — attack det.', nick: '', aircraft: 'AH-1Z Viper', role: 'Attack helicopter (attached det.)', conf: 'confirmed' },
      { id: 'VMM-163 (Rein) — utility det.', nick: '', aircraft: 'UH-1Y Venom', role: 'Utility helicopter (attached det.)', conf: 'confirmed' },
      { id: 'VMM-163 (Rein) — heavy-lift det.', nick: '', aircraft: 'CH-53E Super Stallion', role: 'Heavy-lift helicopter (attached det.)', conf: 'reported' },
    ],
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — 11th MEU Marines, Sailors conduct F-35B flight operations aboard USS Boxer (photo, 18 Apr 2026)', u: 'https://www.dvidshub.net/image/9623970/11th-meu-marines-sailors-conduct-f-35b-flight-operations-aboard-uss-boxer' },
      { t: 'DVIDS — 11th MEU Marines, Sailors conduct flight operations aboard USS Boxer (AH-1Z photo, 8 Jun 2026)', u: 'https://www.dvidshub.net/image/9736059/11th-meu-marines-sailors-conduct-flight-operations-aboard-uss-boxer' },
      { t: 'DVIDS — 11th MEU Marines, Sailors conduct flight operations aboard USS Boxer (UH-1Y photo, 23 Jun 2026)', u: 'https://www.dvidshub.net/image/9769529/11th-meu-marines-sailors-conduct-flight-operations-aboard-uss-boxer' },
      SRC_USNI_NOV2,
    ],
  },

  '13th MEU ACE': {
    name: 'VMM-364 (Reinforced), 13th MEU', kind: 'ACE',
    tail: '', home: 'Camp Pendleton, Calif. (MEU)',
    group: 'makin', hull: 'LHD-8',
    status: 'embarked',
    note: 'Deployed with the Makin Island ARG from San Diego on 28 Sep 2026 and was in Yokosuka on 2 Nov, reportedly bound for the Middle East. VMFA-211 brings a full F-35B squadron rather than the usual six-jet detachment. Light-attack and heavy-lift detachments are not named in 2026 releases; the types listed come from Jan 2026 deck qualifications aboard Makin Island.',
    squadrons: [
      { id: 'VMM-364 (Rein)', nick: '', aircraft: 'MV-22B Osprey', role: 'Medium tiltrotor (ACE core)', conf: 'confirmed' },
      { id: 'VMFA-211', nick: 'Wake Island Avengers', aircraft: 'F-35B Lightning II', role: 'Strike fighter (full squadron)', conf: 'confirmed' },
      { id: 'VMM-364 (Rein) — light attack det.', nick: '', aircraft: 'AH-1Z Viper / UH-1Y Venom', role: 'Attack / utility helicopters (attached det.)', conf: 'reported' },
      { id: 'VMM-364 (Rein) — heavy-lift det.', nick: '', aircraft: 'CH-53E Super Stallion', role: 'Heavy-lift helicopter (attached det.)', conf: 'reported' },
    ],
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — 13th MEU Forms Complete Marine Air-Ground Task Force (16 Mar 2026)', u: 'https://www.dvidshub.net/news/printable/560648' },
      SRC_TWZ_SEP30,
      { t: 'DVIDS — Onboard USS Makin Island, 13th MEU and PHIBRON 7 Strengthen Navy-Marine Corps Integration During Amphibious Training (2 Feb 2026)', u: 'https://www.dvidshub.net/news/printable/557325' },
      { t: 'Stars and Stripes — Navy ships deploy as Trump weighs renewed strikes on Iran (2 Oct 2026)', u: 'https://stripes.com/branches/navy/2026-10-02/makin-island-middle-east-iran-strikes-november-23032862.html' },
      SRC_USNI_NOV2,
    ],
  },
};
})();
