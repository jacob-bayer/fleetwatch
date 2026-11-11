// Flag staff and unit commanders — as of 6 Nov 2026 snapshot
// Ship commanding officers live elsewhere; this file covers strike group, squadron, air wing and MEU commanders.
const LEADERS_FLAG = {
  // ── Theodore Roosevelt CSG ──────────────────────────────────────────────
  'csg9': {
    name: 'Marcos Jasso', rank: 'Rear Adm.',
    billet: 'Commander, Carrier Strike Group 9',
    role: 'csg', group: 'tr', wing: null,
    since: 'Jun 2026',
    bio: 'A naval aviator who began as an enlisted submarine sonar technician, reaching first class petty officer before being commissioned through Officer Candidate School in 1997 under the Seaman-to-Admiral program. He flew the F-14A with VF-41 and later the Super Hornet, and is a TOPGUN graduate. He relieved Rear Adm. Wilson Marks aboard USS Theodore Roosevelt at Pearl Harbor on 24 June 2026.',
    career: ['Deputy Director, Strategy, Plans and Policy (J5), U.S. Space Command', 'Director of Operations (N3), U.S. Pacific Fleet', 'Commander, Carrier Air Wing 3', 'CO, Strike Fighter Squadron 41', 'Officer Candidate School 1997 (Seaman-to-Admiral)'],
    photo: 'people/csg9.webp', photoCredit: 'U.S. Navy photo (official portrait)', photoSrc: 'https://commons.wikimedia.org/wiki/File:RDML_Marcos_A._Jasso_(2).jpg',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Carrier Strike Group 9 Holds Change of Command (24 Jun 2026)', u: 'https://www.dvidshub.net/news/printable/568526' },
      { t: 'U.S. Navy — Rear Admiral Marcos "DB" Jasso, flag officer biography (updated 1 Jul 2026)', u: 'https://www.navy.mil/Leadership/Flag-Officer-Biographies/BioDisplay/Article/3910271/rear-admiral-marcos-db-jasso/' },
      { t: 'Wikimedia Commons — RDML Marcos A. Jasso (2).jpg', u: 'https://commons.wikimedia.org/wiki/File:RDML_Marcos_A._Jasso_(2).jpg' },
    ],
  },
  'desron23': {
    name: 'Scott Wilbur', rank: 'Capt.',
    billet: 'Commodore, Destroyer Squadron 23',
    role: 'desron', group: 'tr', wing: null,
    since: 'Feb 2026',
    bio: 'A Cape Cod, Massachusetts native and 2001 Naval Academy graduate from the surface warfare community. He was executive officer and then commanding officer of USS Fitzgerald during its extended repair and return to the fleet. He relieved Capt. Ryan Leary aboard USS Stethem in San Diego on 20 February 2026.',
    career: ['CO, USS Fitzgerald (DDG-62)', 'XO, USS Fitzgerald (DDG-62)', 'Operations Officer, Carrier Strike Group 11', 'Naval Academy 2001'],
    photo: 'people/desron23.webp', photoCredit: 'U.S. Navy photo (official portrait, CNSP)', photoSrc: 'https://www.surfpac.navy.mil/Leaders/Biography/Article/3902967/capt-scott-wilbur/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Destroyer Squadron Two Three Holds Change of Command (20 Feb 2026)', u: 'https://www.dvidshub.net/news/printable/558532' },
    ],
  },
  'cvw11': {
    name: 'Chad Heirigs', rank: 'Capt.',
    billet: 'Commander, Carrier Air Wing 11',
    role: 'cvw', group: 'tr', wing: 'CVW-11',
    since: 'Dec 2024',
    bio: 'A strike fighter pilot from Lawrence, Kansas, who commanded VFA-151 and the VFA-125 fleet replacement squadron before serving as CVW-11 deputy from July 2023. He took command of the air wing at NAS Lemoore on 12 December 2024. No 2026 source names him directly. The CVW-11 deputy, Capt. Adam Bean, was still listed as deputy in 2026, which suggests no change yet. A relief during or just before the fall 2026 deployment is possible.',
    career: ['Deputy Commander, Carrier Air Wing 11', 'CO, Strike Fighter Squadron 125', 'CO, Strike Fighter Squadron 151'],
    photo: null, photoCredit: null,
    conf: 'reported',
    src: [
      { t: 'DVIDS — Carrier Air Wing 11 changes command (12 Dec 2024)', u: 'https://www.dvidshub.net/news/printable/489833' },
    ],
  },

  // ── George Washington CSG (forward-deployed, Yokosuka) ─────────────────
  'csg5': {
    name: 'Jeffrey Heames', rank: 'Rear Adm.',
    billet: 'Commander, Carrier Strike Group 5 / Task Force 70',
    role: 'csg', group: 'gw', wing: null,
    since: 'Aug 2026',
    bio: 'A surface warfare officer from Sierra Vista, Arizona, who commanded USS Preble and later Destroyer Squadron 23 and Surface Development Squadron 1. He spent several shore tours in surface officer assignments at Navy Personnel Command, the last as assistant commander (PERS-4). He relieved Rear Adm. Eric Anduze aboard USS George Washington on 12 August 2026, after the carrier left Da Nang.',
    career: ['Assistant Commander (PERS-4), Navy Personnel Command', 'Commander, Surface Development Squadron 1', 'Commodore, Destroyer Squadron 23', 'CO, USS Preble (DDG-88)', 'Director, Surface Warfare Assignments (PERS-41)'],
    photo: 'people/csg5.webp', photoCredit: 'U.S. Navy photo (official portrait)', photoSrc: 'https://commons.wikimedia.org/wiki/File:RDML_Jeffrey_L._Heames.jpg',
    conf: 'confirmed',
    src: [
      { t: 'SURFPAC — Task Force 70, Carrier Strike Group 5 Holds Change of Command (11 Aug 2026)', u: 'https://www.surfpac.navy.mil/Media/News/Article/4586915/task-force-70-carrier-strike-group-5-holds-change-of-command/' },
      { t: 'U.S. Navy — Rear Admiral Jeffrey L. Heames, flag officer biography (updated 19 Aug 2026)', u: 'https://www.navy.mil/Leadership/Flag-Officer-Biographies/BioDisplay/Article/3835656/rear-admiral-jeffrey-l-heames/' },
      { t: 'Wikimedia Commons — RDML Jeffrey L. Heames.jpg', u: 'https://commons.wikimedia.org/wiki/File:RDML_Jeffrey_L._Heames.jpg' },
    ],
  },
  'desron15': {
    name: 'Neil Gabriel', rank: 'Capt.',
    billet: 'Commodore, Destroyer Squadron 15',
    role: 'desron', group: 'gw', wing: null,
    since: 'Aug 2026',
    bio: 'A surface warfare officer commissioned through Officer Candidate School in 2001, who holds biology degrees from Stockton and the University of Delaware. He commanded USS Dewey from October 2019 and was DESRON 15 deputy commodore before he fleeted up. He relieved Capt. David Huljack aboard USS Howard at Yokosuka on 14 August 2026. DESRON 15 is the Navy\'s largest destroyer squadron, with nine forward-deployed destroyers, and its staff supports CSG 5 aboard George Washington.',
    career: ['Deputy Commodore, Destroyer Squadron 15', 'CO, USS Dewey (DDG-105)', 'XO, USS Dewey (DDG-105)', 'Combat Systems Officer, USS Monterey (CG-61)', 'OCS 2001'],
    photo: 'people/desron15.webp', photoCredit: 'U.S. Navy photo (official portrait, CNSP)', photoSrc: 'https://www.surfpac.navy.mil/Leaders/Biography/Article/4166936/capt-neil-gabriel/',
    conf: 'confirmed',
    src: [
      { t: 'SURFPAC — DESRON 15 holds change of command ceremony aboard USS Howard (DDG 83) (13 Aug 2026)', u: 'https://www.surfpac.navy.mil/Media/News/Article/4586095/desron-15-holds-change-of-command-ceremony-aboard-uss-howard-ddg-83-at-commande/' },
      { t: 'DVIDS — USS Dewey (DDG 105) Holds Change of Command (18 Oct 2019)', u: 'https://www.dvidshub.net/news/349495' },
    ],
  },
  'cvw5': {
    name: 'Brian Kesselring', rank: 'Capt.',
    billet: 'Commander, Carrier Air Wing 5',
    role: 'cvw', group: 'gw', wing: 'CVW-5',
    since: 'Dec 2024',
    bio: 'An F/A-18 pilot from Fargo, North Dakota, who was a TOPGUN instructor and led the Blue Angels as commanding officer. He also commanded VFA-81. He was CVW-5 deputy from July 2023 and took command at MCAS Iwakuni on 12 December 2024. A May 2026 Navy photo caption still names him as commander. Air wing tours are often around 18 months, so a relief in late 2026 is possible.',
    career: ['Deputy Commander, Carrier Air Wing 5', 'CO, Navy Flight Demonstration Squadron (Blue Angels)', 'CO, Strike Fighter Squadron 81', 'TOPGUN instructor'],
    photo: 'people/cvw5.webp', photoCredit: 'U.S. Navy photo (official portrait)', photoSrc: 'https://www.airpac.navy.mil/Organization/Carrier-Air-Wing-CVW-5/Leaders/Commander/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Carrier Air Wing 5 holds change of command (12 Dec 2024)', u: 'https://www.dvidshub.net/news/printable/487375' },
      { t: 'DVIDS — VAW-125 change of command ceremony, photo caption (13 May 2026)', u: 'https://www.dvidshub.net/image/9689542' },
    ],
  },

  // ── George H.W. Bush CSG ────────────────────────────────────────────────
  'csg10': {
    name: 'Alexis T. Walker', rank: 'Rear Adm.',
    billet: 'Commander, Carrier Strike Group 10',
    role: 'csg', group: 'ghwb', wing: null,
    since: null,
    bio: 'A surface warfare officer from the Bronx who entered the Navy through the BOOST program in 1989 and was commissioned through NROTC at Jacksonville University in 1994. He commanded USS Stockdale and Destroyer Squadron 7, and his first flag tour was Commander, Navy Recruiting Command. He led the Bush strike group through COMPTUEX and onto deployment on 31 March 2026, and his Navy biography still lists him in command as of October 2026.',
    career: ['Commander, Navy Recruiting Command', 'CO, Surface Warfare Schools Command', 'Commodore, Destroyer Squadron 7', 'CO, USS Stockdale (DDG-106)', 'NROTC, Jacksonville University 1994'],
    photo: 'people/csg10.webp', photoCredit: 'U.S. Navy photo by Mass Communication Specialist 2nd Class Caleb Dyal (official portrait)', photoSrc: 'https://commons.wikimedia.org/wiki/File:Alexis_T._Walker_(2).jpg',
    conf: 'confirmed',
    src: [
      { t: 'U.S. Navy — Rear Admiral Alexis T. Walker, flag officer biography (updated 2 Oct 2026)', u: 'https://www.navy.mil/Leadership/Flag-Officer-Biographies/BioDisplay/Article/2978782/rear-admiral-alexis-t-walker/' },
      { t: 'DVIDS — Carrier Air Wing 7 Holds Airborne Change of Command (20 Mar 2026)', u: 'https://www.dvidshub.net/news/printable/561034' },
      { t: 'Wikimedia Commons — Alexis T. Walker (2).jpg', u: 'https://commons.wikimedia.org/wiki/File:Alexis_T._Walker_(2).jpg' },
    ],
  },
  'desron22': {
    name: 'John Benfield', rank: 'Capt.',
    billet: 'Commodore, Destroyer Squadron 22',
    role: 'desron', group: 'ghwb', wing: null,
    since: null,
    bio: 'A surface warfare officer who leads the destroyer squadron embarked with the George H.W. Bush strike group. A Navy photo caption shows him speaking to media at Naval Station Norfolk as the carrier departed on deployment on 31 March 2026. No change of command has been reported since, and his start date was not found.',
    career: ['Commodore, Destroyer Squadron 22'],
    photo: 'people/desron22.webp', photoCredit: 'U.S. Navy photo by Abrionna Thompson (official portrait)', photoSrc: 'https://www.surflant.usff.navy.mil/Leadership/All-Leadership/Article/3955131/commodore-destroyer-squadron-22/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — USS George H.W. Bush (CVN 77) departs Naval Station Norfolk, photo caption (31 Mar 2026)', u: 'https://www.dvidshub.net/image/9592020/uss-george-hw-bush-cvn-77-departs-naval-station-norfolk' },
    ],
  },
  'cvw7': {
    name: 'Matthew K. Lewis', rank: 'Capt.',
    billet: 'Commander, Carrier Air Wing 7',
    role: 'cvw', group: 'ghwb', wing: 'CVW-7',
    since: 'Mar 2026',
    bio: 'A Cohasset, Massachusetts native and 2002 Naval Academy graduate who earned his wings at Kingsville, Texas, in 2004. He relieved Capt. Martin Fentress Jr. on 19 March 2026 in an airborne ceremony over NAS Oceana, just before the Bush deployment.',
    career: ['Naval Academy 2002', 'Naval aviator, winged 2004 (Kingsville, Texas)'],
    photo: 'people/cvw7.webp', photoCredit: 'U.S. Navy photo (official portrait)', photoSrc: 'https://www.airlant.usff.navy.mil/Organization/Carrier-Air-Wings/Carrier-Air-Wing-CVW-7/DCAG/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Carrier Air Wing 7 Holds Airborne Change of Command (20 Mar 2026)', u: 'https://www.dvidshub.net/news/printable/561034' },
      { t: 'Naval Today — Carrier Air Wing 7 sees command change ahead of deployment on USS George H.W. Bush (24 Mar 2026)', u: 'https://www.navaltoday.com/2026/03/24/carrier-air-wing-7-sees-command-change-ahead-of-deployment-on-uss-george-h-w-bush' },
    ],
  },

  // ── Boxer ARG / 11th MEU ────────────────────────────────────────────────
  'phibron1': {
    name: 'Wayne Liebold', rank: 'Capt.',
    billet: 'Commodore, Amphibious Squadron 1',
    role: 'phibron', group: 'boxer', wing: null,
    since: null,
    bio: 'He commands the amphibious squadron of Boxer, Portland and Comstock. A May 2026 Navy story about Typhoon Sinlaku relief on Guam names him as commodore. His start date and earlier career were not verified; his SURFPAC biography page could not be loaded.',
    career: ['Commodore, Amphibious Squadron 1'],
    photo: 'people/phibron1.webp', photoCredit: 'U.S. Navy photo (official portrait, CNSP)', photoSrc: 'https://www.surfpac.navy.mil/Leaders/Biography/Article/3504665/capt-wayne-p-liebold/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Boxer ARG and 11th MEU Sailors and Marines Provide Post-Typhoon Sinlaku Relief (5 May 2026)', u: 'https://www.dvidshub.net/news/printable/564492' },
    ],
  },
  'meu11': {
    name: 'Caleb Hyatt', rank: 'Col.',
    billet: 'Commanding Officer, 11th Marine Expeditionary Unit',
    role: 'meu', group: 'boxer', wing: null,
    since: 'Jun 2024',
    bio: 'A Marine artillery officer from Tamarac, Florida, commissioned from the Naval Academy in 2001. He commanded 2nd Battalion, 11th Marines and is a 2023 National War College graduate. He relieved Col. Thomas M. Siverts as 11th MEU commander at Camp Pendleton on 11 June 2024, and a Marine Corps photo caption shows him still in command aboard USS Boxer in the CENTCOM area on 8 October 2026.',
    career: ['National War College 2023', 'CO, 2nd Battalion, 11th Marines', 'Battery commander, 5th Battalion, 10th Marines', 'Naval Academy 2001'],
    photo: 'people/meu11.webp', photoCredit: 'U.S. Marine Corps photo (official command board portrait)', photoSrc: 'https://www.11thmeu.marines.mil/Leaders/Biography/Article/1355300/colonel-caleb-hyatt/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Sergeant Major of the Marine Corps visits Marines and Sailors aboard USS Boxer, photo caption (8 Oct 2026)', u: 'https://www.dvidshub.net/image/10004458' },
      { t: 'DVIDS — 11th MEU change of command ceremony, photo caption (11 Jun 2024)', u: 'https://www.dvidshub.net/image/8470911/11th-meu-change-command-ceremony' },
      { t: '11th MEU — Colonel Caleb Hyatt, biography (quoted in search results; page returns 403)', u: 'https://www.11thmeu.marines.mil/Leaders/Biography/Article/1355300/colonel-caleb-hyatt' },
    ],
  },

  // ── Makin Island ARG / 13th MEU ─────────────────────────────────────────
  'phibron7': {
    name: 'Gary A. Harrington II', rank: 'Capt.',
    billet: 'Commodore, Amphibious Squadron 7',
    role: 'phibron', group: 'makin', wing: null,
    since: 'Oct 2025',
    bio: 'A La Vista, Nebraska native who enlisted in 1992 as a gas turbine mechanic and was commissioned in 1997 through the Seaman to Admiral program. He has commanded USS Germantown and the amphibious assault ship USS Tripoli. His squadron trained with the 13th MEU aboard Makin Island in January 2026. His Navy biography gives his start date as 30 October 2025.',
    career: ['CO, USS Tripoli (LHA-7)', 'XO, USS Tripoli (LHA-7)', 'CO, USS Germantown (LSD-42)', 'Seaman to Admiral commission 1997'],
    photo: null, photoCredit: null,
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — Onboard USS Makin Island, 13th MEU and PHIBRON 7 Strengthen Navy-Marine Corps Integration (2 Feb 2026)', u: 'https://www.dvidshub.net/news/printable/557325' },
      { t: 'DVIDS — USS Tripoli Holds Change of Command (17 Apr 2025)', u: 'https://www.dvidshub.net/news/printable/495612' },
      { t: 'SURFPAC — Capt. Gary A. Harrington II, biography (start date quoted in search results; page returns 403)', u: 'https://www.surfpac.navy.mil/Leaders/Biography/Article/4327488/capt-gary-a-harrington-ii' },
    ],
  },
  'meu13': {
    name: 'Richard Alvarez', rank: 'Col.',
    billet: 'Commanding Officer, 13th Marine Expeditionary Unit',
    role: 'meu', group: 'makin', wing: null,
    since: 'Jun 2025',
    bio: 'He relieved Col. Stuart W. Glenn as 13th MEU commander at Camp Pendleton on 13 June 2025. His earlier career could not be verified from an official biography. He led the unit through workups with Makin Island and PHIBRON 7. A Marine Corps photo caption shows him still in command aboard Makin Island in the 7th Fleet area on 26 October 2026.',
    career: ['Commanding Officer, 13th MEU (Jun 2025–)'],
    photo: 'people/meu13.webp', photoCredit: 'U.S. Marine Corps photo (official command board portrait)', photoSrc: 'https://www.13thmeu.marines.mil/Leaders/Article/1214057/col-richard-alvarez/',
    conf: 'confirmed',
    src: [
      { t: 'DVIDS — 13th MEU Award and Recognition Ceremony, photo caption (26 Oct 2026)', u: 'https://www.dvidshub.net/image/10082462' },
      { t: 'DVIDS — 13th MEU Forms Complete Marine Air-Ground Task Force (16 Mar 2026)', u: 'https://www.dvidshub.net/news/printable/560648' },
      { t: 'DVIDS — 13th Marine Expeditionary Unit change of command ceremony, video (13 Jun 2025)', u: 'https://www.dvidshub.net/video/967163/13th-marine-expeditionary-unit-change-command-ceremony' },
    ],
  },
};
