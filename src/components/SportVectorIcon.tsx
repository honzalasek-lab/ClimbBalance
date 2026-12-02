import React from 'react';
import { SportType } from '../types/training';

interface SportVectorIconProps {
  sport: SportType;
  className?: string;
}

export const SportVectorIcon: React.FC<SportVectorIconProps> = ({
  sport,
  className = 'w-7 h-7',
}) => {
  switch (sport) {
    case 'home':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* Subtle architectural interior fill */}
          <path
            d="M7 12.6L16 5.2l9 7.4V25.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 7 25.5V12.6Z"
            fill="currentColor"
            fillOpacity="0.12"
          />
          {/* Crisp gabled roof & home frame */}
          <path
            d="M3.5 14L16 4.2L28.5 14"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 12.5V25.5a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V12.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Dual-plate gym dumbbell centered inside */}
          <path
            d="M13.6 20.5h4.8"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <rect x="9.5" y="17.2" width="2.2" height="6.6" rx="0.8" fill="currentColor" />
          <rect x="12.1" y="18.3" width="1.6" height="4.4" rx="0.6" fill="currentColor" />
          <rect x="18.3" y="18.3" width="1.6" height="4.4" rx="0.6" fill="currentColor" />
          <rect x="20.3" y="17.2" width="2.2" height="6.6" rx="0.8" fill="currentColor" />
        </svg>
      );

    case 'climbing':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* Subtle rock wall backing on the right */}
          <path
            d="M19.8 3.2C20.6 10.5 23.3 17.5 26 28.8H28.2V3.2H19.8Z"
            fill="currentColor"
            fillOpacity="0.11"
          />
          {/* Graceful curved climbing wall edge */}
          <path
            d="M19.8 3.2C20.6 10.5 23.3 17.5 26 28.8"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Climber head */}
          <circle cx="8.8" cy="10.8" r="2.1" fill="currentColor" />
          {/* Long reaching arm up to high hold */}
          <path
            d="M11.8 13L20.4 7.7"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Leaning athletic torso */}
          <path
            d="M11.8 13Q13.8 15.8 16.2 18"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Lower arm bent back toward hip/chalk bag */}
          <path
            d="M11.2 13.6L10.4 18.4L14.6 19"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* High-step bent leg braced on wall */}
          <path
            d="M16.2 18L21 17.2L21.5 21.6L24 21.4"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Extended lower leg planted on wall */}
          <path
            d="M16 18.3L22.2 27.6L25.1 26.9"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'badminton':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* Tilted badminton racket head */}
          <g transform="rotate(-38 10 10.5)">
            <ellipse
              cx="10"
              cy="10.5"
              rx="5.2"
              ry="7"
              fill="currentColor"
              fillOpacity="0.12"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M7.6 5.2v10.6M10 3.8v13.4M12.4 5.2v10.6M5.6 8h8.8M5.2 10.5h9.6M5.6 13h8.8"
              stroke="currentColor"
              strokeWidth="1.05"
              strokeOpacity="0.55"
            />
          </g>
          {/* Racket throat, shaft & wrapped grip */}
          <path
            d="M14.3 15.9L20.4 23.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M18.9 21.8L21.8 25.6"
            stroke="currentColor"
            strokeWidth="3.3"
            strokeLinecap="round"
          />
          {/* Crisp feathered shuttlecock */}
          <circle cx="20.4" cy="13.5" r="1.9" fill="currentColor" />
          <path
            d="M19.3 12.1L23.9 4.8L28.2 9.1L21.9 14.3Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21.2 12.6L26 6.9"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'cycling':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* Rear & front road wheels */}
          <circle
            cx="7.5"
            cy="21.5"
            r="5.1"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="7.5" cy="21.5" r="1.1" fill="currentColor" />
          <circle
            cx="24.5"
            cy="21.5"
            r="5.1"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="24.5" cy="21.5" r="1.1" fill="currentColor" />
          {/* Diamond bike frame */}
          <path
            d="M7.5 21.5H15L20.4 13.2H12.2L7.5 21.5Z"
            stroke="currentColor"
            strokeWidth="1.95"
            strokeLinejoin="round"
          />
          {/* Seat tube & crankset */}
          <path
            d="M15 21.5L11.5 10.6"
            stroke="currentColor"
            strokeWidth="1.95"
            strokeLinecap="round"
          />
          <circle cx="15" cy="21.5" r="1.5" fill="currentColor" />
          {/* Saddle */}
          <path
            d="M9.3 10.6h4.4"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {/* Front fork & drop handlebars */}
          <path
            d="M24.5 21.5L19.8 10.5h3.5a1.9 1.9 0 0 1 0 3.8h-1.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};
