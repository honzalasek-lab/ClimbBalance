import { JointTendonId, JointTendonStats, SportType } from '../types/training';

export type MobilityPhase = 'warmup' | 'stretch';

export interface MobilityExerciseItem {
  id: string;
  target: string;
  exercise: string;
  dosage: string;
  timerSec?: number;
}

export interface SportMobilityProtocol {
  sport: SportType;
  warmupDurationLabel: string;
  warmupGoal: string;
  warmupItems: MobilityExerciseItem[];
  stretchDurationLabel: string;
  stretchGoal: string;
  stretchItems: MobilityExerciseItem[];
}

export const SPORT_MOBILITY_PROTOCOLS: Record<SportType, SportMobilityProtocol> = {
  climbing: {
    sport: 'climbing',
    warmupDurationLabel: '6–8 min',
    warmupGoal: 'Postupné prokrvení poutek prstů, stabilizace lopatek a otevření kyčlí před stěnou.',
    warmupItems: [
      {
        id: 'cl-w1',
        target: 'Prsty & zápěstí',
        exercise: 'Plynulé otevírání dlaní do roztažení + kroužení zápěstím, bez agresivního tahu',
        dosage: '60 s',
        timerSec: 60,
      },
      {
        id: 'cl-w2',
        target: 'Ramena & lopatky',
        exercise: 'Kroužení pažemi + lopatkové přítahy ve visu na velkých madlech',
        dosage: '2 × 8 opak.',
      },
      {
        id: 'cl-w3',
        target: 'Kyčle & nohy',
        exercise: 'Dynamické výpady s rotací trupu a otevíráním kyčlí pro vysoké stupy',
        dosage: '6× na stranu',
      },
      {
        id: 'cl-w4',
        target: 'Rozlezení na stěně',
        exercise: '2–3 lehké cesty nebo traverz po velkých chytech v klidném tempu',
        dosage: '3–4 min',
      },
    ],
    stretchDurationLabel: '5 min',
    stretchGoal: 'Kompenzace uzavřeného postoje, uvolnění flexorů předloktí, zad a kyčlí.',
    stretchItems: [
      {
        id: 'cl-s1',
        target: 'Prsní svaly & přední ramena',
        exercise: 'Otevření hrudníku u rámu dveří nebo sloupu (kompenzace tahu)',
        dosage: '2 × 30 s na stranu',
        timerSec: 30,
      },
      {
        id: 'cl-s2',
        target: 'Široký zádový & hrudní páteř',
        exercise: 'Protažení v kleku s vytažením paží vpřed a pomalým výdechem',
        dosage: '2 × 30 s',
        timerSec: 30,
      },
      {
        id: 'cl-s3',
        target: 'Předloktí & zápěstí',
        exercise: 'Jemné protažení flexorů i extenzorů (dlaň k zemi/stropu bez bolesti)',
        dosage: '2 × 20 s lehce',
        timerSec: 20,
      },
      {
        id: 'cl-s4',
        target: 'Kyčle & třísla',
        exercise: 'Protažení v sedu „motýlek“ nebo pozice 90–90 s rovnými zády',
        dosage: '2 × 30 s',
        timerSec: 30,
      },
    ],
  },
  badminton: {
    sport: 'badminton',
    warmupDurationLabel: '6–7 min',
    warmupGoal: 'Příprava achilovek, kolen a výpadových kyčlí plus aktivace švihového ramene.',
    warmupItems: [
      {
        id: 'bd-w1',
        target: 'Lýtka & achilovky',
        exercise: 'Lehký klus na místě, výpony na špičky a drobné pružné poskoky',
        dosage: '60 s',
        timerSec: 60,
      },
      {
        id: 'bd-w2',
        target: 'Výpady & kyčle',
        exercise: 'Dynamické výpady vpřed a do stran s rotací hrudníku',
        dosage: '8× na nohu',
      },
      {
        id: 'bd-w3',
        target: 'Švihové rameno & loket',
        exercise: 'Kroužení rameny, zevní rotace loktů a lehké švihy raketou bez síly',
        dosage: '45 s',
        timerSec: 45,
      },
      {
        id: 'bd-w4',
        target: 'Práce nohou',
        exercise: 'Krátké split-stepy a plynulé rozehrání od zadní čáry před smečemi',
        dosage: '2–3 min',
      },
    ],
    stretchDurationLabel: '5 min',
    stretchGoal: 'Uvolnění kyčlí po výpadech na síť, lýtek po odrazech a dominantního ramene.',
    stretchItems: [
      {
        id: 'bd-s1',
        target: 'Hýždě & zevní rotátory kyčlí',
        exercise: 'Protažení v sedu / pozice 90–90 po výpadech na síť',
        dosage: '2 × 30 s na nohu',
        timerSec: 30,
      },
      {
        id: 'bd-s2',
        target: 'Flexory kyčlí & kvadricepsy',
        exercise: 'Výpadový streč v kleku s lehce podsazenou pánví',
        dosage: '2 × 30 s na nohu',
        timerSec: 30,
      },
      {
        id: 'bd-s3',
        target: 'Lýtka & achilovka',
        exercise: 'Jemné protažení u stěny s nataženým i mírně pokrčeným zadním kolenem',
        dosage: '2 × 25 s na nohu',
        timerSec: 25,
      },
      {
        id: 'bd-s4',
        target: 'Rameno švihové paže',
        exercise: 'Jemné protažení zadního ramene křížem přes hrudník + uvolnění krku',
        dosage: '2 × 25 s',
        timerSec: 25,
      },
    ],
  },
  home: {
    sport: 'home',
    warmupDurationLabel: '5 min',
    warmupGoal: 'Rozhýbání páteře, ramen a kyčlí před silovými sériemi.',
    warmupItems: [
      {
        id: 'hm-w1',
        target: 'Páteř & střed těla',
        exercise: 'Kočka–kráva na čtyřech + rotace hrudníku („otevřená kniha“)',
        dosage: '8× pomalu',
      },
      {
        id: 'hm-w2',
        target: 'Ramena & zápěstí',
        exercise: 'Kroužení rameny, lopatkové kliky o zeď a jemné rozhýbání zápěstí',
        dosage: '45 s',
        timerSec: 45,
      },
      {
        id: 'hm-w3',
        target: 'Kyčle & nohy',
        exercise: 'Hluboký dřep s výdrží + hýžďový most pro aktivaci zadního řetězce',
        dosage: '2 × 8 opak.',
      },
      {
        id: 'hm-w4',
        target: 'Zahřívací série',
        exercise: '1 lehká série prvního cviku bez přidané zátěže v plném rozsahu',
        dosage: '6–8 opak.',
      },
    ],
    stretchDurationLabel: '5 min',
    stretchGoal: 'Uvolnění hrudníku, kyčlí a zad po silové zátěži a zklidnění dechu.',
    stretchItems: [
      {
        id: 'hm-s1',
        target: 'Hrudník & přední ramena',
        exercise: 'Otevření hrudníku u rámu dveří (ideální po klicích a tlacích)',
        dosage: '2 × 30 s',
        timerSec: 30,
      },
      {
        id: 'hm-s2',
        target: 'Kyčle & hýždě',
        exercise: 'Výpadový streč v kleku + protažení hýždí 90–90 (po dřepech)',
        dosage: '2 × 30 s na nohu',
        timerSec: 30,
      },
      {
        id: 'hm-s3',
        target: 'Zadní strana stehen',
        exercise: 'Jemný předklon s rovnými zády nebo protažení vleže s přitažením nohy',
        dosage: '2 × 30 s na nohu',
        timerSec: 30,
      },
      {
        id: 'hm-s4',
        target: 'Záda & dechové uvolnění',
        exercise: 'Dětská pozice s vytažením paží a dlouhým klidným výdechem',
        dosage: '45 s',
        timerSec: 45,
      },
    ],
  },
  cycling: {
    sport: 'cycling',
    warmupDurationLabel: '5 min',
    warmupGoal: 'Uvolnění kyčlí a aktivace hýždí před delším šlapáním v sedu.',
    warmupItems: [
      {
        id: 'cy-w1',
        target: 'Kyčle & kotníky',
        exercise: 'Kyvadlové švihy nohou vpřed/vzad + kroužení kotníky a koleny',
        dosage: '10× na nohu',
      },
      {
        id: 'cy-w2',
        target: 'Hýždě & core',
        exercise: '10× dřep s vlastní vahou + 10× hýžďový most pro zapojení hýždí',
        dosage: '1–2 série',
      },
      {
        id: 'cy-w3',
        target: 'Hrudní páteř & krk',
        exercise: 'Jemné protažení hrudníku a uvolnění ramen před úchopem řídítek',
        dosage: '30 s',
        timerSec: 30,
      },
      {
        id: 'cy-w4',
        target: 'Rozjetí v sedle',
        exercise: 'Prvních 8–10 min lehké šlapání s vyšší kadencí bez silového tahu',
        dosage: '8–10 min',
      },
    ],
    stretchDurationLabel: '6 min',
    stretchGoal: 'Kompenzace předklonu na kole: flexory kyčlí, hrudní páteř, hamstringy a lýtka.',
    stretchItems: [
      {
        id: 'cy-s1',
        target: 'Flexory kyčlí & kvadricepsy',
        exercise: 'Výpad v kleku na koleni s podsazenou pánví (proti skrčení na kole)',
        dosage: '2 × 35 s na nohu',
        timerSec: 35,
      },
      {
        id: 'cy-s2',
        target: 'Hrudní páteř & krk',
        exercise: 'Rotace hrudníku vleže na boku („otevřená kniha“) v pomalém tempu',
        dosage: '6× na stranu',
      },
      {
        id: 'cy-s3',
        target: 'Hamstringy & lýtka',
        exercise: 'Jemný předklon s rovnými zády k vytažené špičce',
        dosage: '2 × 30 s na nohu',
        timerSec: 30,
      },
      {
        id: 'cy-s4',
        target: 'Hýždě & bedra',
        exercise: 'Přitažení kolene k hrudníku vleže na zádech (uvolnění spodních zad)',
        dosage: '2 × 30 s na nohu',
        timerSec: 30,
      },
    ],
  },
};

export function getSportMobilitySafetyNote(
  sport: SportType,
  jointStats?: Record<JointTendonId, JointTendonStats>
): string | null {
  if (!jointStats) return null;

  const isAlert = (id: JointTendonId) =>
    jointStats[id]?.checkInStatus === 'pain' || jointStats[id]?.checkInStatus === 'sensitive';

  if (sport === 'climbing' && (isAlert('fingers') || isAlert('elbows') || isAlert('wrists'))) {
    return 'Hlásíš citlivost prstů, zápěstí nebo loktů – předloktí protahuj jen velmi jemně bez tahu do bolesti.';
  }
  if (sport === 'badminton') {
    if (isAlert('achilles')) {
      return 'Achilovka je citlivá – vynech hluboký strečink lýtek přes hranu schodu a protahuj jen lehce na rovině.';
    }
    if (isAlert('shoulders')) {
      return 'Rameno je citlivé – protahuj jen do lehkého tahu bez ostrého píchání.';
    }
  }
  if (sport === 'cycling' && isAlert('knees')) {
    return 'Při citlivém koleni nepřetahuj patu silou až k hýždi – zůstaň v pohodlném rozsahu.';
  }
  if (
    sport === 'home' &&
    (isAlert('knees') || isAlert('shoulders') || isAlert('fingers') || isAlert('elbows'))
  ) {
    return 'Citlivou oblast jen lehce rozhýbej v bezbolestném rozsahu, netlač do krajní polohy.';
  }
  return null;
}
