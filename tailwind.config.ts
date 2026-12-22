import type { Config } from 'tailwindcss';

/* A heading of the front page: thin, tight and close set. */
const heading = (size: string): [string, Record<string, string>] => [
  size,
  { lineHeight: '1.06', letterSpacing: '-0.02em', fontWeight: '300' },
];

/**
 * Fonts, colors and scales come from the moonbase-core layer (Orbit design system).
 * Keep app-level overrides out of here so the core stays the single source.
 */
export default {
  // The front page keeps its code in app/landing, which the default content paths do not cover.
  content: ['./app/landing/**/*.{vue,ts}'],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      /* Marketing sizes and greys of the front page only; everything else comes from the core. */
      colors: {
        /** Mono labels and switched-off states. */
        'landing-muted': '#9a9a9a',
        /** The lines between the rows of the technical details. */
        'landing-line-soft': '#1c1c1c',
        /** The signal before the effects. */
        'landing-wave': '#4a4a4a',
        /** The glass of the hologram. */
        'landing-holo': '#07100c',
      },
      spacing: {
        'landing-gap': '5.6rem',
        'landing-wide': '6.4rem',
        'landing-block': '11.2rem',
        'landing-deep': '7.2rem',
      },
      fontSize: {
        'landing-hero': [
          'clamp(4.4rem, 5.6vw, 8rem)',
          { lineHeight: '1', letterSpacing: '-0.03em', fontWeight: '300' },
        ],
        'landing-heading': heading('clamp(3.6rem, 4.4vw, 6.4rem)'),
        'landing-heading-bridge': heading('clamp(3.6rem, 3.9vw, 5.6rem)'),
        'landing-heading-director': heading('clamp(3.6rem, 3.6vw, 5.2rem)'),
        'landing-heading-commander': heading('clamp(3.6rem, 3.3vw, 4.8rem)'),
        'landing-reason': ['3.6rem', { lineHeight: '4.4rem', letterSpacing: '-0.01em', fontWeight: '300' }],
        'landing-card': ['2.4rem', { lineHeight: '3.2rem', fontWeight: '300' }],
        'landing-intro': ['2rem', { lineHeight: '3rem' }],
        'landing-subtitle': ['2rem', { lineHeight: '2.8rem' }],
        'landing-lead': ['1.8rem', { lineHeight: '2.8rem' }],
        'landing-metric': ['4rem', { lineHeight: '5.6rem', fontWeight: '300' }],
        /** The readouts of the camera over the film. */
        'landing-viewfinder': ['2rem', { lineHeight: '2.8rem', letterSpacing: '0.08em' }],
        'landing-label': ['1.4rem', { lineHeight: '2rem', letterSpacing: '0.06em' }],
      },
    },
  },
} satisfies Partial<Config>;
