import {
  AppDataState,
  AppSettings,
  BodyPartSymptomArea,
  ExerciseDefinition,
  JointTendonId,
  MovementPattern,
  MuscleGroupId,
  SportCoefficientProfile,
  SportType,
  SupplementKey,
} from '../types/training';

export interface MuscleMeta {
  id: MuscleGroupId;
  name: string;
  latinName: string;
  side: 'front' | 'back' | 'both';
  relatedAreas: BodyPartSymptomArea[];
}

export const MUSCLE_META: Record<MuscleGroupId, MuscleMeta> = {
  chest: {
    id: 'chest',
    name: 'Hrudník',
    latinName: 'Pectoralis major',
    side: 'front',
    relatedAreas: ['shoulders', 'muscles_other'],
  },
  front_delts: {
    id: 'front_delts',
    name: 'Přední ramena',
    latinName: 'Deltoideus pars clavicularis',
    side: 'front',
    relatedAreas: ['shoulders'],
  },
  side_rear_delts: {
    id: 'side_rear_delts',
    name: 'Střední a zadní ramena',
    latinName: 'Deltoideus pars acromialis & spinalis',
    side: 'both',
    relatedAreas: ['shoulders'],
  },
  biceps: {
    id: 'biceps',
    name: 'Biceps',
    latinName: 'Biceps brachii & brachialis',
    side: 'front',
    relatedAreas: ['elbows', 'shoulders'],
  },
  triceps: {
    id: 'triceps',
    name: 'Triceps',
    latinName: 'Triceps brachii',
    side: 'back',
    relatedAreas: ['elbows'],
  },
  forearms: {
    id: 'forearms',
    name: 'Předloktí a úchop',
    latinName: 'Brachioradialis & flexores carpi',
    side: 'both',
    relatedAreas: ['forearms_tendon', 'wrists', 'fingers', 'elbows'],
  },
  lats: {
    id: 'lats',
    name: 'Široký sval zádový',
    latinName: 'Latissimus dorsi & teres major',
    side: 'back',
    relatedAreas: ['shoulders', 'elbows'],
  },
  traps_upper_back: {
    id: 'traps_upper_back',
    name: 'Trapézy a horní záda',
    latinName: 'Trapezius & rhomboidei',
    side: 'back',
    relatedAreas: ['shoulders'],
  },
  lower_back: {
    id: 'lower_back',
    name: 'Vzpřimovače páteře',
    latinName: 'Erector spinae',
    side: 'back',
    relatedAreas: ['muscles_other'],
  },
  core: {
    id: 'core',
    name: 'Střed těla (Core)',
    latinName: 'Rectus abdominis & obliqui',
    side: 'front',
    relatedAreas: ['muscles_other'],
  },
  glutes: {
    id: 'glutes',
    name: 'Hýždě',
    latinName: 'Gluteus maximus & medius',
    side: 'back',
    relatedAreas: ['muscles_other'],
  },
  quads: {
    id: 'quads',
    name: 'Kvadricepsy',
    latinName: 'Quadriceps femoris',
    side: 'front',
    relatedAreas: ['knees'],
  },
  hamstrings: {
    id: 'hamstrings',
    name: 'Hamstringy',
    latinName: 'Biceps femoris & semitendinosus',
    side: 'back',
    relatedAreas: ['knees'],
  },
  calves: {
    id: 'calves',
    name: 'Lýtka',
    latinName: 'Gastrocnemius & soleus',
    side: 'back',
    relatedAreas: ['achilles'],
  },
};

export interface JointTendonMeta {
  id: JointTendonId;
  name: string;
  subLabel: string;
  viewSide: 'front' | 'back' | 'both';
}

export const JOINT_TENDON_META: Record<JointTendonId, JointTendonMeta> = {
  fingers: {
    id: 'fingers',
    name: 'Prsty (poutka šlach)',
    subLabel: 'Flexory prstů a A2/A4 poutka',
    viewSide: 'front',
  },
  wrists: {
    id: 'wrists',
    name: 'Zápěstí',
    subLabel: 'Karpální oblast a úpony',
    viewSide: 'front',
  },
  elbows: {
    id: 'elbows',
    name: 'Lokty',
    subLabel: 'Mediální a laterální epikondyly',
    viewSide: 'both',
  },
  shoulders: {
    id: 'shoulders',
    name: 'Ramena',
    subLabel: 'Rotátorová manžeta a kloubní pouzdro',
    viewSide: 'both',
  },
  knees: {
    id: 'knees',
    name: 'Kolena',
    subLabel: 'Čéšková šlacha a menisky',
    viewSide: 'front',
  },
  achilles: {
    id: 'achilles',
    name: 'Achilovky',
    subLabel: 'Achillova šlacha a úpon na patní kost',
    viewSide: 'back',
  },
};

export const SYMPTOM_AREA_LABELS: Record<BodyPartSymptomArea, string> = {
  fingers: 'Prsty',
  forearms_tendon: 'Předloktí',
  wrists: 'Zápěstí',
  elbows: 'Lokty',
  shoulders: 'Ramena',
  knees: 'Kolena',
  achilles: 'Achilovky',
  muscles_other: 'Svaly / jiné',
};

export const MOVEMENT_PATTERN_LABELS: Record<MovementPattern, string> = {
  push: '1. Horizontální tlak',
  pull: '2. Tah',
  legs: '3. Nohy / kyčelní ohyb',
  core: '4. Core / kompenzace ramen',
  hang: 'Volitelně: Vis na liště',
  grip: 'Volitelně: Trénink úchopu',
};

export const EXERCISE_LIBRARY: ExerciseDefinition[] = [
  {
    id: 'pushups',
    pattern: 'push',
    name: 'Kliky (klasické / se zátěží)',
    description: 'Horizontální tlak s vlastní hmotností nebo kotoučem / vestou.',
    defaultReps: 15,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      chest: 1.0,
      front_delts: 0.5,
      triceps: 0.5,
      core: 0.25,
    },
    tendonStress: { wrists: 0.35, elbows: 0.25, shoulders: 0.3 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Frakční započtení synergistů (0.5) podle Pelland et al. (2024).',
  },
  {
    id: 'decline_couch_pushups',
    pattern: 'push',
    name: 'Kliky s nohama na gauči (+ batoh)',
    description: 'Vyvýšený horizontální tlak – vyšší důraz na horní prsa, přední ramena a střed těla.',
    defaultReps: 12,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      chest: 1.0,
      front_delts: 0.65,
      triceps: 0.55,
      core: 0.3,
    },
    tendonStress: { shoulders: 0.35, wrists: 0.35, elbows: 0.25 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Vyvýšení nohou zvyšuje podíl tělesné hmotnosti a zapojení předního ramene.',
  },
  {
    id: 'ring_dips_pushups',
    pattern: 'push',
    name: 'Kliky na kruzích / bradlech',
    description: 'Vyšší stabilizační nárok na ramenní pletenec a prsní svaly.',
    defaultReps: 10,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      chest: 1.0,
      triceps: 0.65,
      front_delts: 0.6,
      core: 0.3,
    },
    tendonStress: { shoulders: 0.5, elbows: 0.35, wrists: 0.25 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Vyšší koeficient tricepsu a předního ramene u dipů/kruhů.',
  },
  {
    id: 'pike_pushups',
    pattern: 'push',
    name: 'Pike kliky (tlak nad hlavu)',
    description: 'Vertikálnější tlak zaměřený na ramena a triceps.',
    defaultReps: 10,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      front_delts: 1.0,
      triceps: 0.6,
      chest: 0.45,
      traps_upper_back: 0.3,
    },
    tendonStress: { shoulders: 0.45, wrists: 0.35, elbows: 0.3 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Orientační rozdělení zátěže mezi delty a triceps.',
  },
  {
    id: 'pullups',
    pattern: 'pull',
    name: 'Shyby nadhmatem / neutrálně',
    description: 'Vertikální tah pro široký sval zádový, lopatky a ohybače lokte.',
    defaultReps: 8,
    defaultSets: 4,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      lats: 1.0,
      biceps: 0.55,
      forearms: 0.5,
      traps_upper_back: 0.5,
      side_rear_delts: 0.35,
    },
    tendonStress: { elbows: 0.45, fingers: 0.35, shoulders: 0.35 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Lats 1.0 jako hlavní agonista; biceps a předloktí 0.5–0.55.',
  },
  {
    id: 'inverted_rows',
    pattern: 'pull',
    name: 'Australské shyby / přítahy na kruzích',
    description: 'Horizontální tah šetrnější k loktům, cílí na mezilopatkové svaly.',
    defaultReps: 12,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      traps_upper_back: 1.0,
      lats: 0.75,
      side_rear_delts: 0.65,
      biceps: 0.5,
      forearms: 0.4,
    },
    tendonStress: { elbows: 0.25, shoulders: 0.25 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Vhodné pro rovnováhu oproti lezecké interní rotaci ramen.',
  },
  {
    id: 'one_arm_backpack_row',
    pattern: 'pull',
    name: 'Jednoruční přítah batohu o gauč',
    description: 'Jednoduchý horizontální tah s batohem – volitelně pro dny bez lezení.',
    defaultReps: 12,
    defaultSets: 3,
    defaultAddedWeightKg: 8,
    muscleCoefficients: {
      traps_upper_back: 1.0,
      lats: 0.85,
      side_rear_delts: 0.6,
      biceps: 0.5,
      forearms: 0.35,
    },
    tendonStress: { elbows: 0.2, shoulders: 0.2 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Šetrný tah k loktům při nízkém zatížení úchopu.',
  },
  {
    id: 'bulgarian_split_squat',
    pattern: 'legs',
    name: 'Bulharské dřepy o gauč / výpady',
    description: 'Unilaterální cvik se zadní nohou na gauči na kvadricepsy, hýždě a stabilitu kolene.',
    defaultReps: 10,
    defaultSets: 3,
    defaultAddedWeightKg: 10,
    muscleCoefficients: {
      quads: 1.0,
      glutes: 0.8,
      hamstrings: 0.35,
      calves: 0.2,
    },
    tendonStress: { knees: 0.45, achilles: 0.2 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Vysoké zapojení kvadricepsů a gluteů v unilaterální fázi.',
  },
  {
    id: 'rdl_single_leg',
    pattern: 'legs',
    name: 'Rumunský mrtvý tah (jednonož / s činkami)',
    description: 'Kyčelní ohyb pro zadní řetězec – hamstringy a hýždě.',
    defaultReps: 10,
    defaultSets: 3,
    defaultAddedWeightKg: 16,
    muscleCoefficients: {
      hamstrings: 1.0,
      glutes: 0.85,
      lower_back: 0.55,
      forearms: 0.35,
    },
    tendonStress: { knees: 0.15, wrists: 0.2 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Kyčelní ohyb vyvažuje badmintonovou a cyklistickou dominanci kvadricepsů.',
  },
  {
    id: 'single_leg_squat',
    pattern: 'legs',
    name: 'Dřep na jedné noze (pistol squat)',
    description: 'Jednostranný dřep – lze začít s oporou a postupně přejít bez opory.',
    defaultReps: 6,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    supportsAssistance: true,
    defaultSupportLevel: 'assisted',
    muscleCoefficients: {
      quads: 1.0,
      glutes: 0.85,
      core: 0.4,
      hamstrings: 0.3,
      calves: 0.25,
    },
    tendonStress: { knees: 0.55, achilles: 0.25 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Provedení s oporou snižuje lokální nárok (~0.78×) oproti plnému dřepu bez opory.',
  },
  {
    id: 'single_leg_hip_thrust_couch',
    pattern: 'legs',
    name: 'Jednonož hip thrust o gauč (+ batoh)',
    description: 'Zadní řetězec (hýždě a hamstringy) bez zatížení kolen – podpora pro patní háky.',
    defaultReps: 12,
    defaultSets: 3,
    defaultAddedWeightKg: 8,
    muscleCoefficients: {
      glutes: 1.0,
      hamstrings: 0.8,
      core: 0.3,
    },
    tendonStress: { knees: 0.1 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Vyvažuje přední stehna u dřepů na jedné noze a posiluje patní háky v lezení.',
  },
  {
    id: 'face_pulls_core',
    pattern: 'core',
    name: 'Face-pulls / zevní rotace + Hollow body',
    description: 'Kompenzace ramen (zadní delty, dolní trapézy) a stabilita středu těla.',
    defaultReps: 15,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      core: 0.85,
      side_rear_delts: 0.85,
      traps_upper_back: 0.65,
    },
    tendonStress: { shoulders: 0.15 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Kompenzační blok s nízkým mechanickým stresem na šlachy.',
  },
  {
    id: 'ab_wheel_plank',
    pattern: 'core',
    name: 'Kolečko / dynamické prkno + scapular push-ups',
    description: 'Anti-extenze středu těla a kontrola lopatek.',
    defaultReps: 12,
    defaultSets: 3,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      core: 1.0,
      front_delts: 0.3,
      lats: 0.25,
    },
    tendonStress: { wrists: 0.2, shoulders: 0.2 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Core 1.0 jako primární cíl.',
  },
  {
    id: 'hangboard_repeaters',
    pattern: 'hang',
    name: 'Vis na liště (20 mm, polootevřený úchop)',
    description: 'Izometrické zatížení flexorů prstů a poutek šlach. Vyžaduje zahřátí.',
    defaultReps: 6,
    defaultSets: 4,
    defaultAddedWeightKg: 0,
    muscleCoefficients: {
      forearms: 1.0,
      lats: 0.35,
      traps_upper_back: 0.3,
    },
    tendonStress: { fingers: 1.0, elbows: 0.45, wrists: 0.3 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Vysoký šlachový stres na poutka prstů; svalová mapa ukazuje předloktí.',
  },
  {
    id: 'wrist_extensor_curl',
    pattern: 'grip',
    name: 'Excentrické extenze zápěstí & pronace/supinace',
    description: 'Prevence tenisového/oštěpařského lokte a vyrovnání úchopu.',
    defaultReps: 15,
    defaultSets: 3,
    defaultAddedWeightKg: 3,
    muscleCoefficients: {
      forearms: 0.85,
    },
    tendonStress: { wrists: 0.35, elbows: 0.3 },
    evidenceTier: 'practical_model',
    evidenceNote: 'Cílená lokální zátěž extenzorů a pronátorů předloktí.',
  },
];

export const DEFAULT_SPORT_COEFFICIENTS: Record<SportType, SportCoefficientProfile> = {
  home: {
    id: 'home',
    name: 'Domácí silový trénink',
    description: 'Počítá se přímo z dokončených sérií konkrétních cviků (RIR 0–3).',
    baseSetsPer60Min: 0,
    muscleCoefficients: {},
    tendonStress: {},
    evidenceTier: 'well_supported',
  },
  climbing: {
    id: 'climbing',
    name: 'Lezení',
    description:
      'Model podle délky (včetně jištění), stylu (lano/boulder), profilu stěny, typu chytů a RPE (Vigouroux 2006; Schweizer 2012; Deyhle 2015).',
    baseSetsPer60Min: 3.2,
    muscleCoefficients: {
      forearms: 1.0,
      lats: 0.9,
      biceps: 0.65,
      traps_upper_back: 0.65,
      core: 0.6,
      side_rear_delts: 0.5,
      front_delts: 0.35,
      quads: 0.35,
      hamstrings: 0.35,
      glutes: 0.35,
      calves: 0.35,
      lower_back: 0.3,
      triceps: 0.2,
      chest: 0.15,
    },
    tendonStress: {
      fingers: 0.95,
      elbows: 0.65,
      shoulders: 0.55,
      wrists: 0.45,
      knees: 0.25,
    },
    evidenceTier: 'practical_model',
  },
  badminton: {
    id: 'badminton',
    name: 'Badminton',
    description:
      'Excentrické výpady, split-step odrazy (dvouhra vs. čtyřhra), počet setů a švih horní končetiny (Phomsoupha & Laffaye 2015; Kuntze 2010).',
    baseSetsPer60Min: 5.2,
    muscleCoefficients: {
      quads: 1.0,
      calves: 0.9,
      glutes: 0.8,
      hamstrings: 0.65,
      forearms: 0.5,
      side_rear_delts: 0.5,
      core: 0.5,
      front_delts: 0.45,
      triceps: 0.35,
      lats: 0.35,
      lower_back: 0.35,
      chest: 0.25,
      traps_upper_back: 0.25,
    },
    tendonStress: {
      achilles: 0.95,
      knees: 0.88,
      shoulders: 0.6,
      elbows: 0.45,
      wrists: 0.45,
    },
    evidenceTier: 'practical_model',
  },
  cycling: {
    id: 'cycling',
    name: 'Kolo',
    description:
      'Koncentrické šlapání dle délky, kilometrů, terénu (rovina/kopce) a tempa (Hug & Dorel 2009; Clarsen 2010).',
    baseSetsPer60Min: 3.5,
    muscleCoefficients: {
      quads: 1.0,
      glutes: 0.7,
      calves: 0.5,
      hamstrings: 0.5,
      lower_back: 0.3,
      core: 0.25,
    },
    tendonStress: {
      knees: 0.55,
      achilles: 0.25,
      wrists: 0.18,
    },
    evidenceTier: 'practical_model',
  },
};

export interface SupplementInfo {
  key: SupplementKey;
  name: string;
  dose: string;
  timing: string;
  evidenceSummary: string;
  disclaimer: string;
}

export const SUPPLEMENT_CATALOG: SupplementInfo[] = [
  {
    key: 'creatine',
    name: 'Kreatin monohydrát',
    dose: '3–5 g denně',
    timing: 'Kdykoli během dne (pravidelnost)',
    evidenceSummary:
      'Dobře podložený účinek na zásoby fosfokreatinu, krátkodobou silovou výkonnost a dlouhodobou adaptaci (Kreider et al., 2017).',
    disclaimer: 'Nezkracuje akutně potřebu regenerace svalů nebo šlach mezi tréninky.',
  },
  {
    key: 'vitaminD3',
    name: 'Vitamin D3 (zimní období)',
    dose: '1000–2000 IU (dle sérové hladiny)',
    timing: 'S jídlem obsahujícím tuky',
    evidenceSummary:
      'Podporuje udržení dostatečné hladiny vitaminu D v měsících s nízkým UV zářením, imunitu a funkci svalů při deficitu.',
    disclaimer: 'Slouží k prevenci deficitu, není akutním regeneračním stimulantem.',
  },
  {
    key: 'magnesium',
    name: 'Hořčík (bisglycinát / citrát)',
    dose: '200–400 mg elementárního Mg',
    timing: 'Večer',
    evidenceSummary:
      'Přispívá ke správné nervosvalové funkci a krytí potřeby při zvýšeném pocení. Důkaz přímého zlepšení spánku u zdravých osob bez deficitu je omezený.',
    disclaimer: 'Doplňuje minerální bilanci, nenahrazuje spánek ani úpravu zátěže.',
  },
  {
    key: 'omega3',
    name: 'Omega-3 (EPA + DHA)',
    dose: '1–2 g EPA+DHA',
    timing: 'S hlavním jídlem',
    evidenceSummary:
      'Podporuje kardiovaskulární zdraví a dlouhodobou protizánětlivou rovnováhu; u svalové bolesti (DOMS) jsou účinky mírné a nejednoznačné.',
    disclaimer: 'Součást dlouhodobého kontextu výživy, nemění odhad únavy v aplikaci.',
  },
];

export interface ScientificModelDoc {
  id: string;
  title: string;
  tier: 'well_supported' | 'practical_model' | 'unverified_assumption';
  tierLabel: string;
  whatIsCalculated: string;
  howItIsCalculated: string;
  whyThisApproach: string;
  supportingStudies: string[];
  limitations: string[];
}

export const SCIENTIFIC_METHODOLOGY_DOCS: ScientificModelDoc[] = [
  {
    id: 'srpe_au',
    title: 'Celková sportovní zátěž (sRPE – Arbitrary Units, AU)',
    tier: 'well_supported',
    tierLabel: 'Dobře podložený poznatek',
    whatIsCalculated: 'Interní tréninková zátěž jednotlivé jednotky i kumulovaný týdenní/měsíční objem v AU.',
    howItIsCalculated: 'AU = doba trvání (minuty) × subjektivní náročnost RPE (škála 1–10).',
    whyThisApproach:
      'Metoda sRPE umožňuje srovnávat různorodé sporty (lezení, badminton, kolo, silový trénink) na jednotné škále bez nutnosti laboratorního vybavení.',
    supportingStudies: [
      'Foster, C. et al. (2001). A new approach to monitoring exercise training. J Strength Cond Res, 15(1), 109–115.',
      'Haddad, M. et al. (2017). Session-RPE Method for Training Load Monitoring: Validity, Ecological Usefulness, and Influencing Factors. Front Neurosci, 11, 612.',
    ],
    limitations: [
      'RPE je subjektivní údaj a může být zkreslen únavou ze zaměstnání nebo stresem.',
      'Stejné AU u lezení a kola znamená zcela odlišné lokální zatížení prstů vs. kvadricepsů – proto model kombinujeme se svalovou mapou.',
    ],
  },
  {
    id: 'fractional_volume',
    title: 'Vážený objem svalových partií (přímé vs. nepřímé série)',
    tier: 'practical_model',
    tierLabel: 'Praktický model opřený o výzkum hypertrofie',
    whatIsCalculated: 'Počet přímých sérií (koeficient 1.0), nepřímých sérií (< 1.0) a vážený objem za 48 h, 7 dní i delší období.',
    howItIsCalculated:
      'Započítávají se výhradně dokončené série. Agonista dostává váhu 1.0, synergisté frakční koeficient (např. 0.35–0.65). U nesilových sportů se délka, profil/terén a RPE převádějí na orientační ekvivalentní série.',
    whyThisApproach:
      'Jedna série kliků nezatíží triceps stejně jako izolovaný tlak nad hlavu, stejně tak shyb nezatíží předloktí jako přímý vis. Frakční počítání zabraňuje nadhodnocení objemu u vícekloubových cviků.',
    supportingStudies: [
      'Schoenfeld, B. J., Ogborn, D., & Krieger, J. W. (2017). Dose-response relationship between weekly resistance training volume and increases in muscle mass. J Sports Sci, 35(11), 1073–1082.',
      'Pelland, J. C. et al. (2024). The Resistance Training Dose-Response: Meta-Regressions Exploring Weekly Volume and Frequency. Sports Medicine.',
      'Robinson, Z. P. et al. (2024). Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions. Sports Medicine (podpora rozmezí RIR 0–3).',
      'Phomsoupha, M., & Laffaye, G. (2015). The Science of Badminton: Game Characteristics, Anthropometry, Physiology, Visual Fitness and Biomechanics. Sports Medicine, 45(4), 473–495.',
      'Hug, F., & Dorel, S. (2009). Electromyographic analysis of pedaling: A review. J Electromyogr Kinesiol, 19(2), 182–198.',
      'Vigouroux, L. et al. (2006) & Schweizer, A. (2012). Biomechanics of finger flexor tendons & A2/A4 pulleys in rock climbing.',
    ],
    limitations: [
      'Přesné frakční koeficienty (např. 0.50 pro triceps u kliků) jsou praktický model, nikoli exaktně změřená EMG/biologická konstanta pro každého jedince.',
      'Převod lezení, badmintonu a kola na ekvivalentní svalové série je orientační odhad pro srovnání regionální zátěže.',
    ],
  },
  {
    id: 'tendon_and_joint_separation',
    title: 'Oddělení svalové únavy, šlachové zátěže a bolesti kloubů',
    tier: 'well_supported',
    tierLabel: 'Dobře podložený fyziologický princip',
    whatIsCalculated: 'Samostatná vrstva pro prsty, zápěstí, lokty, ramena, kolena a achilovky oddělená od svalové mapy.',
    howItIsCalculated:
      'Svalová únava plynule klesá podle času od tréninku a podílu excentrické práce (koncentrické kolo se zotavuje rychleji než výpady v badmintonu či těžká síla). Šlachy používají pomalejší 72h křivku obratu kolagenu (0–24 h plná zátěž, 24–36 h 85 %, 36–48 h 62 %, 48–72 h doznění) kombinovanou s ranním check-inem.',
    whyThisApproach:
      'Pojivová tkáň (šlachy, poutka prstů, Achillova šlacha) má pomalejší obrat kolagenu než svalová bílkovina – po těžkém zatížení dochází k přechodnému rozpadu kolagenu až po dobu 24–36 h před vrcholem syntézy (36–72 h). Subjektivní bolest kloubů se nesmí zaměňovat za běžnou svalovou únavu (DOMS).',
    supportingStudies: [
      'Magnusson, S. P., & Kjaer, M. (2019). The impact of loading, unloading, ageing and injury on the human tendon. J Physiol, 597(5), 1283–1298.',
      'Cook, J. L., & Purdam, C. R. (2009). Is tendon pathology a continuum? Br J Sports Med, 43(6), 409–416.',
      'Kuntze, G., Mansfield, N., & Sellers, W. (2010). A biomechanical analysis of common lunge tasks in badminton. J Sports Sci, 28(2), 183–191.',
      'Peake, J. M. et al. (2017). Muscle damage and inflammation during recovery from exercise. J Appl Physiol, 122(3), 559–570.',
    ],
    limitations: [
      'Aplikace nemůže diagnostikovat zánět šlachy nebo strukturální poranění poutka.',
      'Při hlášené bolesti nebo nakumulované zátěži šlach model záměrně doporučuje delší pauzu (36–72 h).',
    ],
  },
  {
    id: 'recovery_and_morning_checkin',
    title: 'Orientační model obnovy, pauzy, spánku a ranního check-inu',
    tier: 'practical_model',
    tierLabel: 'Praktický orientační model',
    whatIsCalculated: 'Kombinace 48h a 7d zátěže svalů a šlach, odstupu od posledního tréninku, délky spánku vůči tvé osobní normě z Nastavení, ranní únavy a lokálních obtíží.',
    howItIsCalculated:
      'Vyhodnocuje odděleně úchop/šlachy, nohy/odrazy a celkovou únavu. Doporučená pauza (24–36 h, 36–48 h, 48–72 h) vychází z kumulované zátěže a času od poslední jednotky. Spánek se porovnává jak s tvou běžnou délkou spánku v Nastavení, tak s fyziologickým minimem pro sportovce (7–9 h, při vysoké zátěži +0,5 až +1 h).',
    whyThisApproach:
      'Subjektivní ranní sledování únavy a spánkový deficit vůči vlastní individuální normě zachytí přetížení citlivěji než pevné kalendářové vzorce.',
    supportingStudies: [
      'Saw, A. E., Main, L. C., & Gastin, P. B. (2016). Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures. Br J Sports Med, 50(5), 281–291.',
      'Knowles, O. E. et al. (2018). Inadequate sleep and muscle strength: Implications for resistance training. J Sci Med Sport, 21(9), 959–968.',
      'Watson, A. M. (2017). Sleep and Athletic Performance. Curr Sports Med Rep, 16(6), 413–418.',
    ],
    limitations: [
      'Nejde o biologické měření regenerace (neznáme HRV, hladinu kortizolu, mikropoškození vláken ani svalový glykogen).',
      'Časová souvislost mezi tréninkem a ranní citlivostí neprokazuje sama o sobě přímou příčinnou souvislost.',
    ],
  },
  {
    id: 'what_is_not_proven',
    title: 'Co model záměrně nepředstírá (Neověřené předpoklady)',
    tier: 'unverified_assumption',
    tierLabel: 'Explicitní vymezení neověřených předpokladů',
    whatIsCalculated: 'Transparentní hranice výpočtů v aplikaci.',
    howItIsCalculated: 'Bez skrytých „biologických procent obnovy“ nebo automatického zkracování pauz po suplementech.',
    whyThisApproach:
      'Aplikace nesmí vydávat matematické odhady za změřenou fyziologii ani tvrdit, že požití kreatinu nebo hořčíku urychlí obnovu šlach o fixní počet hodin.',
    supportingStudies: [
      'Kreider, R. B. et al. (2017). ISSN position stand: safety and efficacy of creatine supplementation. JISSN, 14, 18.',
    ],
    limitations: [
      'Neexistuje univerzální vědecky ověřený vzorec, který by z délky tréninku a RPE přesně spočítal biologickou připravenost konkrétní šlachy.',
      'Individuální prahy pro zelenou/oranžovou/červenou zónu jsou kalibrovány jako rozumné výchozí hodnoty a měly by být čteny v kontextu vlastních pocitů.',
    ],
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  bodyWeightKg: 76,
  defaultRestSec: 120,
  defaultSleepHours: 7.5,
  defaultMorningFatigue: 2,
  defaultSportDurations: {
    home: 35,
    climbing: 150,
    badminton: 60,
    cycling: 90,
  },
  defaultSportRpe: {
    home: 7,
    climbing: 7,
    badminton: 7,
    cycling: 6,
  },
  soundEnabled: true,
  timerSound: 'stopwatch',
  timerVibrateEnabled: true,
  hapticsEnabled: true,
  preferredVariants: {
    push: 'decline_couch_pushups',
    pull: 'one_arm_backpack_row',
    legs: 'single_leg_squat',
    core: 'face_pulls_core',
    hang: 'hangboard_repeaters',
    grip: 'wrist_extensor_curl',
  },
  customExerciseCoefficients: {},
  customSportCoefficients: {
    home: {},
    climbing: {},
    badminton: {},
    cycling: {},
  },
  preferredAiProvider: 'builtin_gemini',
  aiConfigured: true,
  customAiName: 'Vlastní AI',
  customAiUrl: '',
  themeMode: 'dark',
  backgroundStyle: 'ambient',
  enabledSports: ['climbing', 'badminton', 'home', 'cycling'],
  showSupplements: true,
  regularSupplements: ['creatine', 'vitaminD3', 'magnesium', 'omega3'],
  autoCheckRegularSupplements: false,
  onboardingCompleted: false,
  showMorningCheckIn: true,
  showStretchingTips: true,
  showOverviewWeeklyChart: false,
  simplifiedWorkoutEntry: true,
  singleRowSetEntry: true,
  showHandDetail: true,
  showExternalAiExports: false,
};

export function createInitialEmptyState(): AppDataState {
  return {
    schemaVersion: 3,
    workouts: [],
    checkIns: [],
    supplements: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createDemoWeekState(): AppDataState {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;
  const toDateStr = (ms: number) => {
    const d = new Date(ms);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  };

  const w0Time = now - 6 * day + 1 * hour;
  const w1Time = now - 5 * day + 2 * hour;
  const w2Time = now - 3 * day - 1 * hour;
  const w3Time = now - 2 * day + 4 * hour;
  const w4Time = now - 16 * hour; // within last 48h!

  return {
    schemaVersion: 3,
    workouts: [
      {
        id: 'demo-w0',
        date: toDateStr(w0Time),
        timestamp: w0Time,
        sport: 'home',
        durationMin: 35,
        rpe: 7,
        feeling: 'normal',
        note: 'Doplněk k lezení: kliky na gauči s batohem + dřepy na jedné noze.',
        au: 245,
        homeExercises: [
          {
            id: 'demo-ex0-1',
            pattern: 'push',
            exerciseId: 'decline_couch_pushups',
            name: 'Kliky s nohama na gauči (+ batoh)',
            sets: [
              { id: 's0-1', reps: 12, addedWeightKg: 8, rir: 2, completed: true, completedAt: w0Time },
              { id: 's0-2', reps: 12, addedWeightKg: 8, rir: 2, completed: true, completedAt: w0Time },
              { id: 's0-3', reps: 11, addedWeightKg: 8, rir: 1, completed: true, completedAt: w0Time },
            ],
          },
          {
            id: 'demo-ex0-3',
            pattern: 'legs',
            exerciseId: 'single_leg_squat',
            name: 'Dřep na jedné noze (pistol squat)',
            supportLevel: 'assisted',
            sets: [
              { id: 's0-7', reps: 6, addedWeightKg: 4, rir: 2, completed: true, completedAt: w0Time },
              { id: 's0-8', reps: 6, addedWeightKg: 4, rir: 2, completed: true, completedAt: w0Time },
              { id: 's0-9', reps: 6, addedWeightKg: 4, rir: 2, completed: true, completedAt: w0Time },
            ],
          },
          {
            id: 'demo-ex0-4',
            pattern: 'core',
            exerciseId: 'face_pulls_core',
            name: 'Face-pulls / zevní rotace + Hollow body',
            sets: [
              { id: 's0-10', reps: 12, addedWeightKg: 0, rir: 2, completed: true, completedAt: w0Time },
              { id: 's0-11', reps: 12, addedWeightKg: 0, rir: 2, completed: true, completedAt: w0Time },
            ],
          },
        ],
      },
      {
        id: 'demo-w1',
        date: toDateStr(w1Time),
        timestamp: w1Time,
        sport: 'cycling',
        durationMin: 90,
        rpe: 6,
        feeling: 'normal',
        note: 'Vytrvalostní okruh po práci, převážně kopcovitý profil.',
        au: 540,
        cyclingDetails: {
          distanceKm: 36,
          terrain: 'hills',
          intensity: 'tempo',
        },
      },
      {
        id: 'demo-w2',
        date: toDateStr(w2Time),
        timestamp: w2Time,
        sport: 'home',
        durationMin: 35,
        rpe: 7,
        feeling: 'fresh',
        note: 'Doplněk k lezení – těžší batoh u kliků a lehčí opora u dřepu.',
        au: 245,
        homeExercises: [
          {
            id: 'demo-ex-1',
            pattern: 'push',
            exerciseId: 'decline_couch_pushups',
            name: 'Kliky s nohama na gauči (+ batoh)',
            sets: [
              { id: 's1', reps: 13, addedWeightKg: 10, rir: 2, completed: true, completedAt: w2Time },
              { id: 's2', reps: 13, addedWeightKg: 10, rir: 2, completed: true, completedAt: w2Time },
              { id: 's3', reps: 12, addedWeightKg: 10, rir: 1, completed: true, completedAt: w2Time },
            ],
          },
          {
            id: 'demo-ex-3',
            pattern: 'legs',
            exerciseId: 'single_leg_squat',
            name: 'Dřep na jedné noze (pistol squat)',
            supportLevel: 'light_support',
            sets: [
              { id: 's7', reps: 7, addedWeightKg: 5, rir: 2, completed: true, completedAt: w2Time },
              { id: 's8', reps: 7, addedWeightKg: 5, rir: 2, completed: true, completedAt: w2Time },
              { id: 's9', reps: 6, addedWeightKg: 5, rir: 1, completed: true, completedAt: w2Time },
            ],
          },
          {
            id: 'demo-ex-4',
            pattern: 'core',
            exerciseId: 'face_pulls_core',
            name: 'Face-pulls / zevní rotace + Hollow body',
            sets: [
              { id: 's10', reps: 15, addedWeightKg: 0, rir: 2, completed: true, completedAt: w2Time },
              { id: 's11', reps: 15, addedWeightKg: 0, rir: 2, completed: true, completedAt: w2Time },
            ],
          },
        ],
      },
      {
        id: 'demo-w3',
        date: toDateStr(w3Time),
        timestamp: w3Time,
        sport: 'badminton',
        durationMin: 60,
        rpe: 8,
        feeling: 'normal',
        note: 'Šest náročných setů ve dvouhře, hodně výpadů na síť.',
        au: 480,
        badmintonDetails: {
          matchType: 'singles',
          setsCount: 6,
        },
      },
      {
        id: 'demo-w4',
        date: toDateStr(w4Time),
        timestamp: w4Time,
        sport: 'climbing',
        durationMin: 150,
        rpe: 8,
        feeling: 'exhausted',
        note: 'Bouldering v převise na menších lištách, vysoká zátěž prstů.',
        au: 1200,
        climbingDetails: {
          style: 'boulder',
          grade: '6B+/6C',
          routeCount: 14,
          wallAngle: 'overhang',
          intensity: 'power',
        },
      },
    ],
    checkIns: [
      {
        id: 'demo-ci-1',
        date: toDateStr(now - 2 * day),
        timestamp: now - 2 * day,
        status: 'ok',
        affectedAreas: [],
        fatigue: 2,
        sleepHours: 7.5,
      },
      {
        id: 'demo-ci-2',
        date: toDateStr(now - 1 * day),
        timestamp: now - 1 * day,
        status: 'sensitive',
        affectedAreas: [{ area: 'achilles', severity: 'sensitive' }],
        fatigue: 3,
        sleepHours: 7.0,
      },
      {
        id: 'demo-ci-3',
        date: toDateStr(now),
        timestamp: now - 2 * hour,
        status: 'sensitive',
        affectedAreas: [
          { area: 'fingers', severity: 'sensitive' },
          { area: 'forearms_tendon', severity: 'sensitive' },
        ],
        fatigue: 3,
        sleepHours: 6.8,
        note: 'Prsty lehce tuhé po včerejším boulderu, achilovky už v klidu.',
      },
    ],
    supplements: {
      [toDateStr(now - 2 * day)]: { creatine: true, vitaminD3: true, magnesium: true, omega3: true },
      [toDateStr(now - 1 * day)]: { creatine: true, vitaminD3: true, magnesium: true, omega3: false },
      [toDateStr(now)]: { creatine: true, vitaminD3: true, magnesium: false, omega3: true },
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}
