import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

import { JOURNEY_QUERY } from './app/landing/constants/motion';

/**
 * Fonts, colors and scales come from the moonbase-core layer (Orbit design system).
 * Keep app-level overrides out of here so the core stays the single source.
 */
export default {
  // The front page keeps its code in app/landing, which the default content paths do not cover.
  content: ['./app/landing/**/*.{vue,ts}'],
  plugins: [
    // Styles of the scroll journey; without it the front page is a plain one. See useJourney.ts.
    plugin(({ addVariant }) => {
      addVariant('journey', `@media ${JOURNEY_QUERY} { [data-landing-page]:not([data-journey-off]) & }`);
    }),
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      /* Marketing sizes of the front page only; everything else comes from the core. */
      fontSize: {
        'landing-hero': ['4.4rem', { lineHeight: '4.6rem', letterSpacing: '-0.03em', fontWeight: '300' }],
        'landing-hero-lg': [
          'clamp(4.8rem, 5vw, 9.6rem)',
          { lineHeight: '1', letterSpacing: '-0.035em', fontWeight: '300' },
        ],
        'landing-heading': ['3.4rem', { lineHeight: '3.8rem', letterSpacing: '-0.02em', fontWeight: '300' }],
        'landing-heading-lg': [
          'clamp(4rem, 4.6vw, 8.8rem)',
          { lineHeight: '1.02', letterSpacing: '-0.03em', fontWeight: '300' },
        ],
        'landing-heading-xl': [
          'clamp(5.2rem, 6.4vw, 12.4rem)',
          { lineHeight: '1', letterSpacing: '-0.04em', fontWeight: '300' },
        ],
        'landing-giant': [
          'clamp(6.4rem, 8.4vw, 16rem)',
          { lineHeight: '0.98', letterSpacing: '-0.045em', fontWeight: '300' },
        ],
        'landing-lead': ['clamp(1.6rem, 1.3vw, 2.4rem)', { lineHeight: '1.5' }],
        'landing-metric': ['3.2rem', { lineHeight: '3.6rem', fontWeight: '300' }],
      },
    },
  },
} satisfies Partial<Config>;
