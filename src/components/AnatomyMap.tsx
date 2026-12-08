import React, { useState } from 'react';
import {
  AnatomyMapMode,
  JointTendonId,
  JointTendonStats,
  MuscleGroupId,
  MuscleStats,
} from '../types/training';
import {
  BODY_FINGER_PATHS,
  BODY_KNEE_PATELLA_PATHS,
  BODY_MUSCLE_PATHS,
  HAND_PLATE_PATHS,
} from '../data/anatomyPaths';
import BODY_PLATE_SRC from '../assets/images/anatomy_body_plate_1795783249720.jpg';
import HAND_PLATE_SRC from '../assets/images/anatomy_hand_plate_1795783247367.jpg';

interface AnatomyMapProps {
  mode: AnatomyMapMode;
  onModeChange?: (mode: AnatomyMapMode) => void;
  muscleStats: Record<MuscleGroupId, MuscleStats>;
  jointStats: Record<JointTendonId, JointTendonStats>;
  selectedMuscleId?: MuscleGroupId | null;
  selectedJointId?: JointTendonId | null;
  onSelectMuscle: (id: MuscleGroupId) => void;
  onSelectJoint: (id: JointTendonId) => void;
  showAllToggle?: boolean;
  showHandDetail?: boolean;
  compact?: boolean;
  periodDays?: number;
}

// 4-tier load palette tuned for overlay blending over neutral grey #8C9690 muscle plates
const LEVEL_PALETTE = {
  level1: { fill: '#5D8466', stroke: '#87AE8F', tintOpacity: 0.84 }, // Klidová / nízká (šalvějově zelená)
  level2: { fill: '#C9A441', stroke: '#E7C666', tintOpacity: 0.88 }, // Střední / optimální stimul (okrově zlatá)
  level3: { fill: '#EF9D3E', stroke: '#F9BE74', tintOpacity: 0.90 }, // Vyšší zátěž (sytá oranžová)
  level4: { fill: '#EB5C52', stroke: '#F78A82', tintOpacity: 0.92 }, // Vysoká zátěž / přetížení (korálově červená)
  neutral: { fill: '#64706B', stroke: '#8C9994', tintOpacity: 0.12 },
};

interface JointOverlaySpec {
  id: JointTendonId;
  capsules: string[];
  ligaments: string[];
  hitBoxes: { x: number; y: number; w: number; h: number }[];
}

// Anatomical capsules, bands, patellar straps & Achilles Y-cords in 1200x896 plate coordinates (NO plain dots)
const ANATOMICAL_JOINTS: JointOverlaySpec[] = [
  {
    id: 'shoulders',
    capsules: [
      // Front Left & Right Glenohumeral + AC capsule arc
      'M246,208 C258,191 277,183 296,185 L298,198 C281,197 265,205 256,220 Z',
      'M462,208 C450,191 431,183 412,185 L410,198 C427,197 443,205 452,220 Z',
      // Back Left & Right Posterior capsule & rotator cuff arc
      'M754,207 C766,191 785,184 805,187 L802,200 C785,198 770,205 763,220 Z',
      'M970,207 C958,191 939,184 919,187 L922,200 C939,198 954,205 961,220 Z',
    ],
    ligaments: [
      'M256,205 Q274,191 293,192',
      'M452,205 Q434,191 415,192',
      'M763,206 Q781,192 800,194',
      'M961,206 Q943,192 924,194',
    ],
    hitBoxes: [
      { x: 235, y: 175, w: 72, h: 66 },
      { x: 400, y: 175, w: 72, h: 66 },
      { x: 742, y: 175, w: 72, h: 66 },
      { x: 910, y: 175, w: 72, h: 66 },
    ],
  },
  {
    id: 'elbows',
    capsules: [
      // Front Left & Right Cubital/Epicondyle cuff
      'M222,311 L255,321 L249,338 L216,328 Z',
      'M486,311 L453,321 L459,338 L492,328 Z',
      // Back Left & Right Olecranon & triceps insertion cuff
      'M732,313 L766,322 L761,339 L727,330 Z',
      'M992,313 L958,322 L963,339 L997,330 Z',
    ],
    ligaments: [
      'M222,320 L250,329',
      'M486,320 L458,329',
      'M732,322 L761,330',
      'M992,322 L963,330',
    ],
    hitBoxes: [
      { x: 208, y: 298, w: 58, h: 54 },
      { x: 442, y: 298, w: 58, h: 54 },
      { x: 720, y: 298, w: 58, h: 54 },
      { x: 950, y: 298, w: 58, h: 54 },
    ],
  },
  {
    id: 'wrists',
    capsules: [
      // Front Left & Right Carpal retinaculum band
      'M194,415 L222,425 L216,440 L188,430 Z',
      'M514,415 L486,425 L492,440 L520,430 Z',
      // Back Left & Right Dorsal carpal band
      'M702,415 L731,425 L725,440 L696,430 Z',
      'M1022,415 L993,425 L999,440 L1028,430 Z',
    ],
    ligaments: [
      'M193,423 L218,432',
      'M515,423 L490,432',
      'M701,423 L727,432',
      'M1023,423 L997,432',
    ],
    hitBoxes: [
      { x: 180, y: 404, w: 54, h: 48 },
      { x: 474, y: 404, w: 54, h: 48 },
      { x: 688, y: 404, w: 54, h: 48 },
      { x: 982, y: 404, w: 54, h: 48 },
    ],
  },
  {
    id: 'knees',
    capsules: [
      // Patella + infrapatellar tendon strap
      ...BODY_KNEE_PATELLA_PATHS,
      'M300,631 L312,631 L309,656 L303,656 Z',
      'M396,631 L408,631 L405,656 L399,656 Z',
    ],
    ligaments: [
      'M296,612 Q306,605 316,612 M306,633 L306,654',
      'M392,612 Q402,605 412,612 M402,633 L402,654',
    ],
    hitBoxes: [
      { x: 278, y: 586, w: 56, h: 80 },
      { x: 374, y: 586, w: 56, h: 80 },
    ],
  },
  {
    id: 'achilles',
    capsules: [
      // Sculpted Y-tapered Achilles tendon inserting into calcaneus
      'M801,724 L812,746 L823,724 L818,804 L806,804 Z',
      'M901,724 L912,746 L923,724 L918,804 L906,804 Z',
    ],
    ligaments: [
      'M812,744 L812,802',
      'M912,744 L912,802',
    ],
    hitBoxes: [
      { x: 786, y: 718, w: 52, h: 98 },
      { x: 886, y: 718, w: 52, h: 98 },
    ],
  },
];

const MUSCLE_IDS: MuscleGroupId[] = [
  'chest',
  'front_delts',
  'side_rear_delts',
  'biceps',
  'triceps',
  'forearms',
  'lats',
  'traps_upper_back',
  'lower_back',
  'core',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
];

export const AnatomyMap: React.FC<AnatomyMapProps> = ({
  mode,
  onModeChange,
  muscleStats,
  jointStats,
  selectedMuscleId,
  selectedJointId,
  onSelectMuscle,
  onSelectJoint,
  showAllToggle = false,
  showHandDetail = true,
  compact = false,
  periodDays = 7,
}) => {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [bodyImgError, setBodyImgError] = useState(false);
  const [handImgError, setHandImgError] = useState(false);

  const periodShortLabel =
    periodDays === 365 ? '1 rok' : `${periodDays} dní`;
  const periodCompactTag =
    periodDays === 365 ? '1r' : `${periodDays}d`;
  const periodWeeks = Math.max(1, periodDays / 7);

  const showMuscles = mode === 'volume_7d' || mode === 'fatigue_48h' || mode === 'all';
  const showJoints = mode === 'joints' || mode === 'all';

  const getMuscleAppearance = (mId: MuscleGroupId) => {
    if (!showMuscles) return LEVEL_PALETTE.neutral;
    const stats = muscleStats[mId];
    if (!stats) return LEVEL_PALETTE.level1;

    if (mode === 'volume_7d') {
      if (stats.volumeZone === 'high') return LEVEL_PALETTE.level4;
      if (stats.volumeZone === 'elevated') return LEVEL_PALETTE.level3;
      if (stats.volumeZone === 'moderate') return LEVEL_PALETTE.level2;
      return LEVEL_PALETTE.level1;
    }

    if (stats.fatigue48hZone === 'high') return LEVEL_PALETTE.level4;
    if (stats.fatigue48hZone === 'moderate') return LEVEL_PALETTE.level3;
    if (stats.fatigue48hZone === 'light') return LEVEL_PALETTE.level2;
    return LEVEL_PALETTE.level1;
  };

  const getJointAppearance = (jId: JointTendonId) => {
    const stats = jointStats[jId];
    const checkIn = stats?.checkInStatus ?? 'unknown';
    const isDashed = checkIn === 'unknown';
    const recentLoad = stats?.recentLoad48h ?? 0;

    if (checkIn === 'pain') {
      return {
        ...LEVEL_PALETTE.level4,
        stroke: '#FCA5A5',
        statusLabel: 'Bolí',
        isDashed: false,
        textClass: 'text-[#EB5C52]',
      };
    }

    if (checkIn === 'sensitive') {
      if (recentLoad >= 50) {
        return {
          ...LEVEL_PALETTE.level4,
          stroke: '#FCA5A5',
          statusLabel: 'Citlivé + zátěž',
          isDashed: false,
          textClass: 'text-[#EB5C52]',
        };
      }
      return {
        ...LEVEL_PALETTE.level3,
        stroke: '#FCD08E',
        statusLabel: 'Citlivé',
        isDashed: false,
        textClass: 'text-[#EF9D3E]',
      };
    }

    if (mode === 'volume_7d') {
      const weeklyJointLoad = (stats?.loadPeriod ?? stats?.load7d ?? 0) / periodWeeks;
      if (weeklyJointLoad >= 110) {
        return {
          ...LEVEL_PALETTE.level4,
          stroke: '#FCA5A5',
          statusLabel: 'Vysoká zátěž',
          isDashed,
          textClass: 'text-[#EB5C52]',
        };
      }
      if (weeklyJointLoad >= 65) {
        return {
          ...LEVEL_PALETTE.level3,
          stroke: '#FCD08E',
          statusLabel: 'Výrazná zátěž',
          isDashed,
          textClass: 'text-[#EF9D3E]',
        };
      }
      if (weeklyJointLoad >= 25) {
        return {
          ...LEVEL_PALETTE.level2,
          stroke: '#E7C666',
          statusLabel: 'Mírná zátěž',
          isDashed,
          textClass: 'text-[#E0BE5E]',
        };
      }
      if (checkIn === 'ok') {
        return {
          ...LEVEL_PALETTE.level1,
          stroke: '#9BE2AC',
          statusLabel: 'OK',
          isDashed: false,
          textClass: 'text-[#5D8466]',
        };
      }
      return {
        fill: '#525C58',
        stroke: '#96A39D',
        tintOpacity: 0.36,
        statusLabel: 'Nevyplněno',
        isDashed: true,
        textClass: 'text-[#9BA3AF]',
      };
    }

    const loadZone =
      stats?.loadZone48h ??
      (recentLoad >= 70
        ? 'high'
        : recentLoad >= 40
          ? 'moderate'
          : recentLoad >= 15
            ? 'light'
            : 'rested');

    if (loadZone === 'high') {
      return {
        ...LEVEL_PALETTE.level4,
        stroke: '#FCA5A5',
        statusLabel: 'Přetížení (48h)',
        isDashed,
        textClass: 'text-[#EB5C52]',
      };
    }
    if (loadZone === 'moderate') {
      return {
        ...LEVEL_PALETTE.level3,
        stroke: '#FCD08E',
        statusLabel: 'Výrazná zátěž',
        isDashed,
        textClass: 'text-[#EF9D3E]',
      };
    }
    if (loadZone === 'light') {
      return {
        ...LEVEL_PALETTE.level2,
        stroke: '#E7C666',
        statusLabel: 'Mírná zátěž',
        isDashed,
        textClass: 'text-[#E0BE5E]',
      };
    }
    if (checkIn === 'ok') {
      return {
        ...LEVEL_PALETTE.level1,
        stroke: '#9BE2AC',
        statusLabel: 'OK · Klid',
        isDashed: false,
        textClass: 'text-[#5D8466]',
      };
    }
    return {
      fill: '#525C58',
      stroke: '#96A39D',
      tintOpacity: 0.36,
      statusLabel: 'Klid · Nevyplněno',
      isDashed: true,
      textClass: 'text-[#9BA3AF]',
    };
  };

  const fingerApp = getJointAppearance('fingers');
  const fingerStats = jointStats.fingers;
  const wristApp = getJointAppearance('wrists');
  const kneesApp = getJointAppearance('knees');
  const forearmsApp = getMuscleAppearance('forearms');
  const fingerStatusLabel = fingerApp.statusLabel;

  return (
    <div className="w-full">
      {/* Mode switcher */}
      {onModeChange && (
        <div
          className="mb-3 grid gap-1 rounded-2xl bg-inset p-1 border border-line"
          style={{
            gridTemplateColumns: showAllToggle
              ? 'repeat(4, minmax(0, 1fr))'
              : 'repeat(3, minmax(0, 1fr))',
          }}
        >
          <button
            type="button"
            onClick={() => onModeChange('volume_7d')}
            className={`min-h-[42px] rounded-xl px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
              mode === 'volume_7d'
                ? 'bg-accent text-accent-fg font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Objem {periodShortLabel}
          </button>
          <button
            type="button"
            onClick={() => onModeChange('fatigue_48h')}
            className={`min-h-[42px] rounded-xl px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
              mode === 'fatigue_48h'
                ? 'bg-accent text-accent-fg font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Únava 48 h
          </button>
          <button
            type="button"
            onClick={() => onModeChange('joints')}
            className={`min-h-[42px] rounded-xl px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
              mode === 'joints'
                ? 'bg-accent text-accent-fg font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Klouby & šlachy
          </button>
          {showAllToggle && (
            <button
              type="button"
              onClick={() => onModeChange('all')}
              className={`min-h-[42px] rounded-xl px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                mode === 'all'
                  ? 'bg-accent text-accent-fg font-semibold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Vše
            </button>
          )}
        </div>
      )}

      {/* Main Anatomical Plate Container */}
      <div className="relative rounded-2xl bg-[#121614] border border-white/[0.08] p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3AF]">
          <span>Klepni na sval, prsty nebo kloub</span>
          <span className="font-mono-tabular text-[#E6E9ED] truncate max-w-[235px]">
            {hoveredLabel || (mode === 'fatigue_48h' ? 'Orientační model 48 h' : '')}
          </span>
        </div>

        {/* Photographic Anatomical Plate + Dual-Layer Interactive SVG Overlay (1200x896 exact match) */}
        <div
          className={`relative w-full mx-auto overflow-hidden rounded-xl bg-[#121614] aspect-[1200/896] ${
            compact ? 'max-w-[540px]' : ''
          }`}
        >
          {!bodyImgError && (
            <img
              src={BODY_PLATE_SRC}
              alt="Anatomická mapa lidského svalstva zepředu a zezadu"
              referrerPolicy="no-referrer"
              onError={() => setBodyImgError(true)}
              className="absolute inset-0 h-full w-full object-fill select-none pointer-events-none"
              draggable={false}
            />
          )}

          {/* Layer 1: Blend-mode Tint Overlay preserving muscle striations & dark fascia */}
          <svg
            viewBox="0 0 1200 896"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full pointer-events-none select-none"
            style={bodyImgError ? undefined : { mixBlendMode: 'overlay' }}
            aria-hidden="true"
          >
            {MUSCLE_IDS.map((mId) => {
              const app = getMuscleAppearance(mId);
              if (!showMuscles && !bodyImgError) return null;
              return BODY_MUSCLE_PATHS[mId].map((d, idx) => (
                <path
                  key={`${mId}-tint-${idx}`}
                  d={d}
                  fill={app.fill}
                  fillOpacity={bodyImgError ? 0.78 : app.tintOpacity}
                  stroke={bodyImgError ? app.stroke : 'none'}
                  strokeWidth={bodyImgError ? 1.2 : 0}
                  strokeLinejoin="round"
                />
              ));
            })}

            {/* Knees subtle base tint in muscle modes when joints layer isn't overriding */}
            {!showJoints &&
              BODY_KNEE_PATELLA_PATHS.map((d, idx) => {
                const kHasLoadOrSymptom =
                  (jointStats.knees?.recentLoad48h ?? 0) >= 15 ||
                  jointStats.knees?.checkInStatus === 'pain' ||
                  jointStats.knees?.checkInStatus === 'sensitive';
                return (
                  <path
                    key={`knee-base-${idx}`}
                    d={d}
                    fill={kHasLoadOrSymptom ? kneesApp.fill : '#46504D'}
                    fillOpacity={kHasLoadOrSymptom ? 0.8 : 0.25}
                  />
                );
              })}

            {/* Hands & 5 Fingers Tint */}
            {BODY_FINGER_PATHS.map((d, idx) => (
              <path
                key={`finger-tint-${idx}`}
                d={d}
                fill={fingerApp.fill}
                fillOpacity={bodyImgError ? 0.85 : fingerApp.tintOpacity}
                stroke={bodyImgError ? fingerApp.stroke : 'none'}
                strokeWidth={bodyImgError ? 1.1 : 0}
                strokeLinejoin="round"
              />
            ))}
          </svg>

          {/* Layer 2: Interactive Hit Targets, Crisp Selection Outlines & Anatomical Joint Structures */}
          <svg
            viewBox="0 0 1200 896"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full select-none"
            role="img"
            aria-label="Interaktivní svalové partie, prsty a klouby"
          >
            {/* Clickable & Accessible Muscle Groups */}
            {MUSCLE_IDS.map((mId) => {
              const app = getMuscleAppearance(mId);
              const stats = muscleStats[mId];
              const isSelected = selectedMuscleId === mId;
              const metricText =
                mode === 'volume_7d'
                  ? `${stats?.weightedVolumePeriod ?? stats?.weightedVolume7d ?? 0} v.s.`
                  : `${stats?.weightedVolume48h ?? 0} v.s. / 48 h`;

              return (
                <g
                  key={`hit-${mId}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${stats?.name ?? mId}: ${metricText}`}
                  className="cursor-pointer outline-none"
                  onClick={() => onSelectMuscle(mId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectMuscle(mId);
                    }
                  }}
                  onMouseEnter={() => setHoveredLabel(`${stats?.name ?? mId} · ${metricText}`)}
                  onMouseLeave={() => setHoveredLabel(null)}
                >
                  {BODY_MUSCLE_PATHS[mId].map((d, idx) => (
                    <path
                      key={`h-${idx}`}
                      d={d}
                      fill="#FFFFFF"
                      fillOpacity={isSelected ? 0.14 : 0.001}
                      stroke={isSelected ? '#FFFFFF' : app.stroke}
                      strokeOpacity={isSelected ? 0.96 : showMuscles ? 0.32 : 0.12}
                      strokeWidth={isSelected ? 2.6 : 0.9}
                      strokeLinejoin="round"
                    />
                  ))}
                </g>
              );
            })}

            {/* Clickable Hands & 5 Fingers (both front & back) */}
            <g
              role="button"
              tabIndex={0}
              aria-label={`${fingerStats?.name ?? 'Prsty a ruce'} · ${fingerStatusLabel} · 48h ${
                fingerStats?.recentLoad48h ?? 0
              }/100`}
              className="cursor-pointer outline-none"
              onClick={() => onSelectJoint('fingers')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectJoint('fingers');
                }
              }}
              onMouseEnter={() =>
                setHoveredLabel(
                  `${fingerStats?.name ?? 'Prsty a ruce'} · ${fingerStatusLabel} · 48h ${
                    fingerStats?.recentLoad48h ?? 0
                  }/100`
                )
              }
              onMouseLeave={() => setHoveredLabel(null)}
            >
              {/* Comfortable thumb-friendly hand hitboxes */}
              <rect x="148" y="428" width="76" height="98" rx="14" fill="transparent" />
              <rect x="484" y="428" width="76" height="98" rx="14" fill="transparent" />
              <rect x="656" y="428" width="76" height="98" rx="14" fill="transparent" />
              <rect x="990" y="428" width="76" height="98" rx="14" fill="transparent" />
              {BODY_FINGER_PATHS.map((d, idx) => {
                const isSelected = selectedJointId === 'fingers';
                return (
                  <path
                    key={`hf-${idx}`}
                    d={d}
                    fill="#FFFFFF"
                    fillOpacity={isSelected ? 0.16 : 0.001}
                    stroke={isSelected ? '#FFFFFF' : fingerApp.stroke}
                    strokeOpacity={isSelected ? 0.98 : 0.48}
                    strokeDasharray={fingerApp.isDashed ? '4 3' : undefined}
                    strokeWidth={isSelected ? 2.4 : 0.9}
                    strokeLinejoin="round"
                  />
                );
              })}
            </g>

            {/* Sculpted Anatomical Joint Capsules, Bands, Patellar Straps & Achilles Cords (NO plain dots) */}
            {showJoints &&
              ANATOMICAL_JOINTS.map((spec) => {
                const stats = jointStats[spec.id];
                const jApp = getJointAppearance(spec.id);
                const isSelected = selectedJointId === spec.id;

                return (
                  <g
                    key={`joint-${spec.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${stats?.name ?? spec.id}: ${jApp.statusLabel}`}
                    className="cursor-pointer outline-none"
                    onClick={() => onSelectJoint(spec.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectJoint(spec.id);
                      }
                    }}
                    onMouseEnter={() =>
                      setHoveredLabel(
                        `${stats?.name ?? spec.id} · ${jApp.statusLabel} · 48h ${
                          stats?.recentLoad48h ?? 0
                        }/100`
                      )
                    }
                    onMouseLeave={() => setHoveredLabel(null)}
                  >
                    {spec.hitBoxes.map((hb, i) => (
                      <rect
                        key={`jhb-${i}`}
                        x={hb.x}
                        y={hb.y}
                        width={hb.w}
                        height={hb.h}
                        rx="12"
                        fill="transparent"
                      />
                    ))}

                    {spec.capsules.map((d, idx) => (
                      <path
                        key={`jcap-${idx}`}
                        d={d}
                        fill={jApp.fill}
                        fillOpacity={0.82}
                        stroke={isSelected ? '#FFFFFF' : jApp.stroke}
                        strokeWidth={isSelected ? 2.8 : 1.7}
                        strokeDasharray={jApp.isDashed ? '5 3' : undefined}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    ))}

                    {spec.ligaments.map((d, idx) => (
                      <path
                        key={`jlig-${idx}`}
                        d={d}
                        fill="none"
                        stroke="#111514"
                        strokeOpacity={0.68}
                        strokeWidth={1.3}
                        strokeLinecap="round"
                        pointerEvents="none"
                      />
                    ))}
                  </g>
                );
              })}
          </svg>
        </div>

        {/* Aligned Front / Back View Captions matching figure centers (29.5% and 71.8%) */}
        <div className="relative h-5 w-full max-w-[540px] mx-auto select-none">
          <span
            className="absolute -translate-x-1/2 text-[11px] font-semibold tracking-[0.16em] text-[#C7D0CA] whitespace-nowrap"
            style={{ left: '29.5%' }}
          >
            PŘEDNÍ POHLED
          </span>
          <span
            className="absolute -translate-x-1/2 text-[11px] font-semibold tracking-[0.16em] text-[#C7D0CA] whitespace-nowrap"
            style={{ left: '71.8%' }}
          >
            ZADNÍ POHLED
          </span>
        </div>

        {/* Zoomed Anatomical Hand & Pulleys Panel for Climbing Finger Load */}
        {showHandDetail && showJoints && (
          <div className="rounded-2xl bg-[#0E1113]/90 border border-white/[0.06] p-3 flex flex-col sm:flex-row items-center gap-3.5">
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0 overflow-hidden rounded-xl bg-[#111514] border border-white/[0.07]">
            {!handImgError && (
              <img
                src={HAND_PLATE_SRC}
                alt="Anatomický detail ruky, šlach flexorů a poutek prstů"
                referrerPolicy="no-referrer"
                onError={() => setHandImgError(true)}
                className="absolute inset-0 h-full w-full object-fill select-none pointer-events-none"
                draggable={false}
              />
            )}

            {/* Tint Layer for Zoomed Hand (1024x1024 exact match) */}
            <svg
              viewBox="0 0 1024 1024"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full pointer-events-none select-none"
              style={handImgError ? undefined : { mixBlendMode: 'overlay' }}
              aria-hidden="true"
            >
              {HAND_PLATE_PATHS.fingers.map((d, i) => (
                <path
                  key={`hf-t-${i}`}
                  d={d}
                  fill={fingerApp.fill}
                  fillOpacity={handImgError ? 0.86 : fingerApp.tintOpacity}
                />
              ))}
              {HAND_PLATE_PATHS.wrists.map((d, i) => (
                <path
                  key={`hw-t-${i}`}
                  d={d}
                  fill={wristApp.fill}
                  fillOpacity={handImgError ? 0.86 : wristApp.tintOpacity}
                />
              ))}
              {HAND_PLATE_PATHS.forearms.map((d, i) => (
                <path
                  key={`hfa-t-${i}`}
                  d={d}
                  fill={forearmsApp.fill}
                  fillOpacity={handImgError ? 0.82 : forearmsApp.tintOpacity}
                />
              ))}
            </svg>

            {/* Interactive Hit Areas + A2/A4 Pulley Callout Highlights */}
            <svg
              viewBox="0 0 1024 1024"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full select-none"
              role="img"
              aria-label="Interaktivní detail prstů, zápěstí a šlachových poutek"
            >
              {/* Forearm base hit area */}
              <g
                role="button"
                tabIndex={0}
                aria-label="Předloktí"
                className="cursor-pointer outline-none"
                onClick={() => onSelectMuscle('forearms')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMuscle('forearms');
                  }
                }}
              >
                <rect x="410" y="864" width="230" height="120" fill="transparent" />
              </g>

              {/* Wrist carpal band hit area */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`Zápěstí: ${wristApp.statusLabel}`}
                className="cursor-pointer outline-none"
                onClick={() => onSelectJoint('wrists')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectJoint('wrists');
                  }
                }}
              >
                <rect x="405" y="772" width="240" height="92" rx="16" fill="transparent" />
                {selectedJointId === 'wrists' &&
                  HAND_PLATE_PATHS.wrists.map((d, i) => (
                    <path
                      key={`hw-s-${i}`}
                      d={d}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="6"
                    />
                  ))}
              </g>

              {/* Fingers & palmar flexors hit area */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`Prsty a šlachy: ${fingerStatusLabel}`}
                className="cursor-pointer outline-none"
                onClick={() => onSelectJoint('fingers')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectJoint('fingers');
                  }
                }}
              >
                <rect x="140" y="40" width="690" height="730" rx="28" fill="transparent" />
                {selectedJointId === 'fingers' && (
                  <rect
                    x="160"
                    y="52"
                    width="640"
                    height="712"
                    rx="36"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.65"
                    strokeWidth="6"
                    strokeDasharray="16 10"
                  />
                )}
              </g>
            </svg>
          </div>

          <div className="flex-1 w-full space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#E6E9ED]">
                Detail ruky a prstů (poutka A2/A4 &amp; flexory)
              </span>
              <span className={`font-semibold ${fingerApp.textClass}`}>
                {fingerStatusLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#9BA3AF] leading-relaxed">
              48h index prstů:{' '}
              <span className="font-mono-tabular font-semibold text-[#E6E9ED]">
                {fingerStats?.recentLoad48h ?? 0}/100
              </span>{' '}
              · {periodCompactTag} zátěž:{' '}
              <span className="font-mono-tabular">{fingerStats?.loadPeriod ?? fingerStats?.load7d ?? 0}</span> ·
              Předloktí ({periodCompactTag}):{' '}
              <span className="font-mono-tabular text-[#E6E9ED]">
                {muscleStats.forearms?.weightedVolumePeriod ?? muscleStats.forearms?.weightedVolume7d ?? 0} v.s.
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onSelectJoint('fingers')}
                className="min-h-[36px] rounded-xl bg-[#1A2027] border border-white/[0.08] px-3 text-[11px] font-medium text-[#E6E9ED] hover:bg-[#232B34]"
              >
                Detail prstů
              </button>
              <button
                type="button"
                onClick={() => onSelectJoint('wrists')}
                className="min-h-[36px] rounded-xl bg-[#1A2027] border border-white/[0.08] px-3 text-[11px] font-medium text-[#E6E9ED] hover:bg-[#232B34]"
              >
                Zápěstí
              </button>
              <button
                type="button"
                onClick={() => onSelectMuscle('forearms')}
                className="min-h-[36px] rounded-xl bg-[#1A2027] border border-white/[0.08] px-3 text-[11px] font-medium text-[#E6E9ED] hover:bg-[#232B34]"
              >
                Předloktí
              </button>
            </div>
          </div>
        </div>
        )}

        {/* 4-tier Legend */}
        <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#9BA3AF]">
          {mode === 'volume_7d' && (
            <>
              {periodDays > 7 && (
                <span className="text-[#CBD5E1] font-medium">Průměr / týd.:</span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#5D8466]" aria-hidden="true" />
                Nízký (&lt; 4 v.s.)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C9A441]" aria-hidden="true" />
                Střední (4–9,9 v.s.)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF9D3E]" aria-hidden="true" />
                Vyšší (10–15,9 v.s.)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EB5C52]" aria-hidden="true" />
                Vysoký (≥ 16 v.s.)
              </span>
            </>
          )}

          {mode === 'fatigue_48h' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#5D8466]" aria-hidden="true" />
                Klidový (&lt; 1,5 v.s.)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C9A441]" aria-hidden="true" />
                Lehká zátěž (1,5–4,4 v.s.)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF9D3E]" aria-hidden="true" />
                Výrazná (4,5–7,9 v.s. / citl.)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EB5C52]" aria-hidden="true" />
                Vysoká (≥ 8 v.s. / bolest)
              </span>
            </>
          )}

          {(mode === 'joints' || mode === 'all') && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#5D8466]" aria-hidden="true" />
                Klid / OK (&lt; 15)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C9A441]" aria-hidden="true" />
                Mírná zátěž (15–39)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF9D3E]" aria-hidden="true" />
                Výrazná / citlivé (40–69)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EB5C52]" aria-hidden="true" />
                Přetížení / bolí (≥ 70)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#8C9994] bg-[#525C58]"
                  aria-hidden="true"
                />
                Přerušovaný obrys = dnešní check-in nevyplněn
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
