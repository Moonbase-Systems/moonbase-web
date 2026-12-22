import { cva } from 'class-variance-authority';

export type LandingBracketSize = 'small' | 'medium' | 'large';

export interface LandingBracketsProps {
  size?: LandingBracketSize;
}

/** The four green corners of a frame. The parent is positioned and has its own border. */
export const landingBracketVariants = cva('pointer-events-none absolute border-accent', {
  variants: {
    size: { small: 'size-bracket', medium: 'size-x-lg', large: 'size-xxx-lg' },
  },
});

export const LANDING_BRACKET_CORNERS = [
  '-left-px -top-px border-l border-t',
  '-right-px -top-px border-r border-t',
  '-bottom-px -left-px border-b border-l',
  '-bottom-px -right-px border-b border-r',
];

export { default as LandingBrackets } from './LandingBrackets.vue';
