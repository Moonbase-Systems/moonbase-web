import { cva } from 'class-variance-authority';

export type LandingButtonVariant = 'primary' | 'secondary';

export interface LandingButtonProps {
  href: string;
  variant?: LandingButtonVariant;
}

/* The hover of the white button never turns its text green: that pair has no contrast. */
export const landingButtonVariants = cva(
  'inline-flex min-h-bar items-center justify-center border px-xx-lg text-center text-body-md',
  {
    variants: {
      variant: {
        primary:
          'border-on-surface bg-on-surface text-on-surface-inverted hover:border-on-surface-dim hover:bg-on-surface-dim',
        secondary: 'border-on-surface bg-surface text-on-surface hover:border-accent hover:text-accent',
      },
    },
  },
);

export { default as LandingButton } from './LandingButton.vue';
