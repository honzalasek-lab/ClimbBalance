import React from 'react';
import sportBadmintonImg from '../assets/images/sport_badminton_1796244675307.jpg';
import sportClimbingImg from '../assets/images/sport_climbing_1796244673766.jpg';
import sportCyclingImg from '../assets/images/sport_cycling_1796244675214.jpg';
import sportHomeMatImg from '../assets/images/sport_home_mat_1796246279932.jpg';
import { BackgroundStyle, SportType } from '../types/training';

interface SportAmbientBackdropProps {
  sport: SportType;
  styleMode: BackgroundStyle;
}

const SPORT_BACKDROP_META: Record<
  SportType,
  {
    image: string;
    objectPosition: string;
    baseTint: string;
    topWash: string;
    bottomWash: string;
    strokeClass: string;
    topBarClass: string;
  }
> = {
  climbing: {
    image: sportClimbingImg,
    objectPosition: 'object-[60%_25%]',
    baseTint:
      'bg-gradient-to-br from-amber-500/22 via-orange-500/10 to-amber-700/18 dark:from-amber-600/28 dark:via-stone-950/30 dark:to-orange-700/24',
    topWash:
      'bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(245,158,11,0.36),transparent_68%)] dark:bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(245,158,11,0.40),transparent_68%)]',
    bottomWash:
      'bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(234,88,12,0.28),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(234,88,12,0.32),transparent_70%)]',
    strokeClass: 'text-amber-700/38 dark:text-amber-400/30',
    topBarClass: 'from-amber-500 via-orange-400 to-amber-500',
  },
  badminton: {
    image: sportBadmintonImg,
    objectPosition: 'object-center',
    baseTint:
      'bg-gradient-to-br from-emerald-500/22 via-teal-500/10 to-emerald-700/18 dark:from-emerald-600/28 dark:via-slate-950/30 dark:to-teal-700/24',
    topWash:
      'bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(16,185,129,0.34),transparent_68%)] dark:bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(52,211,153,0.38),transparent_68%)]',
    bottomWash:
      'bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(20,184,166,0.26),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(20,184,166,0.30),transparent_70%)]',
    strokeClass: 'text-emerald-700/38 dark:text-emerald-400/30',
    topBarClass: 'from-emerald-500 via-teal-400 to-emerald-500',
  },
  home: {
    image: sportHomeMatImg,
    objectPosition: 'object-center',
    baseTint:
      'bg-gradient-to-br from-blue-500/22 via-sky-500/10 to-indigo-700/18 dark:from-blue-600/28 dark:via-slate-950/30 dark:to-sky-700/24',
    topWash:
      'bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(37,99,235,0.32),transparent_68%)] dark:bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(96,165,250,0.36),transparent_68%)]',
    bottomWash:
      'bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(56,189,248,0.26),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(56,189,248,0.30),transparent_70%)]',
    strokeClass: 'text-blue-700/36 dark:text-sky-400/28',
    topBarClass: 'from-blue-500 via-sky-400 to-indigo-500',
  },
  cycling: {
    image: sportCyclingImg,
    objectPosition: 'object-[50%_35%]',
    baseTint:
      'bg-gradient-to-br from-pink-500/22 via-rose-500/10 to-fuchsia-700/18 dark:from-pink-600/28 dark:via-slate-950/30 dark:to-rose-700/24',
    topWash:
      'bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(236,72,153,0.34),transparent_68%)] dark:bg-[radial-gradient(ellipse_85%_60%_at_78%_0%,rgba(244,114,182,0.38),transparent_68%)]',
    bottomWash:
      'bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(244,63,94,0.26),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_12%_96%,rgba(244,63,94,0.30),transparent_70%)]',
    strokeClass: 'text-pink-700/38 dark:text-pink-400/30',
    topBarClass: 'from-pink-500 via-rose-400 to-fuchsia-500',
  },
};

export const SportAmbientBackdrop: React.FC<SportAmbientBackdropProps> = ({
  sport,
  styleMode,
}) => {
  if (styleMode === 'clean') return null;

  const meta = SPORT_BACKDROP_META[sport];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-opacity duration-500"
    >
      {/* Sport-tinted base atmosphere across full viewport */}
      <div className={`absolute inset-0 transition-all duration-500 ${meta.baseTint}`} />

      {/* Crisp atmospheric sport photography faded gracefully down the screen */}
      <img
        key={sport}
        src={meta.image}
        alt=""
        referrerPolicy="no-referrer"
        className={`absolute inset-x-0 top-0 h-[72vh] w-full object-cover ${meta.objectPosition} opacity-[0.26] dark:opacity-[0.34] blur-[1px] scale-105 transition-opacity duration-500`}
        style={{
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.62) 48%, rgba(0,0,0,0.18) 80%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.62) 48%, rgba(0,0,0,0.18) 80%, transparent 100%)',
        }}
      />

      {/* Rich dual radial sport color blooms */}
      <div className={`absolute inset-0 transition-all duration-500 ${meta.topWash}`} />
      <div className={`absolute inset-0 transition-all duration-500 ${meta.bottomWash}`} />

      {/* Vivid sport-specific architectural linework */}
      <svg
        viewBox="0 0 1200 900"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 h-full w-full transition-colors duration-500 ${meta.strokeClass}`}
        fill="none"
      >
        {sport === 'climbing' && (
          <g stroke="currentColor" strokeWidth="2.2">
            {/* Alpine rock ridges & topographic crag contours */}
            <path d="M-40 310 L180 175 L350 240 L560 95 L790 210 L1010 85 L1250 215" />
            <path
              d="M-40 390 L210 260 L400 325 L615 180 L845 295 L1060 165 L1250 295"
              strokeOpacity="0.72"
            />
            <path
              d="M-30 475 L250 355 L455 410 L670 280 L900 385 L1120 265 L1260 375"
              strokeOpacity="0.45"
            />
            {/* Climbing rope curve & bolt anchors */}
            <path
              d="M-20 790 C190 705, 360 760, 560 670 C760 585, 960 660, 1230 560"
              strokeDasharray="8 8"
              strokeWidth="2.4"
              strokeOpacity="0.72"
            />
            <path
              d="M905 110 C965 225, 930 350, 990 465 C1050 580, 995 700, 1055 865"
              strokeDasharray="6 6"
              strokeOpacity="0.65"
            />
            <circle cx="560" cy="95" r="7" fill="currentColor" fillOpacity="0.55" />
            <circle cx="1010" cy="85" r="7" fill="currentColor" fillOpacity="0.55" />
            <circle cx="990" cy="465" r="9" strokeWidth="2.2" />
            <circle cx="170" cy="650" r="14" strokeOpacity="0.55" />
            <circle cx="170" cy="650" r="5" fill="currentColor" fillOpacity="0.45" />
          </g>
        )}

        {sport === 'badminton' && (
          <g stroke="currentColor" strokeWidth="2.2">
            {/* Full architectural court lines & service boxes */}
            <rect x="700" y="60" width="430" height="580" rx="6" strokeOpacity="0.7" />
            <line x1="746" y1="60" x2="746" y2="640" strokeOpacity="0.55" />
            <line x1="1084" y1="60" x2="1084" y2="640" strokeOpacity="0.55" />
            <line x1="700" y1="350" x2="1130" y2="350" strokeWidth="3" strokeOpacity="0.85" />
            <line x1="700" y1="245" x2="1130" y2="245" strokeOpacity="0.5" />
            <line x1="700" y1="455" x2="1130" y2="455" strokeOpacity="0.5" />
            <line x1="915" y1="60" x2="915" y2="640" strokeOpacity="0.5" />
            {/* Left-side court lines for mobile visibility */}
            <rect x="40" y="540" width="320" height="310" rx="6" strokeOpacity="0.48" />
            <line x1="40" y1="695" x2="360" y2="695" strokeWidth="2.4" strokeOpacity="0.65" />
            {/* Shuttlecock flight parabola */}
            <path
              d="M55 680 Q 430 120 965 295"
              strokeWidth="2.6"
              strokeDasharray="9 8"
              strokeOpacity="0.85"
            />
            <circle cx="965" cy="295" r="8" fill="currentColor" fillOpacity="0.6" />
          </g>
        )}

        {sport === 'home' && (
          <g stroke="currentColor" strokeWidth="2.1">
            {/* Concentric barbell plate / strength rings + precision studio grid */}
            <circle cx="975" cy="215" r="215" strokeOpacity="0.65" />
            <circle cx="975" cy="215" r="150" strokeDasharray="8 8" strokeOpacity="0.75" />
            <circle cx="975" cy="215" r="85" strokeOpacity="0.58" />
            <circle cx="975" cy="215" r="24" fill="currentColor" fillOpacity="0.25" />
            <circle cx="145" cy="740" r="195" strokeOpacity="0.6" />
            <circle cx="145" cy="740" r="125" strokeDasharray="7 7" strokeOpacity="0.7" />
            <circle cx="145" cy="740" r="55" strokeOpacity="0.5" />
            <line x1="710" y1="215" x2="1240" y2="215" strokeOpacity="0.45" />
            <line x1="975" y1="-30" x2="975" y2="465" strokeOpacity="0.45" />
            <rect x="85" y="130" width="140" height="140" rx="22" strokeOpacity="0.4" />
          </g>
        )}

        {sport === 'cycling' && (
          <g stroke="currentColor" strokeWidth="2.3">
            {/* Alpine elevation profile curves & cadence wheel */}
            <path d="M-40 610 C160 520, 290 655, 480 495 C670 335, 820 450, 1020 245 C1100 165, 1160 195, 1245 145" />
            <path
              d="M-40 680 C180 605, 310 725, 500 570 C690 420, 840 525, 1040 330 C1120 250, 1170 280, 1245 235"
              strokeOpacity="0.65"
            />
            <circle cx="980" cy="680" r="185" strokeOpacity="0.62" />
            <circle cx="980" cy="680" r="136" strokeDasharray="12 8" strokeOpacity="0.75" />
            <circle cx="980" cy="680" r="38" strokeOpacity="0.72" />
            <circle cx="165" cy="240" r="110" strokeOpacity="0.48" />
            <circle cx="165" cy="240" r="72" strokeDasharray="8 8" strokeOpacity="0.58" />
          </g>
        )}
      </svg>

      {/* Subtle 2px sport-colored top accent line */}
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-85 ${meta.topBarClass}`} />
    </div>
  );
};
