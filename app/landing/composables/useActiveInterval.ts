import type { MaybeRefOrGetter } from 'vue';

interface ActiveIntervalOptions {
  enabled?: MaybeRefOrGetter<boolean>;
  /**
   * The timer only changes a text that says how things are, such as a clock: it runs with less motion too, and at once
   * when it starts again, so the text is never behind.
   */
  isInformation?: boolean;
}

/**
 * A timer of a picture that moves by itself. It runs only while the picture is on the screen, the tab is in front and
 * the visitor has not asked for less motion.
 */
export const useActiveInterval = (
  target: Readonly<Ref<HTMLElement | null>>,
  callback: () => void,
  milliseconds: number,
  { enabled = true, isInformation = false }: ActiveIntervalOptions = {},
) => {
  const onScreen = ref(false);
  useIntersectionObserver(target, (entries) => {
    onScreen.value = entries.at(-1)?.isIntersecting ?? false;
  });
  const visibility = useDocumentVisibility();
  const motion = usePreferredReducedMotion();

  const running = computed(
    () =>
      toValue(enabled) &&
      onScreen.value &&
      visibility.value === 'visible' &&
      (isInformation || motion.value !== 'reduce'),
  );
  const { pause, resume } = useIntervalFn(callback, milliseconds, {
    immediate: false,
    immediateCallback: isInformation,
  });
  watch(running, (on) => (on ? resume() : pause()), { immediate: true });

  return { running };
};
