import React from 'react';
import { MovementPattern } from '../types/training';

export interface PatternVisualTheme {
  shortName: string;
  accentText: string;
  tileBg: string;
  tileBorder: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  stroke: string;
}

export const PATTERN_VISUAL_THEMES: Record<MovementPattern, PatternVisualTheme> = {
  push: {
    shortName: 'Tlak',
    accentText: 'text-blue-700 dark:text-[#60A5FA]',
    tileBg: 'bg-blue-500/12 dark:bg-[#60A5FA]/14',
    tileBorder: 'border-blue-500/35 dark:border-[#60A5FA]/35',
    cardBorder: 'border-blue-500/28 dark:border-[#60A5FA]/24',
    badgeBg: 'bg-blue-600 dark:bg-[#60A5FA]',
    badgeText: 'text-white dark:text-[#081F3D]',
    stroke: 'currentColor',
  },
  pull: {
    shortName: 'Tah',
    accentText: 'text-emerald-700 dark:text-[#34D399]',
    tileBg: 'bg-emerald-500/12 dark:bg-[#34D399]/14',
    tileBorder: 'border-emerald-500/35 dark:border-[#34D399]/35',
    cardBorder: 'border-emerald-500/28 dark:border-[#34D399]/24',
    badgeBg: 'bg-emerald-600 dark:bg-[#34D399]',
    badgeText: 'text-white dark:text-[#042F1E]',
    stroke: 'currentColor',
  },
  legs: {
    shortName: 'Nohy',
    accentText: 'text-amber-700 dark:text-[#FBBF24]',
    tileBg: 'bg-amber-500/12 dark:bg-[#FBBF24]/14',
    tileBorder: 'border-amber-500/35 dark:border-[#FBBF24]/35',
    cardBorder: 'border-amber-500/28 dark:border-[#FBBF24]/24',
    badgeBg: 'bg-amber-500 dark:bg-[#FBBF24]',
    badgeText: 'text-slate-950 dark:text-[#2C1A03]',
    stroke: 'currentColor',
  },
  core: {
    shortName: 'Core & ramena',
    accentText: 'text-violet-700 dark:text-[#A78BFA]',
    tileBg: 'bg-violet-500/12 dark:bg-[#A78BFA]/14',
    tileBorder: 'border-violet-500/35 dark:border-[#A78BFA]/35',
    cardBorder: 'border-violet-500/28 dark:border-[#A78BFA]/24',
    badgeBg: 'bg-violet-600 dark:bg-[#A78BFA]',
    badgeText: 'text-white dark:text-[#1E1038]',
    stroke: 'currentColor',
  },
  hang: {
    shortName: 'Vis na liště',
    accentText: 'text-orange-700 dark:text-[#FB923C]',
    tileBg: 'bg-orange-500/12 dark:bg-[#FB923C]/14',
    tileBorder: 'border-orange-500/35 dark:border-[#FB923C]/35',
    cardBorder: 'border-orange-500/28 dark:border-[#FB923C]/24',
    badgeBg: 'bg-orange-600 dark:bg-[#FB923C]',
    badgeText: 'text-white dark:text-[#2D1202]',
    stroke: 'currentColor',
  },
  grip: {
    shortName: 'Úchop',
    accentText: 'text-pink-700 dark:text-[#F472B6]',
    tileBg: 'bg-pink-500/12 dark:bg-[#F472B6]/14',
    tileBorder: 'border-pink-500/35 dark:border-[#F472B6]/35',
    cardBorder: 'border-pink-500/28 dark:border-[#F472B6]/24',
    badgeBg: 'bg-pink-600 dark:bg-[#F472B6]',
    badgeText: 'text-white dark:text-[#310A1E]',
    stroke: 'currentColor',
  },
};

interface ExercisePictogramProps {
  exerciseId: string;
  pattern: MovementPattern;
  className?: string;
}

export const ExercisePictogram: React.FC<ExercisePictogramProps> = ({
  exerciseId,
  pattern,
  className = 'w-8 h-8',
}) => {
  const theme = PATTERN_VISUAL_THEMES[pattern];
  const color = theme.stroke;

  const renderPose = () => {
    // Decline / couch push-ups (feet elevated on bench)
    if (exerciseId === 'decline_couch_pushups') {
      return (
        <>
          {/* Bench / couch edge */}
          <rect x="33" y="25" width="11" height="11" rx="2" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.8" />
          {/* Head */}
          <circle cx="10.5" cy="23.5" r="3" fill={color} />
          {/* Torso & legs sloping up to bench */}
          <path d="M14 25.5 L26 24.5 L35 23" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Supporting arm */}
          <path d="M15.5 26 L13.5 35.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          {/* Floor */}
          <path d="M5 36.5 H43" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Ring dips / bars
    if (exerciseId === 'ring_dips_pushups') {
      return (
        <>
          {/* Straps & rings */}
          <path d="M15 6 V22 M33 6 V22" stroke={color} strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="15" cy="24" r="3" stroke={color} strokeWidth="2" />
          <circle cx="33" cy="24" r="3" stroke={color} strokeWidth="2" />
          {/* Athlete pressing up between rings */}
          <circle cx="24" cy="13.5" r="3.2" fill={color} />
          <path d="M24 18 V30 M24 20 L16 24 M24 20 L32 24 M24 30 L21 39 M24 30 L27 39" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    }

    // Pike push-ups (inverted V)
    if (exerciseId === 'pike_pushups') {
      return (
        <>
          {/* Head near floor */}
          <circle cx="14" cy="31" r="2.8" fill={color} />
          {/* Inverted V body */}
          <path d="M16 35 L18 26 L25 14 L34 35" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 36.5 H42" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Classic push-ups (or fallback push)
    if (exerciseId === 'pushups' || pattern === 'push') {
      return (
        <>
          <circle cx="11.5" cy="22" r="3" fill={color} />
          <path d="M15 24 L37 32.5" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16 25 L13.5 35" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M6 36.5 H42" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Pull-ups
    if (exerciseId === 'pullups') {
      return (
        <>
          {/* Bar */}
          <path d="M8 10 H40" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          {/* Athlete pulling up */}
          <circle cx="24" cy="16" r="3" fill={color} />
          <path d="M15 10 L18 19 L24 21 L30 19 L33 10" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 21 V32 L21 40 M24 32 L27 40" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    }

    // Inverted rows
    if (exerciseId === 'inverted_rows') {
      return (
        <>
          <path d="M8 12 H36" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="13" cy="21" r="2.8" fill={color} />
          {/* Pulling arms up to bar */}
          <path d="M17 24 L17 12.5 M21 25.5 L21 12.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          {/* Rigid body to heels */}
          <path d="M16 24 L38 35" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M6 36.5 H42" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // One-arm row (or fallback pull)
    if (exerciseId === 'one_arm_backpack_row' || pattern === 'pull') {
      return (
        <>
          {/* Support bench */}
          <rect x="8" y="25" width="11" height="11" rx="2" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.7" />
          <circle cx="19" cy="14" r="3" fill={color} />
          {/* Hinged torso & stance */}
          <path d="M21 17 L32 21 L36 36 M32 21 L27 36" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Support arm + rowing arm with weight */}
          <path d="M22 18 L15 25" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M25 19 L26 28" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <rect x="22.5" y="28" width="7" height="6" rx="1.6" fill={color} />
        </>
      );
    }

    // Pistol squat (single leg extended forward!)
    if (exerciseId === 'single_leg_squat') {
      return (
        <>
          <circle cx="24" cy="13" r="3.2" fill={color} />
          {/* Forward balance arms */}
          <path d="M24 19 L12 20" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          {/* Torso + deep bent standing leg */}
          <path d="M24 17 L27 26 L21 31 L25 38" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Extended free leg forward! */}
          <path d="M27 26 L11 29.5" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <path d="M8 39.5 H40" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Bulgarian split squat
    if (exerciseId === 'bulgarian_split_squat') {
      return (
        <>
          <rect x="33" y="27" width="9" height="10" rx="2" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.7" />
          <circle cx="22" cy="11.5" r="3" fill={color} />
          {/* Upright torso + front lunge leg + rear elevated foot */}
          <path d="M22 15.5 V25 L14 29 L14 38" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 25 L28 31 L34 27" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7 39 H42" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Hip thrust
    if (exerciseId === 'single_leg_hip_thrust_couch') {
      return (
        <>
          <rect x="6" y="25" width="11" height="11" rx="2" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.7" />
          <circle cx="12" cy="19.5" r="2.8" fill={color} />
          {/* Bridge torso + planted foot + raised leg */}
          <path d="M16 23.5 L27 23 L33 36" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M27 23 L39 16" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M6 37.5 H42" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Romanian deadlift (or fallback legs)
    if (exerciseId === 'rdl_single_leg' || pattern === 'legs') {
      return (
        <>
          <circle cx="12" cy="19" r="3" fill={color} />
          {/* Horizontal T-hinge balance */}
          <path d="M15.5 20.5 L39 18.5" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          {/* Standing leg */}
          <path d="M25 20 L25 38" stroke={color} strokeWidth="3" strokeLinecap="round" />
          {/* Hanging arm with weight */}
          <path d="M17.5 21 L17.5 32" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="17.5" cy="34" r="2.5" fill={color} />
        </>
      );
    }

    // Ab wheel / plank
    if (exerciseId === 'ab_wheel_plank') {
      return (
        <>
          <circle cx="13" cy="21" r="2.8" fill={color} />
          <path d="M16 24 L37 33" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M17 24.5 L12.5 33.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="11.5" cy="35" r="3.2" stroke={color} strokeWidth="2.2" fill={color} fillOpacity="0.2" />
          <path d="M6 38.5 H42" stroke={color} strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }

    // Face pulls / shoulder external rotation / core fallback
    if (exerciseId === 'face_pulls_core' || pattern === 'core') {
      return (
        <>
          {/* Anchor + resistance band lines */}
          <circle cx="9" cy="18" r="2" fill={color} fillOpacity="0.7" />
          <path d="M11 18 L24 14.5 M11 18 L24 21.5" stroke={color} strokeOpacity="0.65" strokeWidth="1.8" strokeDasharray="3 2" />
          {/* Athlete pulling back */}
          <circle cx="31" cy="13" r="3" fill={color} />
          <path d="M31 17 V29 L28 39 M31 29 L35 39" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M31 19 L24 15 M31 20 L24 21.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    }

    // Hangboard repeaters
    if (exerciseId === 'hangboard_repeaters' || pattern === 'hang') {
      return (
        <>
          {/* Hangboard block & edge */}
          <rect x="8" y="8" width="32" height="6" rx="2" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.8" />
          {/* Crimp fingers gripping */}
          <path d="M15 14 V24 M33 14 V24" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="21" r="3" fill={color} />
          <path d="M15 24 L24 25 L33 24 M24 25 V37 L21 41 M24 37 L27 41" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    }

    // Wrist / grip curl fallback
    return (
      <>
        {/* Forearm + hand gripping dumbbell */}
        <path d="M8 29 H24" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <path d="M24 29 L31 22" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="30" y="14" width="4.5" height="12" rx="1.5" fill={color} transform="rotate(32 32 20)" />
        <path d="M29 12 A11 11 0 0 1 39 22" stroke={color} strokeOpacity="0.6" strokeWidth="1.8" strokeDasharray="3 2" strokeLinecap="round" />
      </>
    );
  };

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={`${theme.accentText} ${className}`}
      aria-hidden="true"
    >
      {renderPose()}
    </svg>
  );
};
